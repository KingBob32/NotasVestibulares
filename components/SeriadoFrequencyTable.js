'use client';

import { useState } from 'react';
import Icon from './Icons';
import { formatNumber } from '@/lib/format';

function rankLabel(row) {
  if (!row.count) return '—';
  return row.firstRank === row.lastRank
    ? `${row.firstRank}º`
    : `${row.firstRank}º–${row.lastRank}º`;
}

function csvNumber(value, decimals = 2) {
  if (value === null || value === undefined) return '';
  return Number(value).toFixed(decimals).replace('.', ',');
}

function downloadCsv(rows) {
  const header = [
    'faixa_inicio',
    'faixa_fim',
    'objetiva_media',
    'discursiva_media',
    'candidatos',
    'percentual',
    'percentual_acumulado',
    'posicao_inicial',
    'posicao_final',
  ];
  const lines = rows.map((row) =>
    [
      csvNumber(row.bucket, 0),
      csvNumber(Math.min(100, row.bucket + 1), 0),
      csvNumber(row.objectiveAvg, 2),
      csvNumber(row.discursiveAvg, 2),
      row.count,
      csvNumber(row.percent),
      csvNumber(row.cumulativePercent),
      row.count ? row.firstRank : '',
      row.count ? row.lastRank : '',
    ].join(';'),
  );
  const csv = `\ufeff${header.join(';')}\n${lines.join('\n')}\n`;
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = 'seriado-distribuicao.csv';
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}

export default function SeriadoFrequencyTable({ rows, userScore }) {
  const [showEmpty, setShowEmpty] = useState(false);
  const userBucket =
    userScore === null || userScore === undefined
      ? null
      : Math.floor(userScore + 1e-9);

  const visibleRows = rows.filter(
    (row) => showEmpty || row.count > 0 || row.bucket === userBucket,
  );

  return (
    <section className="card phase-table-card" aria-labelledby="seriado-table-title">
      <div className="card-header">
        <div>
          <h3 id="seriado-table-title" className="card-title">
            Quantos tiraram cada faixa
          </h3>
          <p className="card-subtitle">
            Frequência por faixa de 1 ponto na nota total, com as médias de
            objetiva e discursiva, percentual acumulado e posição.
          </p>
        </div>
        <div className="data-actions">
          <button
            type="button"
            className="btn btn-sm"
            onClick={() => downloadCsv(rows)}
          >
            <Icon name="download" size={13} /> Baixar CSV
          </button>
        </div>
      </div>

      <label className="check-row">
        <input
          type="checkbox"
          checked={showEmpty}
          onChange={(event) => setShowEmpty(event.target.checked)}
        />
        Mostrar também as faixas sem candidatos
      </label>

      <div className="table-wrap phase-table-wrap">
        <table className="data-table phase-table">
          <thead>
            <tr>
              <th>Faixa</th>
              <th className="num">Objetiva</th>
              <th className="num">Discursiva</th>
              <th className="num">Candidatos</th>
              <th className="num">% do total</th>
              <th className="num">% acumulado</th>
              <th className="num">Posição</th>
            </tr>
          </thead>
          <tbody>
            {visibleRows.map((row) => {
              const isUser = row.bucket === userBucket;
              return (
                <tr
                  key={row.bucket}
                  className={[
                    isUser ? 'is-user' : '',
                    row.count === 0 ? 'is-empty' : '',
                  ]
                    .filter(Boolean)
                    .join(' ')}
                >
                  <td className="strong">
                    {row.rangeLabel}
                    {isUser && <span className="phase-user-tag">sua nota</span>}
                  </td>
                  <td className="num">
                    {row.objectiveAvg === null
                      ? '—'
                      : formatNumber(row.objectiveAvg, 2)}
                  </td>
                  <td className="num">
                    {row.discursiveAvg === null
                      ? '—'
                      : formatNumber(row.discursiveAvg, 2)}
                  </td>
                  <td className="num strong">{formatNumber(row.count, 0)}</td>
                  <td className="num">{formatNumber(row.percent, 2)}%</td>
                  <td className="num">{formatNumber(row.cumulativePercent, 2)}%</td>
                  <td className="num">{rankLabel(row)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <p className="table-note">
        A posição considera a ordem decrescente da nota total. Em caso de
        empate dentro da faixa, mostra a primeira e a última colocação do grupo.
        As colunas Objetiva e Discursiva trazem a média dos candidatos daquela
        faixa.
      </p>
    </section>
  );
}
