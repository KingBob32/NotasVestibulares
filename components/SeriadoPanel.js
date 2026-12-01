'use client';

import { useState } from 'react';
import Calculator from './Calculator';
import SeriadoAnalysis from './SeriadoAnalysis';
import { formatNumber } from '@/lib/format';

const VIEWS = [
  { id: 'resultado', label: 'Resultado' },
  { id: 'calculadora', label: 'Calculadora' },
];

export default function SeriadoPanel({
  config,
  data,
  userValues,
  onUserValuesChange,
  bounds,
  onBoundsChange,
}) {
  const [view, setView] = useState('resultado');
  const records = data?.records || [];
  const meta = data?.meta || {};
  const total = records.length;

  const handleKeyDown = (event, current) => {
    if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
    event.preventDefault();

    const currentIndex = VIEWS.findIndex((item) => item.id === current);
    let nextIndex = currentIndex;
    if (event.key === 'ArrowLeft') {
      nextIndex = (currentIndex - 1 + VIEWS.length) % VIEWS.length;
    } else if (event.key === 'ArrowRight') {
      nextIndex = (currentIndex + 1) % VIEWS.length;
    } else if (event.key === 'Home') {
      nextIndex = 0;
    } else if (event.key === 'End') {
      nextIndex = VIEWS.length - 1;
    }

    const next = VIEWS[nextIndex].id;
    setView(next);
    requestAnimationFrame(() => {
      document.getElementById(`seriado-tab-${next}`)?.focus();
    });
  };

  return (
    <div
      id="panel-seriado"
      role="tabpanel"
      aria-labelledby="tab-seriado"
      className="exam-panel"
      style={{ '--exam-accent': config.accent }}
    >
      <div className="exam-intro">
        <div>
          <div className="eyebrow">
            {config.institution} • {config.years}
          </div>
          <h2 className="exam-title">{config.name}</h2>
          <p className="exam-description">{config.description}</p>
        </div>
        <div className="exam-meta">
          <span className="pill">
            {config.scale.max} {config.scale.unit}
          </span>
          <span className="pill">
            {formatNumber(total, 0)} candidatos
          </span>
        </div>
      </div>

      <div className="subtabs" role="tablist" aria-label="Visões do Seriado UFMG">
        {VIEWS.map((item) => {
          const isActive = view === item.id;
          return (
            <button
              key={item.id}
              id={`seriado-tab-${item.id}`}
              type="button"
              role="tab"
              aria-selected={isActive}
              aria-controls={`seriado-view-${item.id}`}
              tabIndex={isActive ? 0 : -1}
              className={`subtab${isActive ? ' is-active' : ''}`}
              onClick={() => setView(item.id)}
              onKeyDown={(event) => handleKeyDown(event, item.id)}
            >
              {item.label}
            </button>
          );
        })}
      </div>

      {view === 'resultado' ? (
        <div
          id="seriado-view-resultado"
          role="tabpanel"
          aria-labelledby="seriado-tab-resultado"
        >
          <SeriadoAnalysis
            records={records}
            meta={meta}
            values={userValues}
            onChange={onUserValuesChange}
          />
        </div>
      ) : (
        <div
          id="seriado-view-calculadora"
          role="tabpanel"
          aria-labelledby="seriado-tab-calculadora"
          className="main-grid"
        >
          <Calculator
            config={config}
            values={userValues}
            onChange={onUserValuesChange}
            bounds={bounds}
            onBoundsChange={onBoundsChange}
            records={[]}
            enablePercentile={false}
          />

          <aside className="card pases-calc-aside">
            <div className="card-header">
              <div>
                <h3 className="card-title">Nota final do Seriado</h3>
                <p className="card-subtitle">
                  A calculadora combina as quatro parcelas do ciclo.
                </p>
              </div>
            </div>

            <ul className="pases-calc-list">
              <li>
                <span>1ª etapa</span>
                <strong>E1 · 20%</strong>
              </li>
              <li>
                <span>2ª etapa</span>
                <strong>E2 · 25%</strong>
              </li>
              <li>
                <span>3ª etapa — 1º dia</span>
                <strong>D1 · 25%</strong>
              </li>
              <li>
                <span>3ª etapa — 2º dia</span>
                <strong>D2 · 30%</strong>
              </li>
            </ul>

            <p className="pases-calc-note">
              Cada parcela vale de 0 a 100. A nota final também fica entre 0 e
              100. A análise da aba Resultado usa o total do PDF e não altera
              este cálculo.
            </p>

            <button
              type="button"
              className="btn btn-sm"
              onClick={() => setView('resultado')}
            >
              Ver resultado do PDF
            </button>
          </aside>
        </div>
      )}
    </div>
  );
}
