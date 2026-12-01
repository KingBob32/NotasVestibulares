'use client';

import { useState } from 'react';
import Calculator from './Calculator';
import PismAnalysis from './PismAnalysis';
import { formatNumber } from '@/lib/format';
import { PISM_MAX } from '@/lib/pism';

const VIEWS = [
  { id: 'resultado', label: 'Resultado do Módulo I' },
  { id: 'calculadora', label: 'Calculadora' },
];

export default function PismPanel({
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
      document.getElementById(`pism-tab-${next}`)?.focus();
    });
  };

  return (
    <div
      id="panel-pism"
      role="tabpanel"
      aria-labelledby="tab-pism"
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
          <span className="pill">0–{PISM_MAX} no módulo I</span>
          <span className="pill">{config.scale.max} pontos finais</span>
          <span className="pill">{formatNumber(total, 0)} candidatos</span>
        </div>
      </div>

      <div className="subtabs" role="tablist" aria-label="Visões do PISM/UFJF">
        {VIEWS.map((item) => {
          const isActive = view === item.id;
          return (
            <button
              key={item.id}
              id={`pism-tab-${item.id}`}
              type="button"
              role="tab"
              aria-selected={isActive}
              aria-controls={`pism-view-${item.id}`}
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
          id="pism-view-resultado"
          role="tabpanel"
          aria-labelledby="pism-tab-resultado"
        >
          <PismAnalysis
            records={records}
            meta={meta}
            values={userValues}
            onChange={onUserValuesChange}
          />
        </div>
      ) : (
        <div
          id="pism-view-calculadora"
          role="tabpanel"
          aria-labelledby="pism-tab-calculadora"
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
                <h3 className="card-title">Nota final do PISM</h3>
                <p className="card-subtitle">
                  A calculadora combina os três módulos do triênio.
                </p>
              </div>
            </div>

            <ul className="pases-calc-list">
              <li>
                <span>Módulo 1</span>
                <strong>0–120 · ×2</strong>
              </li>
              <li>
                <span>Módulo 2</span>
                <strong>0–120 · ×3</strong>
              </li>
              <li>
                <span>Módulo 3</span>
                <strong>0–140 · ×5</strong>
              </li>
            </ul>

            <p className="pases-calc-note">
              A nota final vai de 0 a 1.300 pontos. A análise da aba Resultado usa
              o total publicado do Módulo I (0 a 240) e preenche automaticamente o
              Módulo 1 com metade desse total.
            </p>

            <button
              type="button"
              className="btn btn-sm"
              onClick={() => setView('resultado')}
            >
              Ver resultado do Módulo I
            </button>
          </aside>
        </div>
      )}
    </div>
  );
}
