'use client';

import { formatNumber } from '@/lib/format';

export default function ComparisonStrip({ items, activeExam, onSelect }) {
  return (
    <section className="compare-section" aria-labelledby="compare-title">
      <div className="section-heading">
        <div>
          <h2 id="compare-title" className="section-title">
            Comparativo rápido
          </h2>
          <p className="section-subtitle">
            Suas notas finais normalizadas em uma escala de 0 a 100.
          </p>
        </div>
        <span className="mini-note">Preencha a calculadora de cada aba</span>
      </div>

      <div className="compare-grid">
        {items.map((item) => {
          const { config } = item;
          const isActive = activeExam === item.id;

          return (
            <button
              key={item.id}
              type="button"
              className={`compare-card${isActive ? ' is-active' : ''}`}
              style={{ '--exam-accent': config.accent }}
              onClick={() => onSelect(item.id)}
              aria-current={isActive ? 'true' : undefined}
              title={`Abrir ${config.name}`}
            >
              <div className="compare-top">
                <span className="compare-name">{config.name}</span>
                <span className="compare-inst">{config.institution}</span>
              </div>

              <div className="compare-value-row">
                <span className="compare-value">
                  {item.final === null
                    ? '—'
                    : formatNumber(item.final, config.scale.decimals)}
                </span>
                <span className="compare-unit">
                  {item.final === null ? 'sem nota' : config.scale.shortUnit}
                </span>
              </div>

              <div className="compare-bar" aria-hidden="true">
                <span
                  style={{
                    width: `${Math.min(100, Math.max(0, item.normalized ?? 0))}%`,
                  }}
                />
              </div>

              <div className="compare-foot">
                <span>
                  {item.normalized === null
                    ? 'Complete as etapas'
                    : `${formatNumber(item.normalized, 1)} / 100`}
                </span>
                {item.complete && <span className="compare-badge">completo</span>}
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
}
