/**
 * ORBIT 777 — Audio Notification Service (Web Audio API)
 * Notifiche audio discrete al completamento di task e milestone critiche.
 * 100% nativo nel browser (zero dipendenze esterne, zero asset MP3 da scaricare).
 */

const AUDIO_STORAGE_KEY = 'orbit-777-audio-enabled';

class AudioNotificationService {
  private ctx: AudioContext | null = null;
  private enabled: boolean = true;

  constructor() {
    try {
      const stored = localStorage.getItem(AUDIO_STORAGE_KEY);
      this.enabled = stored !== null ? stored === 'true' : true;
    } catch {
      this.enabled = true;
    }
  }

  private getContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    const AudioCtxClass =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtxClass) return null;

    if (!this.ctx) {
      this.ctx = new AudioCtxClass();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public isEnabled(): boolean {
    return this.enabled;
  }

  public setEnabled(val: boolean): void {
    this.enabled = val;
    try {
      localStorage.setItem(AUDIO_STORAGE_KEY, String(val));
    } catch {
      // ignore
    }
  }

  public toggleEnabled(): boolean {
    this.setEnabled(!this.enabled);
    if (this.enabled) {
      // Sound feedback when turning on
      this.playMilestoneSound(false);
    }
    return this.enabled;
  }

  /**
   * Riproduce un feedback sonoro discreto:
   * - standard: lieve rintocco morbido ad alta fedeltà (ad es. per task ordinarie)
   * - critical: arpeggio etereo a 3 toni per milestone critiche / completamento nodi WBS
   */
  public playMilestoneSound(isCritical: boolean = false): void {
    if (!this.enabled) return;

    try {
      const ctx = this.getContext();
      if (!ctx) return;

      const now = ctx.currentTime;

      if (!isCritical) {
        // Rintocco discreto standard (tipo tap tattile premium)
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const filter = ctx.createBiquadFilter();

        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(2400, now);

        osc.type = 'sine';
        osc.frequency.setValueAtTime(880, now); // A5
        osc.frequency.exponentialRampToValueAtTime(1320, now + 0.08);

        gain.gain.setValueAtTime(0.08, now);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.12);

        osc.connect(filter);
        filter.connect(gain);
        gain.connect(ctx.destination);

        osc.start(now);
        osc.stop(now + 0.13);
      } else {
        // Milestone Critica: elegante accordo arpeggiato a 3 toni (E5 -> G#5 -> B5 -> E6)
        const notes = [659.25, 830.61, 987.77, 1318.51];
        notes.forEach((freq, idx) => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          const filter = ctx.createBiquadFilter();

          const noteStart = now + idx * 0.05;
          const noteDuration = 0.38 - idx * 0.04;

          filter.type = 'lowpass';
          filter.frequency.setValueAtTime(3200, noteStart);

          osc.type = idx === 3 ? 'sine' : 'triangle';
          osc.frequency.setValueAtTime(freq, noteStart);

          // Volume discreto ma chiaro (0.07 max)
          gain.gain.setValueAtTime(0.0001, noteStart);
          gain.gain.linearRampToValueAtTime(0.07, noteStart + 0.015);
          gain.gain.exponentialRampToValueAtTime(0.0001, noteStart + noteDuration);

          osc.connect(filter);
          filter.connect(gain);
          gain.connect(ctx.destination);

          osc.start(noteStart);
          osc.stop(noteStart + noteDuration + 0.02);
        });
      }
    } catch (err) {
      // Audio context might fail on un-interacted page, ignore gracefully
      console.warn('Audio feedback error:', err);
    }
  }
}

export const audioNotifier = new AudioNotificationService();
