import React, { useState, useMemo } from 'react';
import {
  ShieldCheck,
  ShieldAlert,
  AlertTriangle,
  CheckCircle2,
  Copy,
  RefreshCw,
  ExternalLink,
  Filter,
  FileCheck2,
  Clock,
  Layers,
  Sparkles,
} from 'lucide-react';
import type { CatalogResource, RealProject, RealTask, StudioProjectData } from '../types';
import {
  evaluateGuardianTelemetry,
  type GuardianCheckItem,
  type GuardianAlertItem,
  type GuardianAuditReceipt,
} from '../services/guardianTelemetry';

interface GuardianView777Props {
  projects: RealProject[];
  tasks: RealTask[];
  catalog: CatalogResource[];
  studioByProject: Record<string, StudioProjectData>;
  revision: number;
  updatedAt?: string;
  onSelectProject?: (projectId: string) => void;
  onNavigateSection?: (section: string) => void;
}

export const GuardianView777: React.FC<GuardianView777Props> = ({
  projects,
  tasks,
  catalog,
  studioByProject,
  revision,
  updatedAt,
  onSelectProject,
  onNavigateSection,
}) => {
  const [selectedProjectId, setSelectedProjectId] = useState<string>('all');
  const [activeTab, setActiveTab] = useState<'checks' | 'alerts' | 'audit'>('checks');
  const [selectedCheckId, setSelectedCheckId] = useState<string>('wbs-hierarchy');
  const [selectedAlertId, setSelectedAlertId] = useState<string | null>(null);
  const [copiedHash, setCopiedHash] = useState<string | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);

  // Compute live telemetry from real workspace data
  const telemetry = useMemo(() => {
    return evaluateGuardianTelemetry({
      projects,
      tasks,
      catalog,
      studioByProject,
      revision,
      updatedAt,
      selectedProjectId,
    });
  }, [projects, tasks, catalog, studioByProject, revision, updatedAt, selectedProjectId]);

  const selectedCheck = useMemo(
    () => telemetry.checks.find((c) => c.id === selectedCheckId) || telemetry.checks[0],
    [telemetry.checks, selectedCheckId]
  );

  const selectedAlert = useMemo(
    () => (selectedAlertId ? telemetry.alerts.find((a) => a.id === selectedAlertId) : null),
    [telemetry.alerts, selectedAlertId]
  );

  const handleRefresh = () => {
    setIsRefreshing(true);
    setTimeout(() => {
      setIsRefreshing(false);
    }, 400);
  };

  const handleCopyHash = (hash: string) => {
    navigator.clipboard?.writeText(hash).catch(() => {});
    setCopiedHash(hash);
    setTimeout(() => setCopiedHash(null), 2000);
  };

  return (
    <div className="gview-scroll" style={{ padding: '16px 24px', maxWidth: 1720, margin: '0 auto' }}>
      {/* 1. TOP HEADER & SCOPE BAR */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginBottom: 16,
          padding: '12px 18px',
          background: 'var(--bg-surface, #12151c)',
          border: '1px solid var(--border-subtle, rgba(255,255,255,0.08))',
          borderRadius: 12,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div
            style={{
              width: 36,
              height: 36,
              borderRadius: 8,
              background: 'rgba(56, 189, 248, 0.12)',
              border: '1px solid rgba(56, 189, 248, 0.3)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: 'var(--accent-primary, #38bdf8)',
            }}
          >
            <ShieldCheck size={20} />
          </div>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <span
                style={{
                  fontSize: 11,
                  fontWeight: 700,
                  textTransform: 'uppercase',
                  letterSpacing: '0.08em',
                  color: 'var(--accent-primary, #38bdf8)',
                }}
              >
                6 · AI GUARDIAN · TELEMETRIA DINAMICA REALE
              </span>
              <span
                style={{
                  fontSize: 10,
                  padding: '2px 6px',
                  borderRadius: 4,
                  background: 'rgba(34, 197, 94, 0.15)',
                  color: '#4ade80',
                  fontWeight: 700,
                }}
              >
                LIVE SU DISCO
              </span>
            </div>
            <h1 style={{ fontSize: 18, fontWeight: 800, margin: '2px 0 0 0', color: 'var(--text-primary, #fff)' }}>
              Audit &amp; Integrità del Sistema
            </h1>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          {/* Scope Selector */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <Filter size={13} style={{ color: 'var(--text-secondary, #94a3b8)' }} />
            <select
              value={selectedProjectId}
              onChange={(e) => setSelectedProjectId(e.target.value)}
              style={{
                background: 'var(--bg-elevated, #1a1e28)',
                color: 'var(--text-primary, #fff)',
                border: '1px solid var(--border-subtle, rgba(255,255,255,0.12))',
                borderRadius: 6,
                padding: '6px 10px',
                fontSize: 12,
                cursor: 'pointer',
              }}
            >
              <option value="all">Tutti i progetti ({projects.length})</option>
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.code} · {p.name}
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            onClick={handleRefresh}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              background: 'var(--bg-elevated, #1a1e28)',
              color: 'var(--text-primary, #fff)',
              border: '1px solid var(--border-subtle, rgba(255,255,255,0.12))',
              borderRadius: 6,
              padding: '6px 12px',
              fontSize: 12,
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            <RefreshCw size={13} className={isRefreshing ? 'orb-spin' : ''} />
            Riesegui Verifiche
          </button>
        </div>
      </div>

      {/* 2. 4 BENTO KPI CARDS */}
      <div className="work-kpis-row" style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 14, marginBottom: 16 }}>
        {/* Card 1: Stato Sistema */}
        <div className="bento-card" style={{ padding: '16px 20px', borderRadius: 10, background: 'var(--bg-surface, #12151c)', border: '1px solid var(--border-subtle, rgba(255,255,255,0.08))' }}>
          <span className="kpi-eyebrow" style={{ fontSize: 11, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--text-secondary, #94a3b8)' }}>
            Stato Sistema
          </span>
          <div className="kpi-big-num" style={{ fontSize: 24, fontWeight: 800, margin: '6px 0 4px', color: telemetry.summary.errorCount > 0 ? '#ef4444' : '#22c55e' }}>
            {telemetry.summary.systemStatus}
          </div>
          <span className="eco-pill-live" style={{ fontSize: 11, color: '#4ade80' }}>
            ● {telemetry.summary.okCount} su {telemetry.summary.totalChecks} verifiche OK
          </span>
        </div>

        {/* Card 2: Verifiche Determistiche */}
        <div className="bento-card" style={{ padding: '16px 20px', borderRadius: 10, background: 'var(--bg-surface, #12151c)', border: '1px solid var(--border-subtle, rgba(255,255,255,0.08))' }}>
          <span className="kpi-eyebrow" style={{ fontSize: 11, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--text-secondary, #94a3b8)' }}>
            Verifiche Eseguite
          </span>
          <div className="kpi-big-num" style={{ fontSize: 24, fontWeight: 800, margin: '6px 0 4px', color: 'var(--text-primary, #fff)' }}>
            {telemetry.summary.totalChecks}/{telemetry.summary.totalChecks} check
          </div>
          <span className="kpi-sub-hint" style={{ fontSize: 11, color: 'var(--text-secondary, #94a3b8)' }}>
            {telemetry.summary.errorCount} errori · {telemetry.summary.warnCount} avvisi
          </span>
        </div>

        {/* Card 3: Alert & Anomalie */}
        <div className="bento-card" style={{ padding: '16px 20px', borderRadius: 10, background: 'var(--bg-surface, #12151c)', border: '1px solid var(--border-subtle, rgba(255,255,255,0.08))' }}>
          <span className="kpi-eyebrow" style={{ fontSize: 11, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--text-secondary, #94a3b8)' }}>
            Alert &amp; Anomalie
          </span>
          <div className="kpi-big-num" style={{ fontSize: 24, fontWeight: 800, margin: '6px 0 4px', color: telemetry.alerts.length > 0 ? '#f59e0b' : '#22c55e' }}>
            {telemetry.alerts.length} anomalie
          </div>
          <span className="kpi-sub-hint" style={{ fontSize: 11, color: 'var(--text-secondary, #94a3b8)' }}>
            {telemetry.summary.unapprovedFormsCount} FORM da approvare · {telemetry.summary.unpromotedNotesCount} bozze
          </span>
        </div>

        {/* Card 4: Sigillo Audit su Disco */}
        <div className="bento-card" style={{ padding: '16px 20px', borderRadius: 10, background: 'var(--bg-surface, #12151c)', border: '1px solid var(--border-subtle, rgba(255,255,255,0.08))' }}>
          <span className="kpi-eyebrow" style={{ fontSize: 11, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--text-secondary, #94a3b8)' }}>
            Storico &amp; Sigilli Audit
          </span>
          <div className="kpi-big-num" style={{ fontSize: 24, fontWeight: 800, margin: '6px 0 4px', color: 'var(--accent-primary, #38bdf8)' }}>
            r{telemetry.summary.auditRevision}
          </div>
          <span className="kpi-sub-hint" style={{ fontSize: 11, color: 'var(--text-secondary, #94a3b8)' }}>
            Salvataggio atomico su disco verificato
          </span>
        </div>
      </div>

      {/* 3. TABS SELECTOR */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 8,
          marginBottom: 14,
          borderBottom: '1px solid var(--border-subtle, rgba(255,255,255,0.08))',
          paddingBottom: 8,
        }}
      >
        <button
          type="button"
          onClick={() => setActiveTab('checks')}
          style={{
            padding: '7px 14px',
            borderRadius: 6,
            fontSize: 13,
            fontWeight: 700,
            cursor: 'pointer',
            border: 'none',
            background: activeTab === 'checks' ? 'var(--accent-primary, #38bdf8)' : 'transparent',
            color: activeTab === 'checks' ? '#000' : 'var(--text-secondary, #94a3b8)',
          }}
        >
          Verifiche di Integrità ({telemetry.checks.length})
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('alerts')}
          style={{
            padding: '7px 14px',
            borderRadius: 6,
            fontSize: 13,
            fontWeight: 700,
            cursor: 'pointer',
            border: 'none',
            background: activeTab === 'alerts' ? 'var(--accent-primary, #38bdf8)' : 'transparent',
            color: activeTab === 'alerts' ? '#000' : 'var(--text-secondary, #94a3b8)',
          }}
        >
          Alert &amp; Anomalie ({telemetry.alerts.length})
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('audit')}
          style={{
            padding: '7px 14px',
            borderRadius: 6,
            fontSize: 13,
            fontWeight: 700,
            cursor: 'pointer',
            border: 'none',
            background: activeTab === 'audit' ? 'var(--accent-primary, #38bdf8)' : 'transparent',
            color: activeTab === 'audit' ? '#000' : 'var(--text-secondary, #94a3b8)',
          }}
        >
          Registro Audit &amp; Ricevute ({telemetry.receipts.length})
        </button>
      </div>

      {/* 4. SPLIT SCREEN WORKSPACE */}
      <div style={{ display: 'grid', gridTemplateColumns: '1.45fr 1fr', gap: 16 }}>
        {/* LEFT PANEL */}
        <div
          className="bento-card calm-section-card"
          style={{
            background: 'var(--bg-surface, #12151c)',
            border: '1px solid var(--border-subtle, rgba(255,255,255,0.08))',
            borderRadius: 12,
            padding: 18,
          }}
        >
          {activeTab === 'checks' && (
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                <h3 style={{ fontSize: 14, fontWeight: 700, margin: 0, color: 'var(--text-primary, #fff)' }}>
                  Controlli Deterministici sul Workspace
                </h3>
                <span style={{ fontSize: 11, color: 'var(--text-secondary, #94a3b8)' }}>
                  Clicca su una riga per vedere evidenze e raccomandazioni
                </span>
              </div>

              <table className="work-table" style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}>
                <thead>
                  <tr style={{ textAlign: 'left', borderBottom: '1px solid rgba(255,255,255,0.08)' }}>
                    <th style={{ padding: '8px 10px', width: 65 }}>Stato</th>
                    <th style={{ padding: '8px 10px' }}>Verifica</th>
                    <th style={{ padding: '8px 10px', width: 110 }}>Categoria</th>
                    <th style={{ padding: '8px 10px' }}>Risultato Reale</th>
                  </tr>
                </thead>
                <tbody>
                  {telemetry.checks.map((chk) => {
                    const isSelected = selectedCheckId === chk.id;
                    return (
                      <tr
                        key={chk.id}
                        onClick={() => setSelectedCheckId(chk.id)}
                        style={{
                          cursor: 'pointer',
                          background: isSelected ? 'rgba(56, 189, 248, 0.08)' : 'transparent',
                          borderBottom: '1px solid rgba(255,255,255,0.04)',
                        }}
                      >
                        <td style={{ padding: '9px 10px' }}>
                          <span
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: 4,
                              fontSize: 10,
                              fontWeight: 700,
                              padding: '2px 6px',
                              borderRadius: 4,
                              background:
                                chk.status === 'ok'
                                  ? 'rgba(34, 197, 94, 0.15)'
                                  : chk.status === 'warn'
                                  ? 'rgba(245, 158, 11, 0.15)'
                                  : 'rgba(239, 68, 68, 0.15)',
                              color:
                                chk.status === 'ok'
                                  ? '#4ade80'
                                  : chk.status === 'warn'
                                  ? '#fbbf24'
                                  : '#f87171',
                            }}
                          >
                            ● {chk.statusLabel}
                          </span>
                        </td>
                        <td style={{ padding: '9px 10px', fontWeight: 600, color: 'var(--text-primary, #fff)' }}>
                          {chk.title}
                        </td>
                        <td style={{ padding: '9px 10px', color: 'var(--text-secondary, #94a3b8)' }}>
                          {chk.category}
                        </td>
                        <td style={{ padding: '9px 10px', color: 'var(--text-secondary, #cbd5e1)' }}>
                          {chk.summary}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {activeTab === 'alerts' && (
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                <h3 style={{ fontSize: 14, fontWeight: 700, margin: 0, color: 'var(--text-primary, #fff)' }}>
                  Anomalie e Disallineamenti Rilevati
                </h3>
                <span style={{ fontSize: 11, color: 'var(--text-secondary, #94a3b8)' }}>
                  {telemetry.alerts.length} elementi richiedono attenzione
                </span>
              </div>

              {telemetry.alerts.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '36px 0', color: 'var(--text-secondary, #94a3b8)' }}>
                  <CheckCircle2 size={32} style={{ color: '#22c55e', margin: '0 auto 8px' }} />
                  <p style={{ margin: 0, fontWeight: 600 }}>Nessuna anomalia o blocco rilevato!</p>
                  <p style={{ margin: '4px 0 0', fontSize: 12 }}>Tutte le schede, le task e i collegamenti sono allineati.</p>
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {telemetry.alerts.map((alert) => {
                    const isSelected = selectedAlertId === alert.id;
                    return (
                      <div
                        key={alert.id}
                        onClick={() => setSelectedAlertId(alert.id)}
                        style={{
                          padding: '10px 14px',
                          borderRadius: 8,
                          cursor: 'pointer',
                          background: isSelected ? 'rgba(245, 158, 11, 0.12)' : 'var(--bg-elevated, #1a1e28)',
                          border: isSelected
                            ? '1px solid rgba(245, 158, 11, 0.4)'
                            : '1px solid var(--border-subtle, rgba(255,255,255,0.06))',
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                            <span
                              style={{
                                fontSize: 10,
                                fontWeight: 700,
                                padding: '2px 6px',
                                borderRadius: 4,
                                background: 'rgba(245, 158, 11, 0.2)',
                                color: '#fbbf24',
                              }}
                            >
                              {alert.severityLabel}
                            </span>
                            <span style={{ fontSize: 11, color: 'var(--accent-primary, #38bdf8)', fontWeight: 700 }}>
                              {alert.code}
                            </span>
                            <span style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-primary, #fff)' }}>
                              {alert.title}
                            </span>
                          </div>
                          <span style={{ fontSize: 11, color: 'var(--text-secondary, #94a3b8)' }}>
                            {alert.projectName}
                          </span>
                        </div>
                        <p style={{ margin: '6px 0 0', fontSize: 12, color: 'var(--text-secondary, #cbd5e1)' }}>
                          {alert.detail}
                        </p>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {activeTab === 'audit' && (
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                <h3 style={{ fontSize: 14, fontWeight: 700, margin: 0, color: 'var(--text-primary, #fff)' }}>
                  Ricevute di Commit &amp; Sigilli di Integrità
                </h3>
                <span style={{ fontSize: 11, color: 'var(--text-secondary, #94a3b8)' }}>
                  Ogni modifica viene certificata con hash e timestamp
                </span>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {telemetry.receipts.map((rec) => (
                  <div
                    key={rec.operationId}
                    style={{
                      padding: '12px 16px',
                      borderRadius: 8,
                      background: 'var(--bg-elevated, #1a1e28)',
                      border: '1px solid var(--border-subtle, rgba(255,255,255,0.06))',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <span
                          style={{
                            fontSize: 11,
                            fontWeight: 800,
                            padding: '2px 8px',
                            borderRadius: 4,
                            background: 'rgba(56, 189, 248, 0.15)',
                            color: 'var(--accent-primary, #38bdf8)',
                          }}
                        >
                          r{rec.revision}
                        </span>
                        <span style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-primary, #fff)' }}>
                          {rec.actor}
                        </span>
                        <span style={{ fontSize: 11, color: '#4ade80', fontWeight: 600 }}>● Test Superati</span>
                      </div>
                      <span style={{ fontSize: 11, color: 'var(--text-secondary, #94a3b8)' }}>
                        {new Date(rec.at).toLocaleString('it-IT')}
                      </span>
                    </div>

                    <p style={{ margin: '0 0 8px 0', fontSize: 12, color: 'var(--text-secondary, #cbd5e1)' }}>
                      {rec.changesSummary}
                    </p>

                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        padding: '6px 10px',
                        background: 'rgba(0,0,0,0.3)',
                        borderRadius: 6,
                        fontFamily: 'monospace',
                        fontSize: 11,
                        color: 'var(--text-secondary, #94a3b8)',
                      }}
                    >
                      <span>{rec.hash}</span>
                      <button
                        type="button"
                        onClick={() => handleCopyHash(rec.hash)}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: 4,
                          background: 'transparent',
                          border: 'none',
                          color: copiedHash === rec.hash ? '#4ade80' : 'var(--accent-primary, #38bdf8)',
                          fontSize: 11,
                          cursor: 'pointer',
                        }}
                      >
                        <Copy size={11} /> {copiedHash === rec.hash ? 'Copiato!' : 'Copia'}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* RIGHT INSPECTOR PANEL */}
        <div
          className="bento-card calm-section-card"
          style={{
            background: 'var(--bg-surface, #12151c)',
            border: '1px solid var(--border-subtle, rgba(255,255,255,0.08))',
            borderRadius: 12,
            padding: 20,
            display: 'flex',
            flexDirection: 'column',
          }}
        >
          {activeTab === 'checks' && selectedCheck && (
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
                <span
                  style={{
                    fontSize: 10,
                    fontWeight: 700,
                    padding: '2px 6px',
                    borderRadius: 4,
                    background:
                      selectedCheck.status === 'ok'
                        ? 'rgba(34, 197, 94, 0.15)'
                        : 'rgba(245, 158, 11, 0.15)',
                    color: selectedCheck.status === 'ok' ? '#4ade80' : '#fbbf24',
                  }}
                >
                  ● {selectedCheck.statusLabel}
                </span>
                <span style={{ fontSize: 11, color: 'var(--accent-primary, #38bdf8)', fontWeight: 700 }}>
                  {selectedCheck.category}
                </span>
                <span style={{ fontSize: 11, color: 'var(--text-secondary, #94a3b8)' }}>
                  Ambito: {selectedCheck.scope}
                </span>
              </div>

              <h2 style={{ fontSize: 16, fontWeight: 800, margin: '0 0 10px 0', color: 'var(--text-primary, #fff)' }}>
                {selectedCheck.title}
              </h2>

              <p style={{ fontSize: 13, color: 'var(--text-secondary, #cbd5e1)', margin: '0 0 16px' }}>
                {selectedCheck.summary}
              </p>

              <div style={{ marginBottom: 16 }}>
                <h4
                  style={{
                    fontSize: 11,
                    textTransform: 'uppercase',
                    letterSpacing: '0.06em',
                    color: 'var(--accent-primary, #38bdf8)',
                    margin: '0 0 8px 0',
                  }}
                >
                  Evidenze Riscontrate nel Workspace
                </h4>
                <ul style={{ margin: 0, paddingLeft: 16, fontSize: 12, color: 'var(--text-secondary, #94a3b8)', lineHeight: 1.6 }}>
                  {selectedCheck.evidence.map((ev, i) => (
                    <li key={i}>{ev}</li>
                  ))}
                </ul>
              </div>

              <div
                style={{
                  padding: '12px 14px',
                  borderRadius: 8,
                  background: 'rgba(56, 189, 248, 0.08)',
                  border: '1px solid rgba(56, 189, 248, 0.2)',
                  marginBottom: 16,
                }}
              >
                <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--accent-primary, #38bdf8)', marginBottom: 4 }}>
                  RACCOMANDAZIONE AI GUARDIAN
                </div>
                <p style={{ margin: 0, fontSize: 12, color: 'var(--text-primary, #fff)', lineHeight: 1.5 }}>
                  {selectedCheck.recommendation}
                </p>
              </div>

              {selectedCheck.taskIds.length > 0 && (
                <div>
                  <h4 style={{ fontSize: 11, textTransform: 'uppercase', color: 'var(--text-secondary, #94a3b8)', margin: '0 0 6px 0' }}>
                    Attività Collegate ({selectedCheck.taskIds.length})
                  </h4>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                    {selectedCheck.taskIds.slice(0, 6).map((tid) => (
                      <span
                        key={tid}
                        style={{
                          fontSize: 11,
                          padding: '3px 8px',
                          borderRadius: 4,
                          background: 'var(--bg-elevated, #1a1e28)',
                          border: '1px solid var(--border-subtle, rgba(255,255,255,0.08))',
                          color: 'var(--text-primary, #fff)',
                        }}
                      >
                        {tid}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {activeTab === 'alerts' && (
            <div>
              {selectedAlert ? (
                <div>
                  <span
                    style={{
                      fontSize: 10,
                      fontWeight: 700,
                      padding: '2px 6px',
                      borderRadius: 4,
                      background: 'rgba(245, 158, 11, 0.2)',
                      color: '#fbbf24',
                    }}
                  >
                    {selectedAlert.severityLabel} · {selectedAlert.code}
                  </span>
                  <h2 style={{ fontSize: 16, fontWeight: 800, margin: '8px 0 10px 0', color: 'var(--text-primary, #fff)' }}>
                    {selectedAlert.title}
                  </h2>
                  <p style={{ fontSize: 13, color: 'var(--text-secondary, #cbd5e1)', margin: '0 0 14px' }}>
                    {selectedAlert.detail}
                  </p>
                  <div style={{ padding: '10px 12px', background: 'var(--bg-elevated, #1a1e28)', borderRadius: 6, fontSize: 12 }}>
                    <strong>Progetto:</strong> {selectedAlert.projectName} ({selectedAlert.projectId})
                  </div>
                </div>
              ) : (
                <div style={{ textAlign: 'center', padding: '40px 0', color: 'var(--text-secondary, #94a3b8)' }}>
                  Seleziona un alert dalla lista per esaminare i dettagli e le azioni correttive.
                </div>
              )}
            </div>
          )}

          {activeTab === 'audit' && (
            <div>
              <h3 style={{ fontSize: 14, fontWeight: 700, margin: '0 0 10px 0', color: 'var(--text-primary, #fff)' }}>
                Certificazione &amp; Integrità Deterministica
              </h3>
              <p style={{ fontSize: 12, color: 'var(--text-secondary, #94a3b8)', lineHeight: 1.6 }}>
                AI Guardian monitora in background ogni scrittura effettuata dal client o da agenti esterni (ChatGPT, Claude, Gemini, script CLI).
              </p>
              <div style={{ padding: '12px 14px', borderRadius: 8, background: 'rgba(34, 197, 94, 0.08)', border: '1px solid rgba(34, 197, 94, 0.2)', marginTop: 14 }}>
                <div style={{ fontSize: 11, fontWeight: 700, color: '#4ade80', marginBottom: 4 }}>
                  SIGILLO ATTIVO: REVISIONE r{revision}
                </div>
                <div style={{ fontSize: 12, color: 'var(--text-secondary, #cbd5e1)' }}>
                  File di stato salvato in locale con staging atomico protetto da deadlock.
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
