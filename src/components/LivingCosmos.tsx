import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Eye,
  EyeOff,
  Flame,
  Maximize2,
  Minimize2,
  Orbit,
  Pause,
  Play,
  Sparkles,
  Volume2,
  VolumeX,
  Wind,
} from 'lucide-react';

export type CosmosMode = 'calm' | 'vortex' | 'supernova';

interface StoredCosmosPrefs {
  mode: CosmosMode;
  paused: boolean;
  parallax: boolean;
}

export interface LivingCosmosProps {
  open: boolean;
  onClose: () => void;
  visible: boolean;
  onToggleVisible: () => void;
  summary?: {
    label: string;
    value: string;
  };
}

const STORAGE_KEY = 'orbit-777-living-cosmos-v1';
const W = 1920;
const H = 1080;

function loadPrefs(): StoredCosmosPrefs {
  try {
    const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
    if (raw && typeof raw === 'object') {
      return {
        mode: raw.mode === 'calm' || raw.mode === 'supernova' ? raw.mode : 'vortex',
        paused: typeof raw.paused === 'boolean' ? raw.paused : false,
        parallax: typeof raw.parallax === 'boolean' ? raw.parallax : true,
      };
    }
  } catch {
    // ignore storage errors
  }
  return {
    mode: 'vortex',
    paused: false,
    parallax: true,
  };
}

const VS_SRC = `
  attribute vec2 a_pos;
  varying vec2 v_uv;
  void main() {
    v_uv = a_pos * 0.5 + 0.5;
    v_uv.y = 1.0 - v_uv.y;
    gl_Position = vec4(a_pos, 0.0, 1.0);
  }
`;

const FS_SRC = `
  precision highp float;
  uniform sampler2D u_tex;
  uniform float u_time;
  uniform vec2 u_mouse;
  uniform float u_speed;
  uniform float u_energy;
  varying vec2 v_uv;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
      mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
      u.y
    );
  }

  float fbm(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    mat2 rot = mat2(0.8, 0.6, -0.6, 0.8);
    for (int i = 0; i < 4; i++) {
      v += a * noise(p);
      p = rot * p * 2.03;
      a *= 0.5;
    }
    return v;
  }

  // Protects the meditating silhouette at bottom-center so it stays razor-sharp & grounded
  float silhouetteMask(vec2 uv) {
    vec2 head = (uv - vec2(0.500, 0.775)) / vec2(0.022, 0.044);
    float mHead = smoothstep(1.25, 0.45, dot(head, head));
    vec2 torso = (uv - vec2(0.500, 0.895)) / vec2(0.056, 0.115);
    float mTorso = smoothstep(1.25, 0.40, dot(torso, torso));
    return clamp(max(mHead, mTorso), 0.0, 1.0);
  }

  void main() {
    float t = u_time;
    vec2 aspect = vec2(1920.0 / 1080.0, 1.0);

    // 1. Gentle organic camera breathing & smooth mouse parallax
    vec2 drift = vec2(sin(t * 0.21) * 0.0024, cos(t * 0.16) * 0.0016);
    float breathZoom = 0.974 - sin(t * 0.28) * 0.0035 * u_energy;
    vec2 cam = (v_uv - 0.5) * breathZoom + 0.5 + u_mouse * 0.011 + drift;
    vec2 uv = clamp(cam, 0.001, 0.999);

    // 2. Cosmic Eye / Black Hole Nebula Vortex centered at (0.502, 0.305)
    vec2 eyeCenter = vec2(0.502, 0.305);
    vec2 d = (uv - eyeCenter) * aspect;
    float r = length(d);
    float ang = atan(d.y, d.x);

    float figMask = silhouetteMask(uv);
    float skyFade = 1.0 - smoothstep(0.66, 0.76, uv.y);

    // Ring band: excludes pitch-black inner void (r < 0.07) and fades out into outer starfield
    float innerEdge = smoothstep(0.068, 0.125, r);
    float outerEdge = 1.0 - smoothstep(0.32, 0.58, r);
    float ringMask = innerEdge * outerEdge * skyFade * (1.0 - figMask);

    // Smooth counter-swirl + radial breathing ripple inside the nebula ring
    float nFlow = fbm(vec2(ang * 2.2 - t * 0.14, r * 9.5 - t * 0.22));
    float swirlAngle = (sin(t * 0.42 + r * 7.0) * 0.018 + (nFlow - 0.5) * 0.048) * u_energy * ringMask;
    float radialBreath = (sin(t * 0.65 - r * 14.0) * 0.0032 + (nFlow - 0.5) * 0.0055) * u_energy * ringMask;

    float cs = cos(swirlAngle);
    float sn = sin(swirlAngle);
    vec2 dRot = mat2(cs, -sn, sn, cs) * d;
    vec2 dir = r > 0.0001 ? (dRot / r) : vec2(0.0);
    vec2 nebulaUV = eyeCenter + (dRot + dir * radialBreath) / aspect;

    // 3. Flowing Purple Cloud Sea (bottom horizon, smoothly masking around meditating figure)
    float cloudBand = smoothstep(0.70, 0.78, uv.y);
    float cloudMask = cloudBand * (1.0 - figMask);
    vec2 finalUV = nebulaUV;

    float cloudShimmer = 0.0;
    if (cloudMask > 0.001) {
      float depth = clamp((uv.y - 0.72) / 0.28, 0.0, 1.0);
      vec2 cCoord1 = vec2(uv.x * 5.2 - t * 0.095 * u_speed, uv.y * 12.0 + t * 0.018);
      vec2 cCoord2 = vec2(uv.x * 9.8 + t * 0.065 * u_speed, uv.y * 18.0 - t * 0.025);
      float w1 = fbm(cCoord1) - 0.5;
      float w2 = fbm(cCoord2) - 0.5;
      float ampX = mix(0.0022, 0.0072, depth) * u_energy;
      float ampY = mix(0.0007, 0.0024, depth) * u_energy;
      finalUV += vec2((w1 * 0.72 + w2 * 0.45) * ampX, (w2 * 0.65) * ampY) * cloudMask;
      cloudShimmer = max(0.0, w1 + w2 * 0.6) * cloudMask;
    }

    vec3 col = texture2D(u_tex, clamp(finalUV, 0.001, 0.999)).rgb;

    // 4. Living Event-Horizon Cyan/Violet Corona + Nebula Plasma Shimmer
    float horizonRing = exp(-pow((r - 0.092) / 0.036, 2.0)) * skyFade;
    float coronaWave = 0.68 + 0.32 * sin(t * 1.15 + ang * 3.0 + nFlow * 6.0);
    col += vec3(0.16, 0.76, 1.0) * horizonRing * coronaWave * 0.16 * u_energy;

    // Fiery coral/magenta nebula breathing luminescence
    float plasmaBand = exp(-pow((r - 0.24) / 0.11, 2.0)) * skyFade;
    float plasmaPulse = (0.5 + 0.5 * sin(t * 0.72 - r * 10.0 + nFlow * 5.2));
    col += mix(vec3(0.95, 0.28, 0.48), vec3(0.58, 0.22, 0.96), nFlow) * plasmaBand * plasmaPulse * 0.11 * u_energy;

    // 5. Purple cloud mist glow & meditating silhouette crown rim-light
    col += vec3(0.68, 0.30, 1.0) * cloudShimmer * 0.22 * u_energy;

    vec2 auraD = (uv - vec2(0.500, 0.790)) * aspect;
    float auraR = length(auraD);
    float auraGlow = exp(-auraR * 7.8) * (1.0 - figMask * 0.88);
    float auraPulse = 0.65 + 0.35 * sin(t * 0.95);
    col += vec3(0.62, 0.32, 1.0) * auraGlow * auraPulse * 0.22 * u_energy;

    // Subtle vividness lift + smooth dark vignette
    float lum = dot(col, vec3(0.299, 0.587, 0.114));
    col = mix(vec3(lum), col, 1.06 + 0.04 * u_energy);
    float vig = 1.0 - smoothstep(0.58, 1.18, length((v_uv - 0.5) * vec2(1.22, 1.0)));
    col *= mix(0.80, 1.0, vig);

    gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
  }
`;

export const LivingCosmos: React.FC<LivingCosmosProps> = ({ open, onClose, visible, onToggleVisible, summary }) => {
  const initial = loadPrefs();
  const [mode, setMode] = useState<CosmosMode>(initial.mode);
  const [paused, setPaused] = useState<boolean>(initial.paused);
  const [parallax, setParallax] = useState<boolean>(initial.parallax);
  const [soundOn, setSoundOn] = useState<boolean>(false);
  const [hudHidden, setHudHidden] = useState<boolean>(false);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const scrimRef = useRef<HTMLDivElement | null>(null);

  const engineRef = useRef({
    mode: initial.mode,
    paused: initial.paused,
    parallax: initial.parallax,
    soundOn: false,
    open,
    energy: initial.mode === 'supernova' ? 1.55 : initial.mode === 'calm' ? 0.65 : 1.05,
    speed: initial.mode === 'supernova' ? 1.45 : initial.mode === 'calm' ? 0.62 : 1.0,
    mouseX: 0,
    mouseY: 0,
    smoothMX: 0,
    smoothMY: 0,
  });

  const audioRef = useRef<{
    ctx: AudioContext | null;
    master: GainNode | null;
    filter: BiquadFilterNode | null;
  }>({ ctx: null, master: null, filter: null });

  useEffect(() => {
    engineRef.current.mode = mode;
    engineRef.current.paused = paused;
    engineRef.current.parallax = parallax;
    engineRef.current.soundOn = soundOn;
    engineRef.current.open = open;

    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ mode, paused, parallax }));
    } catch {
      // ignore storage errors
    }
  }, [mode, paused, parallax, soundOn, open]);

  useEffect(() => {
    if (open) setHudHidden(false);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      } else if (e.key.toLowerCase() === 'h') {
        setHudHidden((v) => !v);
      } else if (e.key === ' ') {
        e.preventDefault();
        setPaused((v) => !v);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  useEffect(() => {
    const onFs = () => setIsFullscreen(!!document.fullscreenElement);
    document.addEventListener('fullscreenchange', onFs);
    return () => document.removeEventListener('fullscreenchange', onFs);
  }, []);

  function ensureAudio() {
    if (audioRef.current.ctx) return;
    const AC =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AC) return;

    const ctx = new AC();
    const master = ctx.createGain();
    master.gain.value = 0.0001;
    master.connect(ctx.destination);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 320;
    filter.Q.value = 1.2;
    filter.connect(master);

    // Warm deep cosmic meditation drone (108Hz root + 162Hz fifth + 216Hz octave + 324Hz shimmer)
    const freqs = [108, 162, 216.25, 324.4];
    const gains = [0.22, 0.14, 0.09, 0.045];
    freqs.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      osc.type = idx === 0 ? 'sine' : 'triangle';
      osc.frequency.value = f;
      const g = ctx.createGain();
      g.gain.value = gains[idx];
      osc.connect(g).connect(filter);
      osc.start();
    });

    // Slow breathing LFO on filter cutoff
    const lfo = ctx.createOscillator();
    lfo.type = 'sine';
    lfo.frequency.value = 0.08;
    const lfoGain = ctx.createGain();
    lfoGain.gain.value = 110;
    lfo.connect(lfoGain).connect(filter.frequency);
    lfo.start();

    audioRef.current = { ctx, master, filter };
  }

  function toggleSound() {
    ensureAudio();
    const a = audioRef.current;
    if (a.ctx && a.ctx.state === 'suspended') {
      void a.ctx.resume();
    }
    setSoundOn((v) => !v);
  }

  function toggleFullscreen() {
    if (!document.fullscreenElement) {
      void document.documentElement.requestFullscreen?.();
    } else {
      void document.exitFullscreen?.();
    }
  }

  // Main WebGL2 + Canvas2D living animation loop
  useEffect(() => {
    const displayCanvas = canvasRef.current;
    if (!displayCanvas) return;
    const ctx = displayCanvas.getContext('2d', { alpha: false });
    if (!ctx) return;

    const glCanvas = document.createElement('canvas');
    glCanvas.width = W;
    glCanvas.height = H;
    const gl =
      glCanvas.getContext('webgl2', { antialias: false, preserveDrawingBuffer: true }) ||
      glCanvas.getContext('webgl', { antialias: false, preserveDrawingBuffer: true });

    let glProgram: WebGLProgram | null = null;
    let glLoc: Record<string, WebGLUniformLocation | null> = {};

    if (gl) {
      const compile = (type: number, src: string) => {
        const sh = gl.createShader(type);
        if (!sh) return null;
        gl.shaderSource(sh, src);
        gl.compileShader(sh);
        if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
          return null;
        }
        return sh;
      };
      const vs = compile(gl.VERTEX_SHADER, VS_SRC);
      const fs = compile(gl.FRAGMENT_SHADER, FS_SRC);
      if (vs && fs) {
        glProgram = gl.createProgram();
        if (glProgram) {
          gl.attachShader(glProgram, vs);
          gl.attachShader(glProgram, fs);
          gl.linkProgram(glProgram);
          if (gl.getProgramParameter(glProgram, gl.LINK_STATUS)) {
            gl.useProgram(glProgram);
            const buf = gl.createBuffer();
            gl.bindBuffer(gl.ARRAY_BUFFER, buf);
            gl.bufferData(
              gl.ARRAY_BUFFER,
              new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
              gl.STATIC_DRAW
            );
            const posLoc = gl.getAttribLocation(glProgram, 'a_pos');
            gl.enableVertexAttribArray(posLoc);
            gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);

            glLoc = {
              time: gl.getUniformLocation(glProgram, 'u_time'),
              mouse: gl.getUniformLocation(glProgram, 'u_mouse'),
              speed: gl.getUniformLocation(glProgram, 'u_speed'),
              energy: gl.getUniformLocation(glProgram, 'u_energy'),
            };
          } else {
            glProgram = null;
          }
        }
      }
    }

    // 1. Twinkling deep-space stars (avoiding the pitch-black eye center & lower cloud sea)
    const stars = Array.from({ length: 82 }, (_, i) => {
      let u = (Math.sin(i * 91.7 + 1.3) * 0.5 + 0.5) * 0.96 + 0.02;
      let v = (Math.cos(i * 47.3 + 0.7) * 0.5 + 0.5) * 0.69 + 0.02;
      const distEye = Math.hypot((u - 0.502) * (W / H), v - 0.305);
      if (distEye < 0.095) {
        u = u < 0.5 ? 0.18 + (i % 7) * 0.02 : 0.82 - (i % 7) * 0.02;
      }
      const palette = ['#e8f6ff', '#ffffff', '#ffd7e8', '#c4b5fd', '#7dd3fc'];
      return {
        u,
        v,
        r: 0.8 + (i % 4) * 0.45,
        phase: i * 1.43,
        speed: 0.9 + (i % 6) * 0.48,
        bright: 0.34 + (i % 3) * 0.24,
        color: palette[i % palette.length],
      };
    });

    // 2. Signature anchor bright stars matching the artwork's glowing stars
    const anchorStars = [
      { u: 0.305, v: 0.072, r: 22, inner: 'rgba(210,248,255,0.92)', outer: 'rgba(56,189,248,0.34)', phase: 0.2, speed: 1.15 },
      { u: 0.697, v: 0.324, r: 30, inner: 'rgba(255,255,255,0.96)', outer: 'rgba(147,197,253,0.38)', phase: 1.5, speed: 0.95 },
      { u: 0.483, v: 0.613, r: 22, inner: 'rgba(255,244,230,0.92)', outer: 'rgba(251,113,133,0.34)', phase: 2.8, speed: 1.25 },
      { u: 0.529, v: 0.715, r: 20, inner: 'rgba(235,248,255,0.90)', outer: 'rgba(167,139,250,0.36)', phase: 4.1, speed: 1.05 },
      { u: 0.708, v: 0.478, r: 16, inner: 'rgba(244,232,255,0.88)', outer: 'rgba(192,132,252,0.32)', phase: 0.9, speed: 1.35 },
    ];

    // 3. Orbiting cosmic dust motes around the Cosmic Eye portal
    const orbiters = Array.from({ length: 56 }, (_, i) => {
      const band = i % 3;
      const radius = band === 0 ? 0.11 + (i % 9) * 0.014 : band === 1 ? 0.21 + (i % 11) * 0.015 : 0.34 + (i % 10) * 0.018;
      const hue = band === 0 ? '125,211,252' : band === 1 ? '253,164,175' : '216,180,254';
      return {
        angle: (i / 56) * Math.PI * 2 + (i % 5) * 0.3,
        radius,
        ecc: 0.92 + (i % 4) * 0.04,
        speed: (0.045 + (0.08 / (radius + 0.12))) * (i % 5 === 0 ? -0.55 : 1.0) * 0.35,
        size: 1.0 + (i % 4) * 0.55,
        hue,
        phase: i * 1.7,
        alpha: 0.26 + (i % 4) * 0.15,
      };
    });

    // 4. Rising ethereal aura motes drifting gently upward from the purple clouds
    const risingMotes = Array.from({ length: 36 }, (_, i) => ({
      u: 0.06 + ((i * 0.073) % 0.88),
      v: 0.72 + ((i * 0.097) % 0.28),
      vy: 0.012 + (i % 5) * 0.0045,
      swayAmp: 0.004 + (i % 4) * 0.002,
      swayFreq: 0.65 + (i % 5) * 0.22,
      phase: i * 2.1,
      size: 1.1 + (i % 3) * 0.65,
      hue: i % 3 === 0 ? '216,180,254' : i % 3 === 1 ? '244,114,182' : '125,211,252',
    }));

    // 5. Occasional graceful shooting stars across the outer deep-space sky
    const meteors = Array.from({ length: 3 }, (_, i) => ({
      active: false,
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      life: 0,
      maxLife: 1,
      cooldown: 2.2 + i * 3.8,
    }));

    const sceneToCanvas = (u: number, v: number, t: number, energy: number): [number, number] => {
      const s = engineRef.current;
      const driftX = Math.sin(t * 0.21) * 0.0024;
      const driftY = Math.cos(t * 0.16) * 0.0016;
      const breathZoom = 0.974 - Math.sin(t * 0.28) * 0.0035 * energy;
      const ox = s.smoothMX * 0.011 + driftX;
      const oy = s.smoothMY * 0.011 + driftY;
      return [
        ((u - ox - 0.5) / breathZoom + 0.5) * W,
        ((v - oy - 0.5) / breathZoom + 0.5) * H,
      ];
    };

    const drawStarFlare = (
      x: number,
      y: number,
      radius: number,
      inner: string,
      outer: string,
      alpha: number
    ) => {
      if (alpha <= 0.01) return;
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = alpha;

      const g = ctx.createRadialGradient(x, y, 0, x, y, radius);
      g.addColorStop(0, inner);
      g.addColorStop(0.32, outer);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, radius, 0, Math.PI * 2);
      ctx.fill();

      // Crisp 4-point diffraction cross
      const spike = radius * 1.45;
      ctx.strokeStyle = inner;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(x - spike, y);
      ctx.lineTo(x + spike, y);
      ctx.moveTo(x, y - spike);
      ctx.lineTo(x, y + spike);
      ctx.stroke();

      ctx.restore();
    };

    const onPointerMove = (e: PointerEvent) => {
      engineRef.current.mouseX = (e.clientX / window.innerWidth - 0.5) * 2;
      engineRef.current.mouseY = (e.clientY / window.innerHeight - 0.5) * 2;
    };
    window.addEventListener('pointermove', onPointerMove, { passive: true });

    let ready = false;
    let sourceImg: HTMLImageElement | null = null;
    const img = new Image();
    img.onload = () => {
      sourceImg = img;
      if (gl) {
        const tex = gl.createTexture();
        gl.bindTexture(gl.TEXTURE_2D, tex);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
      }
      ready = true;
    };
    img.src = '/assets/orbit-cosmic-bg-hd.jpg';

    let rafId = 0;
    let simTime = 0;
    let lastTime = performance.now();

    const render = (now: number) => {
      rafId = requestAnimationFrame(render);
      if (document.hidden || !ready) {
        lastTime = now;
        return;
      }

      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      const s = engineRef.current;

      const targetEnergy = s.mode === 'supernova' ? 1.6 : s.mode === 'calm' ? 0.62 : 1.08;
      const targetSpeed = s.mode === 'supernova' ? 1.48 : s.mode === 'calm' ? 0.58 : 1.0;
      s.energy += (targetEnergy - s.energy) * Math.min(1, dt * 2.5);
      s.speed += (targetSpeed - s.speed) * Math.min(1, dt * 2.5);

      if (!s.paused) {
        simTime += dt * s.speed;
      }
      const t = simTime;

      const targetMX = s.parallax ? s.mouseX : 0;
      const targetMY = s.parallax ? s.mouseY : 0;
      s.smoothMX += (targetMX - s.smoothMX) * Math.min(1, dt * 3.0);
      s.smoothMY += (targetMY - s.smoothMY) * Math.min(1, dt * 3.0);

      // Update adaptive scrim opacity (disappears in Zen mode!)
      if (scrimRef.current) {
        scrimRef.current.style.opacity = s.open ? '0' : '1';
      }

      // Smooth Web Audio gain
      const audio = audioRef.current;
      if (audio.ctx && audio.master) {
        audio.master.gain.setTargetAtTime(s.soundOn ? 0.24 : 0.0001, audio.ctx.currentTime, 0.4);
      }

      // Draw WebGL2 animated shader base
      if (gl && glProgram) {
        gl.viewport(0, 0, W, H);
        gl.uniform1f(glLoc.time, t);
        gl.uniform2f(glLoc.mouse, s.smoothMX, s.smoothMY);
        gl.uniform1f(glLoc.speed, s.speed);
        gl.uniform1f(glLoc.energy, s.energy);
        gl.drawArrays(gl.TRIANGLES, 0, 6);
        ctx.drawImage(glCanvas, 0, 0);
      } else if (sourceImg) {
        ctx.drawImage(sourceImg, 0, 0, W, H);
      }

      // Overlay 1: Twinkling pinpoint stars
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (const st of stars) {
        const [sx, sy] = sceneToCanvas(st.u, st.v, t, s.energy);
        const tw = 0.28 + 0.72 * Math.pow(0.5 + 0.5 * Math.sin(t * st.speed + st.phase), 2.4);
        ctx.globalAlpha = Math.min(1, st.bright * tw * (0.75 + s.energy * 0.25));
        ctx.fillStyle = st.color;
        ctx.beginPath();
        ctx.arc(sx, sy, st.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      // Overlay 2: Breathing diffraction flares on signature bright stars
      for (const as of anchorStars) {
        const [ax, ay] = sceneToCanvas(as.u, as.v, t, s.energy);
        const pulse = 0.35 + 0.65 * Math.pow(0.5 + 0.5 * Math.sin(t * as.speed + as.phase), 2.0);
        drawStarFlare(ax, ay, as.r * (0.85 + pulse * 0.35), as.inner, as.outer, pulse * 0.45 * Math.min(1.25, s.energy));
      }

      // Overlay 3: Orbiting stardust particles swirling around the Cosmic Eye
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const aspectRatio = W / H;
      for (const orb of orbiters) {
        if (!s.paused) {
          orb.angle += orb.speed * dt * s.speed;
        }
        const ou = 0.502 + (Math.cos(orb.angle) * orb.radius) / aspectRatio;
        const ov = 0.305 + Math.sin(orb.angle) * orb.radius * orb.ecc;
        if (ov > 0.74) continue;
        const [ox, oy] = sceneToCanvas(ou, ov, t, s.energy);
        const shimmer = 0.42 + 0.58 * (0.5 + 0.5 * Math.sin(t * 2.1 + orb.phase));
        const horizonFade = 1 - Math.max(0, (ov - 0.62) / 0.12);
        const alpha = orb.alpha * shimmer * horizonFade * Math.min(1.3, s.energy);
        if (alpha <= 0.01) continue;

        ctx.fillStyle = `rgba(${orb.hue}, ${alpha.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(ox, oy, orb.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      // Overlay 4: Rising luminous violet/magenta motes drifting up from the cloud sea
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (const m of risingMotes) {
        if (!s.paused) {
          m.v -= m.vy * dt * s.speed;
          if (m.v < 0.34) {
            m.v = 0.99;
            m.u = 0.05 + ((m.u + 0.37) % 0.9);
          }
        }
        const mu = m.u + Math.sin(t * m.swayFreq + m.phase) * m.swayAmp;
        const [mx, my] = sceneToCanvas(mu, m.v, t, s.energy);
        const envBottom = Math.min(1, (1.0 - m.v) / 0.08);
        const envTop = Math.min(1, (m.v - 0.34) / 0.24);
        const pulse = 0.45 + 0.55 * Math.sin(t * 1.9 + m.phase);
        const alpha = envBottom * envTop * pulse * 0.48 * Math.min(1.3, s.energy);
        if (alpha <= 0.01) continue;

        const g = ctx.createRadialGradient(mx, my, 0, mx, my, m.size * 3.8);
        g.addColorStop(0, `rgba(255, 255, 255, ${alpha.toFixed(3)})`);
        g.addColorStop(0.35, `rgba(${m.hue}, ${(alpha * 0.72).toFixed(3)})`);
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(mx, my, m.size * 3.8, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      // Overlay 5: Occasional subtle shooting stars across outer deep space
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.lineCap = 'round';
      for (const met of meteors) {
        if (!s.paused) {
          if (!met.active) {
            met.cooldown -= dt * (s.mode === 'supernova' ? 2.1 : s.mode === 'calm' ? 0.5 : 1.0);
            if (met.cooldown <= 0) {
              met.active = true;
              const fromLeft = Math.random() > 0.45;
              met.x = fromLeft ? W * (0.04 + Math.random() * 0.32) : W * (0.64 + Math.random() * 0.32);
              met.y = H * (0.03 + Math.random() * 0.24);
              const speed = 560 + Math.random() * 380;
              const dirAngle = fromLeft ? 0.24 + Math.random() * 0.28 : Math.PI - (0.24 + Math.random() * 0.28);
              met.vx = Math.cos(dirAngle) * speed;
              met.vy = Math.sin(dirAngle) * speed;
              met.life = 0;
              met.maxLife = 0.62 + Math.random() * 0.48;
            }
          } else {
            met.x += met.vx * dt;
            met.y += met.vy * dt;
            met.life += dt;
            if (met.life >= met.maxLife) {
              met.active = false;
              met.cooldown = 4.2 + Math.random() * 6.5;
            }
          }
        }
        if (met.active) {
          const p = met.life / met.maxLife;
          const alpha = Math.sin(p * Math.PI) * 0.78;
          const tailLen = 0.16;
          const tx = met.x - met.vx * tailLen;
          const ty = met.y - met.vy * tailLen;
          const grad = ctx.createLinearGradient(met.x, met.y, tx, ty);
          grad.addColorStop(0, `rgba(255, 255, 255, ${alpha.toFixed(3)})`);
          grad.addColorStop(0.35, `rgba(165, 225, 255, ${(alpha * 0.65).toFixed(3)})`);
          grad.addColorStop(1, 'rgba(168, 85, 247, 0)');
          ctx.strokeStyle = grad;
          ctx.lineWidth = 2.0;
          ctx.beginPath();
          ctx.moveTo(met.x, met.y);
          ctx.lineTo(tx, ty);
          ctx.stroke();
        }
      }
      ctx.restore();
    };

    rafId = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('pointermove', onPointerMove);
      if (audioRef.current.ctx) {
        void audioRef.current.ctx.close();
        audioRef.current = { ctx: null, master: null, filter: null };
      }
    };
  }, []);

  return (
    <>
      <canvas
        ref={canvasRef}
        width={W}
        height={H}
        className={`orb-cosmos-canvas ${open ? 'is-zen' : ''}`}
        aria-hidden="true"
      />
      <div
        ref={scrimRef}
        className={`orb-cosmos-scrim ${open ? 'is-zen' : ''}`}
        aria-hidden="true"
      />

      {open && (
        <div
          className={`orb-cosmos-overlay ${hudHidden ? 'is-hud-hidden' : ''}`}
          role="dialog"
          aria-label="ORBIT Living Cosmos"
        >
          <div className="orb-cosmos-top">
            <div className="orb-cosmos-top-left">
              <button
                type="button"
                className="orb-cosmos-pill-btn"
                onClick={onClose}
                title="Torna a ORBIT 777 (Esc)"
              >
                <ArrowLeft size={14} />
                <span>Torna a ORBIT</span>
              </button>
              <div className="orb-cosmos-badge">
                <i aria-hidden="true" />
                <span>ORBIT 777 · Living Cosmos</span>
              </div>
            </div>

            {summary && (
              <div className="orb-cosmos-summary">
                <small>{summary.label}</small>
                <strong>{summary.value}</strong>
              </div>
            )}
          </div>

          <div className="orb-cosmos-dock" role="toolbar" aria-label="Controlli Living Cosmos">
            <button
              type="button"
              className={`orb-cosmos-btn ${!paused ? 'is-active' : ''}`}
              onClick={() => setPaused((v) => !v)}
              title="Play / Pausa animazione (Spazio)"
            >
              {paused ? <Play size={13} /> : <Pause size={13} />}
              <span>{paused ? 'Riprendi' : 'Attivo'}</span>
            </button>

            <span className="orb-cosmos-sep" />

            <button
              type="button"
              className={`orb-cosmos-btn ${mode === 'calm' ? 'is-active' : ''}`}
              onClick={() => setMode('calm')}
              title="Flusso meditativo lento e sereno"
            >
              <Wind size={13} />
              <span>Calma</span>
            </button>
            <button
              type="button"
              className={`orb-cosmos-btn ${mode === 'vortex' ? 'is-active' : ''}`}
              onClick={() => setMode('vortex')}
              title="Vortice cosmico equilibrato e stelle vive"
            >
              <Orbit size={13} />
              <span>Vortice</span>
            </button>
            <button
              type="button"
              className={`orb-cosmos-btn ${mode === 'supernova' ? 'is-active' : ''}`}
              onClick={() => setMode('supernova')}
              title="Energia cosmica intensa e pioggia di stelle cadenti"
            >
              <Flame size={13} />
              <span>Supernova</span>
            </button>

            <span className="orb-cosmos-sep" />

            <button
              type="button"
              className={`orb-cosmos-btn ${parallax ? 'is-active' : ''}`}
              onClick={() => setParallax((v) => !v)}
              title="Profondità reattiva al movimento del mouse"
            >
              <Sparkles size={13} />
              <span>Parallax</span>
            </button>
            <button
              type="button"
              className={`orb-cosmos-btn ${soundOn ? 'is-active' : ''}`}
              onClick={toggleSound}
              title="Drone cosmico meditativo 108Hz (Web Audio)"
            >
              {soundOn ? <Volume2 size={13} /> : <VolumeX size={13} />}
              <span>{soundOn ? 'Audio On' : 'Audio Off'}</span>
            </button>

            <span className="orb-cosmos-sep" />

            <button
              type="button"
              className={`orb-cosmos-btn ${!visible ? 'is-active' : ''}`}
              onClick={onToggleVisible}
              aria-pressed={!visible}
              title={visible ? 'Nascondi Cosmos e mostra uno sfondo nero' : 'Riattiva lo sfondo Cosmos'}
            >
              {visible ? <EyeOff size={13} /> : <Eye size={13} />}
              <span>{visible ? 'Sfondo nero' : 'Mostra Cosmos'}</span>
            </button>

            <span className="orb-cosmos-sep" />

            <button
              type="button"
              className="orb-cosmos-btn"
              onClick={toggleFullscreen}
              title="Schermo intero"
            >
              {isFullscreen ? <Minimize2 size={13} /> : <Maximize2 size={13} />}
              <span>{isFullscreen ? 'Riduci' : 'Fullscreen'}</span>
            </button>
            <button
              type="button"
              className="orb-cosmos-btn"
              onClick={() => setHudHidden(true)}
              title="Nascondi controlli (H)"
            >
              <EyeOff size={13} />
              <span>Nascondi</span>
            </button>
          </div>

          {hudHidden && (
            <div className="orb-cosmos-reveal-row">
              <button
                type="button"
                className="orb-cosmos-pill-btn"
                onClick={() => setHudHidden(false)}
              >
                Mostra controlli
              </button>
              <button
                type="button"
                className="orb-cosmos-pill-btn"
                onClick={onClose}
              >
                Torna a ORBIT
              </button>
            </div>
          )}
        </div>
      )}
    </>
  );
};
