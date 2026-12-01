'use client';

import { useState } from 'react';
import { formatNumber } from '@/lib/format';

function rankLabel(row) {
  if (!row || !row.count) return '—';
  return row.firstRank === row.lastRank
    ? `${row.firstRank}º`
    : `${row.firstRank}º–${row.lastRank}º`;
}

function numeric(value) {
  if (value === null || value === undefined || value === '') return null;
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
}

export default function ScoreHistogram({
  rows,
  summary,
  userScore,
  max = 25,
  step = 0.5,
  scoreLabel = 'RFP1',
  scoreDecimals = 1,
  bucketLabel = (row) => formatNumber(row.score, scoreDecimals),
  userLabel = 'sua nota',
  extraLabel = 'na prova',
  extraDecimals = 0,
  getExtra = (row) => row.raw,
  secondaryExtraLabel,
  secondaryExtraDecimals = 2,
  getSecondaryExtra,
  xTickStep = 2.5,
  scoreAxisLabel = 'RFP1 (0 a 25)',
  subject = 'RFP1',
  hint = 'Passe o mouse, toque em uma barra ou use o controle abaixo para ver quantos candidatos tiraram cada nota.',
}) {
  const [selectedBucket, setSelectedBucket] = useState(null);

  const width = 760;
  const height = 330;
  const margin = { top: 34, right: 16, bottom: 56, left: 48 };
  const plotWidth = width - margin.left - margin.right;
  const plotHeight = height - margin.top - margin.bottom;
  const maxCount = Math.max(...rows.map((row) => row.count), 1);
  // A última linha representa o limite superior (max), não uma faixa própria:
  // as faixas ocupam os intervalos entre 0 e max, alinhadas ao eixo X.
  const barWidth = plotWidth / Math.max(1, rows.length - 1);

  const userBucket =
    userScore === null || userScore === undefined
      ? null
      : Math.floor(userScore / step + 1e-9);
  const modeRow = rows.reduce(
    (best, row) => (row.count > best.count ? row : best),
    rows[0],
  );
  const activeBucket = selectedBucket ?? userBucket ?? modeRow.bucket;
  const activeRow = rows.find((row) => row.bucket === activeBucket) || modeRow;

  const scaleX = (bucket) => margin.left + bucket * barWidth;
  const scaleY = (count) => margin.top + plotHeight - (count / maxCount) * plotHeight;

  const yTicks = [
    ...new Set(
      [0, 0.25, 0.5, 0.75, 1].map((fraction) => Math.round(maxCount * fraction)),
    ),
  ];
  const xTicks = Array.from(
    { length: Math.round(max / xTickStep) + 1 },
    (_, index) => index * xTickStep,
  );

  const labelX = (x) => (x > width - margin.right - 70 ? x - 4 : x + 4);
  const labelAnchor = (x) => (x > width - margin.right - 70 ? 'end' : 'start');

  const chooseBucket = (bucket) => setSelectedBucket(bucket);

  const extra = numeric(getExtra?.(activeRow));
  const secondaryExtra = numeric(getSecondaryExtra?.(activeRow));
  const scoreText = bucketLabel(activeRow);

  return (
    <div className="phase-chart-wrap">
      <svg
        className="chart-svg"
        viewBox={`0 0 ${width} ${height}`}
        role="img"
        aria-label={`Distribuição das notas ${subject}. Média ${formatNumber(summary.mean, 1)}, mediana ${formatNumber(summary.median, 1)}. Use o controle abaixo do gráfico para ver quantos candidatos tiraram cada nota.`}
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

        {rows.map((row) => {
          const x = scaleX(row.bucket);
          const barHeight = (row.count / maxCount) * plotHeight;
          const isUser = userBucket === row.bucket;
          const isActive = activeRow.bucket === row.bucket;

          return (
            <rect
              key={`bar-${row.bucket}`}
              x={x + 1}
              y={margin.top + plotHeight - barHeight}
              width={Math.max(1, barWidth - 2)}
              height={barHeight}
              rx="2"
              fill={isUser ? 'var(--text)' : 'var(--exam-accent)'}
              opacity={isActive ? 1 : isUser ? 0.95 : 0.68}
              stroke={isActive ? 'var(--text)' : 'none'}
              strokeWidth={isActive ? 1 : 0}
            />
          );
        })}

        {activeRow.count > 0 && (
          <text
            x={scaleX(activeRow.bucket) + barWidth / 2}
            y={scaleY(activeRow.count) - 6}
            textAnchor="middle"
            fontSize="9.5"
            fontWeight="700"
            fill="var(--text)"
          >
            {formatNumber(activeRow.count, 0)}
          </text>
        )}

        <line
          x1={margin.left}
          x2={width - margin.right}
          y1={margin.top + plotHeight}
          y2={margin.top + plotHeight}
          stroke="var(--border-strong)"
        />

        <line
          x1={margin.left + (summary.mean / max) * plotWidth}
          x2={margin.left + (summary.mean / max) * plotWidth}
          y1={margin.top}
          y2={margin.top + plotHeight}
          stroke="var(--text-muted)"
          strokeWidth="1.4"
          strokeDasharray="4 4"
        />
        <text
          x={labelX(margin.left + (summary.mean / max) * plotWidth)}
          y={margin.top + 9}
          textAnchor={labelAnchor(margin.left + (summary.mean / max) * plotWidth)}
          fontSize="9"
          fill="var(--text-muted)"
        >
          média
        </text>

        <line
          x1={margin.left + (summary.median / max) * plotWidth}
          x2={margin.left + (summary.median / max) * plotWidth}
          y1={margin.top}
          y2={margin.top + plotHeight}
          stroke="var(--warning)"
          strokeWidth="1.4"
          strokeDasharray="4 4"
        />
        <text
          x={labelX(margin.left + (summary.median / max) * plotWidth)}
          y={margin.top + 21}
          textAnchor={labelAnchor(margin.left + (summary.median / max) * plotWidth)}
          fontSize="9"
          fill="var(--warning)"
        >
          mediana
        </text>

        {userScore !== null && userScore !== undefined && (
          <>
            <line
              x1={margin.left + (userScore / max) * plotWidth}
              x2={margin.left + (userScore / max) * plotWidth}
              y1={margin.top}
              y2={margin.top + plotHeight}
              stroke="var(--text)"
              strokeWidth="2"
            />
            <text
              x={labelX(margin.left + (userScore / max) * plotWidth)}
              y={margin.top + 33}
              textAnchor={labelAnchor(margin.left + (userScore / max) * plotWidth)}
              fontSize="9"
              fontWeight="700"
              fill="var(--text)"
            >
              {userLabel}
            </text>
          </>
        )}

        {rows.map((row) => (
          <rect
            key={`hit-${row.bucket}`}
            x={scaleX(row.bucket)}
            y={margin.top}
            width={barWidth}
            height={plotHeight}
            fill="transparent"
            style={{ cursor: 'pointer' }}
            onPointerEnter={() => chooseBucket(row.bucket)}
            onPointerDown={() => chooseBucket(row.bucket)}
            onClick={() => chooseBucket(row.bucket)}
          >
            <title>
              {`${row.rangeLabel ?? formatNumber(row.score, scoreDecimals)}: ${row.count} candidato(s), ${formatNumber(row.percent, 2)}%`}
            </title>
          </rect>
        ))}

        {xTicks.map((tick) => {
          const x = margin.left + (tick / max) * plotWidth;
          return (
            <g key={`x-${tick}`}>
              <line
                x1={x}
                x2={x}
                y1={margin.top + plotHeight}
                y2={margin.top + plotHeight + 4}
                stroke="var(--border-strong)"
              />
              <text
                x={x}
                y={height - 28}
                textAnchor={
                  tick === 0 ? 'start' : tick === max ? 'end' : 'middle'
                }
                fontSize={Number.isInteger(tick) ? 9 : 8}
                fill="var(--text-faint)"
                opacity={Number.isInteger(tick) ? 1 : 0.65}
              >
                {formatNumber(tick, Number.isInteger(tick) ? 0 : 1)}
              </text>
            </g>
          );
        })}

        <text
          x={width - margin.right}
          y={height - 8}
          textAnchor="end"
          fontSize="8.5"
          fill="var(--text-faint)"
        >
          {scoreAxisLabel}
        </text>
      </svg>

      <div className="chart-legend">
        <span className="legend-item">
          <span className="legend-swatch bar" /> Candidatos
        </span>
        {userScore !== null && userScore !== undefined && (
          <span className="legend-item">
            <span className="legend-swatch user" /> {userLabel}
          </span>
        )}
        <span className="legend-item">
          <span className="legend-swatch" /> Média
        </span>
        <span className="legend-item">
          <span className="legend-swatch median" /> Mediana
        </span>
      </div>

      <p className="chart-hint">{hint}</p>

      <div className="chart-readout" aria-live="polite">
        <div className="chart-readout-head">
          <span className="chart-readout-label">Nota selecionada</span>
          <strong
            style={String(scoreText).length > 6 ? { fontSize: 19 } : undefined}
          >
            {scoreText}
            <small>{scoreLabel}</small>
          </strong>
        </div>

        <div className="chart-readout-body">
          <div className="chart-readout-count">
            <strong>{formatNumber(activeRow.count, 0)}</strong>
            <span>{activeRow.count === 1 ? 'candidato' : 'candidatos'}</span>
          </div>
          <div className="chart-readout-meta">
            <span>
              <strong>{formatNumber(activeRow.percent, 2)}%</strong> do total
            </span>
            {extra !== null && (
              <span>
                <strong>{formatNumber(extra, extraDecimals)}</strong> {extraLabel}
              </span>
            )}
            {secondaryExtra !== null && secondaryExtraLabel && (
              <span>
                <strong>
                  {formatNumber(secondaryExtra, secondaryExtraDecimals)}
                </strong>{' '}
                {secondaryExtraLabel}
              </span>
            )}
            <span>
              <strong>{rankLabel(activeRow)}</strong> posição
            </span>
            <span>
              <strong>{formatNumber(activeRow.ahead, 0)}</strong> acima
            </span>
          </div>
        </div>
      </div>

      <label className="chart-slider">
        <span>Selecionar nota</span>
        <input
          type="range"
          min="0"
          max={max}
          step={step}
          value={activeRow.score}
          onChange={(event) =>
            chooseBucket(Math.floor(Number(event.target.value) / step + 1e-9))
          }
          aria-label={`Selecionar uma nota ${subject} para ver os detalhes`}
        />
        <output>{formatNumber(activeRow.score, scoreDecimals)}</output>
      </label>
    </div>
  );
}
