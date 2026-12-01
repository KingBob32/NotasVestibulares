'use client';

import { useMemo } from 'react';
import Icon from './Icons';
import { formatNumber } from '@/lib/format';
import { percentileRank, summarize } from '@/lib/stats';

function Stat({ label, value, config }) {
  return (
    <div className="stat">
      <span className="stat-label">{label}</span>
      <div className="stat-value">
        {value === null || value === undefined
          ? '—'
          : formatNumber(value, config.scale.decimals)}
        <span className="stat-unit">{config.scale.shortUnit}</span>
      </div>
    </div>
  );
}

export default function StatsSummary({ config, records, userFinal }) {
  const finals = useMemo(
    () => (records || []).map((record) => record.final).filter((value) => Number.isFinite(value)),
    [records],
  );
  const summary = useMemo(() => summarize(finals), [finals]);
  const percentile =
    userFinal !== null && summary ? percentileRank(finals, userFinal) : null;

  const markerPosition =
    userFinal !== null
      ? Math.min(100, Math.max(0, (userFinal / config.scale.max) * 100))
      : 0;

  return (
    <section className="card stats-summary" aria-labelledby="stats-title">
      <div className="card-header">
        <div>
          <h3 id="stats-title" className="card-title">
            Resumo da base
          </h3>
          <p className="card-subtitle">Notas finais dos registros filtrados.</p>
        </div>
        <span className="pill pill-soft">
          {summary ? `${summary.count} com nota final` : `${records.length} registros`}
        </span>
      </div>

      {summary ? (
        <>
          <div className="stat-grid">
            <Stat label="Média" value={summary.mean} config={config} />
            <Stat label="Mediana" value={summary.median} config={config} />
            <Stat label="Mínimo" value={summary.min} config={config} />
            <Stat label="Máximo" value={summary.max} config={config} />
            <Stat label="P25" value={summary.p25} config={config} />
            <Stat label="P75" value={summary.p75} config={config} />
          </div>

          <div className="position-card">
            <div className="position-head">
              <div>
                <span className="position-label">Sua posição</span>
                <strong>
                  {userFinal !== null && percentile !== null
                    ? `Percentil ${formatNumber(percentile, 0)}`
                    : 'Sem nota completa'}
                </strong>
              </div>
              {userFinal !== null && (
                <span className="position-value">
                  {formatNumber(userFinal, config.scale.decimals)}{' '}
                  {config.scale.shortUnit}
                </span>
              )}
            </div>

            {userFinal !== null && percentile !== null ? (
              <>
                <div className="position-track" aria-hidden="true">
                  {summary && (
                    <>
                      <span
                        className="position-tick"
                        style={{
                          left: `${Math.min(100, Math.max(0, (summary.p25 / config.scale.max) * 100))}%`,
                        }}
                      />
                      <span
                        className="position-tick"
                        style={{
                          left: `${Math.min(100, Math.max(0, (summary.median / config.scale.max) * 100))}%`,
                        }}
                      />
                      <span
                        className="position-tick"
                        style={{
                          left: `${Math.min(100, Math.max(0, (summary.p75 / config.scale.max) * 100))}%`,
                        }}
                      />
                    </>
                  )}
                  <span
                    className="position-marker"
                    style={{ left: `${markerPosition}%` }}
                  />
                </div>
                <div className="position-foot">
                  <span>0</span>
                  <span>P25 · mediana · P75</span>
                  <span>{formatNumber(config.scale.max, 0)}</span>
                </div>
                <p className="position-note">
                  {percentile >= 99.5
                    ? 'Você está no topo da base filtrada.'
                    : `Sua nota supera ${formatNumber(percentile, 0)}% dos registros filtrados.`}
                </p>
              </>
            ) : (
              <p className="position-note">
                Preencha todas as etapas na calculadora para comparar sua nota com
                a base.
              </p>
            )}
          </div>
        </>
      ) : (
        <div className="empty">
          <Icon name="database" size={24} />
          <p>Nenhum registro com nota final neste filtro.</p>
          <span>Você ainda não tem uma base para este vestibular.</span>
        </div>
      )}
    </section>
  );
}
