'use client';

import { useMemo } from 'react';
import Icon from './Icons';
import { toNumber } from '@/lib/exams';
import { formatNumber } from '@/lib/format';
import { percentileRank } from '@/lib/stats';

function ScoreField({ field, value, onChange }) {
  const number = toNumber(value);
  const invalid = number !== null && (number < 0 || number > field.max);

  return (
    <label className="field">
      <span className="field-top">
        <span className="field-label" title={field.label}>
          {field.label}
        </span>
        {field.weightLabel && (
          <span className="field-weight">{field.weightLabel}</span>
        )}
      </span>

      <span className={`input-wrap${invalid ? ' is-invalid' : ''}`}>
        <input
          className="input"
          type="number"
          inputMode="decimal"
          min="0"
          max={field.max}
          step={field.step ?? 1}
          value={value ?? ''}
          placeholder="—"
          onChange={(event) => onChange(event.target.value)}
          aria-label={`${field.label} (máximo ${field.max})`}
        />
        {field.suffix && <span className="input-suffix">{field.suffix}</span>}
      </span>

      <span className={`field-hint${invalid ? ' field-error' : ''}`}>
        {invalid ? `Máximo: ${field.max}` : field.hint || `0 a ${field.max}`}
      </span>
    </label>
  );
}

function EnemBounds({ bounds, onBoundsChange }) {
  const areas = [
    { key: 'cn', label: 'Ciências da Natureza' },
    { key: 'ch', label: 'Ciências Humanas' },
    { key: 'lc', label: 'Linguagens e Códigos' },
    { key: 'mt', label: 'Matemática' },
  ];

  const update = (key, field, raw) => {
    onBoundsChange({
      ...bounds,
      [key]: { ...bounds?.[key], [field]: raw },
    });
  };

  return (
    <details className="bounds">
      <summary>
        Parâmetros do ENEM 2027 <span className="bounds-badge">avançado</span>
      </summary>
      <p className="bounds-note">
        O edital converte cada área para 0–100 usando a menor e a maior nota TRI
        observada no ENEM. Até o INEP divulgar os valores de 2027, o padrão é 0 e
        1.000.
      </p>
      <div className="bounds-grid">
        {areas.map((area) => (
          <div className="bounds-row" key={area.key}>
            <span title={area.label}>{area.label}</span>
            <label>
              Mín.
              <input
                type="number"
                inputMode="numeric"
                min="0"
                max="1000"
                value={bounds?.[area.key]?.min ?? ''}
                onChange={(event) => update(area.key, 'min', event.target.value)}
              />
            </label>
            <label>
              Máx.
              <input
                type="number"
                inputMode="numeric"
                min="0"
                max="1000"
                value={bounds?.[area.key]?.max ?? ''}
                onChange={(event) => update(area.key, 'max', event.target.value)}
              />
            </label>
          </div>
        ))}
      </div>
    </details>
  );
}

export default function Calculator({
  config,
  values,
  onChange,
  bounds,
  onBoundsChange,
  records,
  enablePercentile = true,
}) {
  const result = useMemo(
    () => config.compute(values || {}, { bounds }),
    [config, values, bounds],
  );

  const finalValues = useMemo(
    () => (records || []).map((record) => record.final).filter((value) => Number.isFinite(value)),
    [records],
  );

  const percentile =
    result.complete && result.total !== null
      ? percentileRank(finalValues, result.total)
      : null;

  const hasAny = Object.values(values || {}).some(
    (value) => value !== '' && value !== null && value !== undefined,
  );

  const setField = (key, raw) => {
    onChange({ ...(values || {}), [key]: raw });
  };

  return (
    <section className="card calculator" aria-labelledby="calc-title">
      <div className="card-header">
        <div>
          <h3 id="calc-title" className="card-title">
            Calculadora de nota
          </h3>
          <p className="card-subtitle">
            Digite suas notas para somar as etapas e comparar com a base filtrada.
          </p>
        </div>
        {hasAny && (
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() => onChange({})}
          >
            <Icon name="reset" size={14} /> Limpar
          </button>
        )}
      </div>

      <div className="calc-groups">
        {config.groups.map((group) => (
          <fieldset key={group.title} className="calc-group">
            <legend className="calc-legend">
              <span>{group.title}</span>
              {group.description && (
                <span className="calc-group-desc">{group.description}</span>
              )}
            </legend>
            <div className="field-grid">
              {group.fields.map((field) => (
                <ScoreField
                  key={field.key}
                  field={field}
                  value={values?.[field.key] ?? ''}
                  onChange={(raw) => setField(field.key, raw)}
                />
              ))}
            </div>
          </fieldset>
        ))}
      </div>

      {config.id === 'pases' && (
        <EnemBounds bounds={bounds} onBoundsChange={onBoundsChange} />
      )}

      <div className="result">
        <div className="result-head">
          <div>
            <div className="result-label">
              {result.complete ? 'Nota final' : 'Resultado parcial'}
            </div>
            <div className="result-value-row">
              <span className="result-value">
                {result.total !== null
                  ? formatNumber(result.total, config.scale.decimals)
                  : '—'}
              </span>
              <span className="result-scale">
                / {formatNumber(config.scale.max, 0)} {config.scale.unit}
              </span>
            </div>
          </div>
          <div className="result-normalized">
            <span>
              {result.normalized !== null
                ? formatNumber(result.normalized, 1)
                : '—'}
            </span>
            <small>/ 100</small>
          </div>
        </div>

        <div className="result-bar" aria-hidden="true">
          <span
            style={{
              width: `${Math.min(100, Math.max(0, result.normalized ?? 0))}%`,
            }}
          />
        </div>

        {!result.complete && (
          <p className="result-hint">
            Preencha todas as etapas para fechar a nota final. O resultado parcial
            considera apenas os campos preenchidos.
          </p>
        )}

        {enablePercentile && result.complete && percentile !== null && (
          <div className="percentile">
            <div className="percentile-text">
              <strong>Percentil {formatNumber(percentile, 0)}</strong>
              <span>
                {percentile >= 99.5
                  ? 'Maior nota da base filtrada.'
                  : `Acima de ${formatNumber(percentile, 0)}% dos registros.`}
              </span>
            </div>
            <div className="percentile-track" aria-hidden="true">
              <span style={{ width: `${percentile}%` }} />
            </div>
            <div className="percentile-foot">
              <span>0</span>
              <span>{finalValues.length} registros</span>
              <span>100</span>
            </div>
          </div>
        )}

        {enablePercentile && result.complete && percentile === null && (
          <p className="result-hint">
            A base filtrada ainda não tem registros com nota final para calcular o
            percentil.
          </p>
        )}
      </div>

      {result.eliminated && (
        <div className="banner banner-danger" style={{ marginBottom: 0 }}>
          <Icon name="alert" size={16} />
          <div>
            <strong>RFP abaixo de 30.</strong> Pelo edital, o participante seria
            eliminado do triênio.
          </div>
        </div>
      )}

      <div className="breakdown">
        <div className="breakdown-head">
          <span>Composição</span>
          <span>{config.scale.shortUnit}</span>
        </div>
        {result.breakdown.map((item) => (
          <div className="breakdown-row" key={item.key}>
            <div className="breakdown-label">
              <span>{item.label}</span>
              <span className="breakdown-weight">{item.weightLabel}</span>
            </div>
            <div className="breakdown-bar">
              <span
                style={{
                  width: `${
                    item.maxPoints
                      ? ((item.points ?? 0) / item.maxPoints) * 100
                      : 0
                  }%`,
                }}
              />
            </div>
            <div className="breakdown-value">
              {item.points !== null && item.points !== undefined
                ? formatNumber(item.points, item.maxPoints < 50 ? 2 : 1)
                : '—'}{' '}
              <small>/ {formatNumber(item.maxPoints, 0)}</small>
            </div>
          </div>
        ))}
      </div>

      {config.id === 'pases' && (
        <details className="formula">
          <summary>Detalhes da conversão do ENEM</summary>
          <div className="table-wrap" style={{ marginTop: 8 }}>
            <table className="data-table">
              <thead>
                <tr>
                  <th>Área</th>
                  <th className="num">Nota</th>
                  <th className="num">Convertida</th>
                </tr>
              </thead>
              <tbody>
                {result.enemBreakdown.map((item) => (
                  <tr key={item.key}>
                    <td>{item.label}</td>
                    <td className="num">
                      {item.score !== null ? formatNumber(item.score, 0) : '—'}
                    </td>
                    <td className="num">
                      {item.converted !== null
                        ? formatNumber(item.converted, 1)
                        : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="formula-note">
            Áreas objetivas: (nota − mín) ÷ (máx − mín) × 100. Redação: nota ÷
            10. Os mín/máx ficam em “Parâmetros do ENEM 2027”.
          </p>
        </details>
      )}

      {result.warnings?.length > 0 && (
        <div className="warnings">
          {result.warnings.map((warning, index) => (
            <p key={index} className="warning">
              <Icon name="alert" size={14} /> {warning}
            </p>
          ))}
        </div>
      )}

      <details className="formula">
        <summary>Como o cálculo funciona</summary>
        <ul>
          {config.formulaNotes.map((line, index) => (
            <li key={index}>{line}</li>
          ))}
        </ul>
        {config.id === 'pases' && (
          <p className="formula-note">
            A conversão do ENEM usa a menor e a maior nota TRI de cada área,
            conforme o edital. Ajuste os parâmetros quando o INEP divulgar os
            valores de 2027.
          </p>
        )}
      </details>
    </section>
  );
}
