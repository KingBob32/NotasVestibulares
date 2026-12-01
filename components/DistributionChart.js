'use client';

import { useMemo, useState } from 'react';
import Icon from './Icons';
import { formatAxis, formatNumber } from '@/lib/format';
import { histogram, summarize } from '@/lib/stats';

function ChartStat({ label, value, metric }) {
  return (
    <div className="chart-stat">
      <span>{label}</span>
      <strong>
        {value === null || value === undefined
          ? '—'
          : formatNumber(value, metric.decimals ?? 1)}
      </strong>
    </div>
  );
}

export default function DistributionChart({ config, records }) {
  const [metricKey, setMetricKey] = useState('final');
  const metric =
    config.metrics.find((item) => item.key === metricKey) || config.metrics[0];

  const values = useMemo(
    () =>
      (records || [])
        .map((record) => metric.get(record))
        .filter((value) => Number.isFinite(value)),
    [records, metric],
  );

  const summary = useMemo(() => summarize(values), [values]);
  const bins = useMemo(
    () => histogram(values, 0, metric.max, config.histogramBins || 10),
    [values, metric.max, config.histogramBins],
  );

  const width = 760;
  const height = 280;
  const margin = { top: 22, right: 18, bottom: 40, left: 46 };
  const plotWidth = width - margin.left - margin.right;
  const plotHeight = height - margin.top - margin.bottom;
  const maxCount = Math.max(...bins.map((bin) => bin.count), 1);
  const barWidth = bins.length ? plotWidth / bins.length : plotWidth;

  const scaleX = (value) => margin.left + (value / metric.max) * plotWidth;
  const scaleY = (count) => margin.top + plotHeight - (count / maxCount) * plotHeight;

  const yTicks = [
    ...new Set([0, 0.25, 0.5, 0.75, 1].map((fraction) => Math.round(maxCount * fraction))),
  ];
  const xTicks = [0, 0.25, 0.5, 0.75, 1];

  const labelX = (x) => (x > width - margin.right - 64 ? x - 4 : x + 4);
  const labelAnchor = (x) => (x > width - margin.right - 64 ? 'end' : 'start');

  return (
    <section className="card distribution" aria-labelledby="distribution-title">
      <div className="card-header">
        <div>
          <h3 id="distribution-title" className="card-title">
            Distribuição das notas
          </h3>
          <p className="card-subtitle">
            Histograma da base filtrada, com média e mediana.
          </p>
        </div>
        <span className="pill pill-soft">{values.length} notas</span>
      </div>

      <div className="metric-chips" role="group" aria-label="Métrica do gráfico">
        {config.metrics.map((item) => (
          <button
            key={item.key}
            type="button"
            className={`metric-chip${item.key === metric.key ? ' is-active' : ''}`}
            onClick={() => setMetricKey(item.key)}
          >
            {item.short}
          </button>
        ))}
      </div>

      {summary ? (
        <>
          <div className="chart-wrap">
            <svg
              className="chart-svg"
              viewBox={`0 0 ${width} ${height}`}
              role="img"
              aria-label={`Histograma de ${metric.label}. Média ${formatNumber(summary.mean, metric.decimals ?? 1)}, mediana ${formatNumber(summary.median, metric.decimals ?? 1)}.`}
            >
              {yTicks.map((tick) => (
                <g key={`y-${tick}`}>
                  <line
                    x1={margin.left}
                    x2={width - margin.right}
                    y1={scaleY(tick)}
                    y2={scaleY(tick)}
                    stroke="var(--border)"
                    strokeDasharray="2 4"
                  />
                  <text
                    x={margin.left - 8}
                    y={scaleY(tick) + 3}
                    textAnchor="end"
                    fontSize="9"
                    fill="var(--text-faint)"
                  >
                    {tick}
                  </text>
                </g>
              ))}

              {bins.map((bin, index) => {
                const x = margin.left + index * barWidth;
                const barHeight = (bin.count / maxCount) * plotHeight;
                return (
                  <rect
                    key={`bar-${index}`}
                    x={x + 1}
                    y={margin.top + plotHeight - barHeight}
                    width={Math.max(1, barWidth - 2)}
                    height={barHeight}
                    rx="3"
                    fill="var(--exam-accent)"
                    opacity="0.82"
                  >
                    <title>
                      {`${formatAxis(bin.from, metric.max)} – ${formatAxis(bin.to, metric.max)}: ${bin.count} registro(s)`}
                    </title>
                  </rect>
                );
              })}

              <line
                x1={margin.left}
                x2={width - margin.right}
                y1={margin.top + plotHeight}
                y2={margin.top + plotHeight}
                stroke="var(--border-strong)"
              />

              {summary && (
                <>
                  <line
                    x1={scaleX(summary.mean)}
                    x2={scaleX(summary.mean)}
                    y1={margin.top}
                    y2={margin.top + plotHeight}
                    stroke="var(--text-muted)"
                    strokeWidth="1.4"
                    strokeDasharray="4 4"
                  />
                  <text
                    x={labelX(scaleX(summary.mean))}
                    y={margin.top + 9}
                    textAnchor={labelAnchor(scaleX(summary.mean))}
                    fontSize="9"
                    fill="var(--text-muted)"
                  >
                    média
                  </text>

                  <line
                    x1={scaleX(summary.median)}
                    x2={scaleX(summary.median)}
                    y1={margin.top}
                    y2={margin.top + plotHeight}
                    stroke="var(--warning)"
                    strokeWidth="1.4"
                    strokeDasharray="4 4"
                  />
                  <text
                    x={labelX(scaleX(summary.median))}
                    y={margin.top + 21}
                    textAnchor={labelAnchor(scaleX(summary.median))}
                    fontSize="9"
                    fill="var(--warning)"
                  >
                    mediana
                  </text>
                </>
              )}

              {xTicks.map((fraction) => {
                const x = scaleX(metric.max * fraction);
                return (
                  <text
                    key={`x-${fraction}`}
                    x={x}
                    y={height - 16}
                    textAnchor={
                      fraction === 0 ? 'start' : fraction === 1 ? 'end' : 'middle'
                    }
                    fontSize="9"
                    fill="var(--text-faint)"
                  >
                    {formatAxis(metric.max * fraction, metric.max)}
                  </text>
                );
              })}
            </svg>
          </div>

          <div className="chart-legend">
            <span className="legend-item">
              <span className="legend-swatch bar" /> Registros
            </span>
            <span className="legend-item">
              <span className="legend-swatch" /> Média
            </span>
            <span className="legend-item">
              <span className="legend-swatch median" /> Mediana
            </span>
          </div>

          <div className="chart-stats">
            <ChartStat label="Média" value={summary.mean} metric={metric} />
            <ChartStat label="Mediana" value={summary.median} metric={metric} />
            <ChartStat label="P25" value={summary.p25} metric={metric} />
            <ChartStat label="P75" value={summary.p75} metric={metric} />
            <ChartStat label="Mín." value={summary.min} metric={metric} />
            <ChartStat label="Máx." value={summary.max} metric={metric} />
          </div>
        </>
      ) : (
        <div className="chart-empty">
          <Icon name="chart" size={24} />
          <p>Sem notas para esta métrica no filtro atual.</p>
          <span>Você ainda não tem uma base para este vestibular.</span>
        </div>
      )}
    </section>
  );
}
