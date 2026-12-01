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
  return Number(value).toFixed(decimals).replace('.', ',');
}

function downloadCsv(rows) {
  const header = [
    'rfp1',
    'nota_prova',
    'candidatos',
    'percentual',
    'percentual_acumulado',
    'posicao_inicial',
    'posicao_final',
  ];
  const lines = rows.map((row) =>
    [
      csvNumber(row.score, 1),
      csvNumber(row.raw, 0),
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
  anchor.download = 'pases-fase1-distribuicao.csv';
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}

export default function PasesFrequencyTable({ rows, userScore }) {
  const [showEmpty, setShowEmpty] = useState(false);
  const userRow = userScore === null || userScore === undefined
    ? null
    : Math.round(userScore * 2) / 2;

  const visibleRows = rows.filter(
    (row) => showEmpty || row.count > 0 || row.score === userRow,
  );

  return (
    <section className="card phase-table-card" aria-labelledby="pases-table-title">
      <div className="card-header">
        <div>
          <h3 id="pases-table-title" className="card-title">
            Quantos tiraram cada nota
          </h3>
          <p className="card-subtitle">
            Frequência por RFP1 (0 a 25), com a nota da prova equivalente,
            percentual acumulado e faixa de posição.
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
        Mostrar também as notas sem candidatos
      </label>

      <div className="table-wrap phase-table-wrap">
        <table className="data-table phase-table">
          <thead>
            <tr>
              <th>RFP1</th>
              <th className="num">Prova</th>
              <th className="num">Candidatos</th>
              <th className="num">% do total</th>
              <th className="num">% acumulado</th>
              <th className="num">Posição</th>
            </tr>
          </thead>
          <tbody>
            {visibleRows.map((row) => {
              const isUser = row.score === userRow;
              return (
                <tr
                  key={row.score}
                  className={[
                    isUser ? 'is-user' : '',
                    row.count === 0 ? 'is-empty' : '',
                  ]
                    .filter(Boolean)
                    .join(' ')}
                >
                  <td className="strong">
                    {formatNumber(row.score, 1)}
                    {isUser && <span className="phase-user-tag">sua nota</span>}
                  </td>
                  <td className="num">{formatNumber(row.raw, 0)}</td>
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
        A posição considera a ordem decrescente da nota. Em caso de empate, a
        faixa mostra a primeira e a última colocação do grupo. A coluna Prova
        mostra a nota da prova de conhecimentos (RFP1 × 2), que não é usada na
        soma do RFP.
      </p>
    </section>
  );
}
