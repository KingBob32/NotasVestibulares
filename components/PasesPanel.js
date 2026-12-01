'use client';

import { useState } from 'react';
import Calculator from './Calculator';
import PasesPhaseOne from './PasesPhaseOne';
import { toNumber } from '@/lib/exams';
import { formatNumber } from '@/lib/format';

const VIEWS = [
  { id: 'fase1', label: 'Fase 1 — resultado' },
  { id: 'calculadora', label: 'Calculadora RFP' },
];

export default function PasesPanel({
  config,
  phaseOne,
  userValues,
  onUserValuesChange,
  bounds,
  onBoundsChange,
}) {
  const [view, setView] = useState('fase1');
  const records = phaseOne?.records || [];
  const meta = phaseOne?.meta || {};
  const total = records.length;
  const p1 = toNumber(userValues?.p1);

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
      document.getElementById(`pases-tab-${next}`)?.focus();
    });
  };

  return (
    <div
      id="panel-pases"
      role="tabpanel"
      aria-labelledby="tab-pases"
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
            {formatNumber(total, 0)} candidatos na fase 1
          </span>
        </div>
      </div>

      <div className="subtabs" role="tablist" aria-label="Visões do PASES">
        {VIEWS.map((item) => {
          const isActive = view === item.id;
          return (
            <button
              key={item.id}
              id={`pases-tab-${item.id}`}
              type="button"
              role="tab"
              aria-selected={isActive}
              aria-controls={`pases-view-${item.id}`}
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

      {view === 'fase1' ? (
        <div
          id="pases-view-fase1"
          role="tabpanel"
          aria-labelledby="pases-tab-fase1"
        >
          <PasesPhaseOne
            records={records}
            meta={meta}
            values={userValues}
            onChange={onUserValuesChange}
          />
        </div>
      ) : (
        <div
          id="pases-view-calculadora"
          role="tabpanel"
          aria-labelledby="pases-tab-calculadora"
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
                <h3 className="card-title">RFP completo</h3>
                <p className="card-subtitle">
                  A nota da 1ª etapa é compartilhada com a aba Fase 1.
                </p>
              </div>
            </div>

            <ul className="pases-calc-list">
              <li>
                <span>1ª etapa</span>
                <strong>RFP1 · 0–25</strong>
              </li>
              <li>
                <span>2ª etapa</span>
                <strong>RFP2 · 0–35</strong>
              </li>
              <li>
                <span>3ª etapa (ENEM)</span>
                <strong>RFP3 · 0–40</strong>
              </li>
            </ul>

            {p1 !== null && (
              <div className="pases-calc-p1">
                <span>Sua 1ª etapa (RFP1)</span>
                <strong>
                  {formatNumber(p1, 1)} / 25
                  <small>
                    Nota da prova: {formatNumber(p1 * 2, 0)} / 50
                  </small>
                </strong>
              </div>
            )}

            <p className="pases-calc-note">
              Some RFP1 + RFP2 + RFP3 para chegar ao RFP final, de 0 a 100.
              RFP abaixo de 30 elimina o participante.
            </p>

            <button
              type="button"
              className="btn btn-sm"
              onClick={() => setView('fase1')}
            >
              Ver posição na fase 1
            </button>
          </aside>
        </div>
      )}
    </div>
  );
}
