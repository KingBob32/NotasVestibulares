'use client';

import { useMemo, useState } from 'react';
import Icon from './Icons';
import AheadList from './AheadList';
import ScoreHistogram from './ScoreHistogram';
import SeriadoFrequencyTable from './SeriadoFrequencyTable';
import { clamp, toNumber } from '@/lib/exams';
import { formatNumber } from '@/lib/format';
import { AHEAD_LIMIT, listCandidatesAhead } from '@/lib/ahead';
import {
  SERIADO_MAX,
  buildSeriadoDistribution,
  formatBucketRange,
  formatRankRange,
  getSeriadoPosition,
  searchSeriadoCandidates,
} from '@/lib/seriado';

function PhaseStat({ label, value, display, decimals = 1, unit, hint }) {
  return (
    <div className="stat phase-stat">
      <span className="stat-label">{label}</span>
      <div className="stat-value">
        {display !== undefined
          ? display
          : value === null || value === undefined
            ? '—'
            : formatNumber(value, decimals)}
        {unit && <span className="stat-unit">{unit}</span>}
      </div>
      {hint && <span className="phase-stat-hint">{hint}</span>}
    </div>
  );
}

export default function SeriadoAnalysis({ records, meta, values, onChange }) {
  const [includeZero, setIncludeZero] = useState(false);
  const [query, setQuery] = useState('');

  const distribution = useMemo(
    () => buildSeriadoDistribution(records, { includeZero }),
    [records, includeZero],
  );

  const rawScore = toNumber(values?.total);
  const outOfRange =
    rawScore !== null && (rawScore < 0 || rawScore > SERIADO_MAX);
  const userScore =
    rawScore === null ? null : clamp(rawScore, 0, SERIADO_MAX);
  const position = useMemo(
    () =>
      userScore === null
        ? null
        : getSeriadoPosition(records, userScore, { includeZero }),
    [records, userScore, includeZero],
  );
  const matches = useMemo(
    () => searchSeriadoCandidates(records, query),
    [records, query],
  );

  const aheadItems = useMemo(() => {
    if (!position || position.ahead === 0 || position.ahead > AHEAD_LIMIT) {
      return [];
    }
    return listCandidatesAhead(records, position.score).map(
      ({ record, score, rank }) => ({
        key: record.id,
        rank,
        name: record.name,
        meta: `${record.id} • total ${formatNumber(score, 2)}`,
      }),
    );
  }, [records, userScore, position]);

  const summary = distribution.summary;
  const total = distribution.total;
  const userBucket =
    userScore === null ? null : Math.floor(userScore + 1e-9);
  const userRange =
    userBucket === null ? null : formatBucketRange(userBucket);

  const setScore = (raw) => {
    onChange({ ...(values || {}), total: raw });
  };

  const chooseCandidate = (record) => {
    setScore(String(record.final));
    setQuery('');
  };

  if (!total || !summary) {
    return (
      <section className="card phase-empty">
        <Icon name="database" size={26} />
        <h3>Base do Seriado não encontrada.</h3>
        <p>
          Gere o arquivo <code>data/seriado.json</code> a partir do PDF oficial
          para liberar as estatísticas.
        </p>
      </section>
    );
  }

  const markerPosition =
    userScore === null ? 0 : (userScore / SERIADO_MAX) * 100;
  const percentile = position?.percentile ?? 0;

  return (
    <div className="pases-phase">
      <section className="card phase-hero">
        <div className="phase-hero-main">
          <div>
            <div className="eyebrow">Seriado UFMG • Ciclo 2025–2027</div>
            <h3 className="phase-title">Resultado do Seriado</h3>
            <p className="phase-description">
              Nota total do Seriado em uma escala de 0 a 100, calculada como
              (objetiva + discursiva) ÷ 49 × 100. As notas 0,00
              (possivelmente ausentes) ficam fora da análise por padrão.
            </p>
          </div>
          <div className="phase-badges">
            <span className="pill">{formatNumber(total, 0)} candidatos</span>
            <span className="pill pill-soft">
              {formatNumber(distribution.valid, 0)} no PDF
            </span>
            {distribution.zeros > 0 && (
              <span className="pill pill-soft">
                {formatNumber(distribution.zeros, 0)} com 0,00
              </span>
            )}
          </div>
        </div>

        <label className="check-row phase-zero-toggle">
          <input
            type="checkbox"
            checked={includeZero}
            onChange={(event) => setIncludeZero(event.target.checked)}
          />
          Incluir as notas 0,00 na análise
          {distribution.zeros > 0 && (
            <span className="phase-zero-note">
              {formatNumber(distribution.zeros, 0)} candidatos
            </span>
          )}
        </label>

        <div className="phase-stat-grid">
          <PhaseStat label="Média" value={summary.mean} decimals={2} unit="pts" />
          <PhaseStat label="Mediana" value={summary.median} decimals={2} unit="pts" />
          <PhaseStat
            label="Faixa mais comum"
            display={distribution.mode.rangeLabel}
            hint={`${formatNumber(distribution.mode.count, 0)} candidatos`}
          />
          <PhaseStat
            label="Mínimo"
            value={summary.min}
            decimals={2}
            unit="pts"
          />
          <PhaseStat
            label="Máximo"
            value={summary.max}
            decimals={2}
            unit="pts"
          />
          <PhaseStat label="P25" value={summary.p25} decimals={1} unit="pts" />
          <PhaseStat label="P75" value={summary.p75} decimals={1} unit="pts" />
          <PhaseStat label="P90" value={summary.p90} decimals={1} unit="pts" />
          <PhaseStat
            label="Desvio padrão"
            value={summary.sd}
            decimals={2}
            unit="pts"
          />
        </div>
      </section>

      <div className="phase-grid">
        <section
          className="card phase-position-card"
          aria-labelledby="seriado-position-title"
        >
          <div className="card-header">
            <div>
              <h3 id="seriado-position-title" className="card-title">
                Sua posição no Seriado
              </h3>
              <p className="card-subtitle">
                Digite sua nota total (0 a 100) ou busque seu nome.
              </p>
            </div>
            {userRange && (
              <span className="pill pill-soft">Faixa: {userRange}</span>
            )}
          </div>

          <label className="field phase-score-field">
            <span className="field-label">Nota total do Seriado</span>
            <span className={`input-wrap${outOfRange ? ' is-invalid' : ''}`}>
              <input
                className="input"
                type="text"
                inputMode="decimal"
                value={values?.total ?? ''}
                onChange={(event) => setScore(event.target.value)}
                placeholder="Ex.: 63,67"
                aria-label="Sua nota total do Seriado UFMG (0 a 100)"
              />
              <span className="input-suffix">/ {SERIADO_MAX}</span>
            </span>
            <span className={`field-hint${outOfRange ? ' field-error' : ''}`}>
              {outOfRange
                ? `A nota deve ficar entre 0 e ${SERIADO_MAX}.`
                : 'A posição usa a nota exata; o gráfico agrupa em faixas de 1 ponto.'}
            </span>
          </label>

          {position ? (
            <div className="phase-position-result">
              <div className="phase-rank">
                <span>Posição</span>
                <strong>{formatRankRange(position)}</strong>
                <small>de {formatNumber(position.total, 0)} candidatos</small>
              </div>

              <div className="phase-position-meta">
                <div>
                  <span>Percentil</span>
                  <strong>{formatNumber(position.percentile, 1)}%</strong>
                </div>
                <div>
                  <span>Mesma nota</span>
                  <strong>{formatNumber(position.same, 0)}</strong>
                </div>
                <div>
                  <span>Acima de você</span>
                  <strong>{formatNumber(position.ahead, 0)}</strong>
                </div>
              </div>

              <div className="position-track phase-track" aria-hidden="true">
                <span
                  className="position-tick"
                  style={{
                    left: `${Math.min(100, Math.max(0, (summary.p25 / SERIADO_MAX) * 100))}%`,
                  }}
                />
                <span
                  className="position-tick"
                  style={{
                    left: `${Math.min(100, Math.max(0, (summary.median / SERIADO_MAX) * 100))}%`,
                  }}
                />
                <span
                  className="position-tick"
                  style={{
                    left: `${Math.min(100, Math.max(0, (summary.p75 / SERIADO_MAX) * 100))}%`,
                  }}
                />
                <span
                  className="position-marker"
                  style={{ left: `${markerPosition}%` }}
                />
              </div>
              <div className="position-foot">
                <span>0</span>
                <span>P25 · mediana · P75</span>
                <span>{SERIADO_MAX}</span>
              </div>

              <p className="position-note">
                {percentile >= 99.5
                  ? 'Você está entre os melhores da base do Seriado.'
                  : `Sua nota é maior ou igual à de ${formatNumber(percentile, 1)}% dos candidatos considerados.`}{' '}
                {position.same === 0
                  ? 'Não há candidato com essa nota exata; a posição é a de inserção.'
                  : `${formatNumber(position.same, 0)} candidato(s) têm exatamente essa nota.`}{' '}
                {formatNumber(position.bucketSame, 0)} estão na mesma faixa de 1
                ponto.
              </p>

              <AheadList
                items={aheadItems}
                description="Candidatos com nota maior que a sua, do maior para o menor."
              />
            </div>
          ) : (
            <p className="phase-empty-hint">
              Digite sua nota total para ver a posição, o percentil e quantos
              candidatos estão na mesma faixa.
            </p>
          )}

          <div className="phase-search">
            <span className="phase-search-label">
              Não sabe a nota? Busque seu nome ou inscrição.
            </span>
            <label className="search-wrap phase-search-input">
              <Icon name="search" size={14} />
              <input
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Nome ou número de inscrição"
                aria-label="Buscar candidato na base do Seriado UFMG"
              />
            </label>

            {query.trim() &&
              (matches.length ? (
                <ul className="phase-matches">
                  {matches.map((record) => {
                    const matchPosition = getSeriadoPosition(
                      records,
                      record.final,
                      { includeZero },
                    );
                    return (
                      <li key={record.id}>
                        <button
                          type="button"
                          onClick={() => chooseCandidate(record)}
                        >
                          <span className="phase-match-name">{record.name}</span>
                          <span className="phase-match-meta">
                            {record.id} • total {formatNumber(record.final, 2)} •
                            {' '}objetiva {formatNumber(record.objective, 2)} •
                            {' '}discursiva {formatNumber(record.discursive, 2)} •
                            {' '}{formatRankRange(matchPosition)}
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              ) : (
                <p className="phase-no-match">Nenhum candidato encontrado.</p>
              ))}
          </div>
        </section>

        <section
          className="card phase-chart-card"
          aria-labelledby="seriado-chart-title"
        >
          <div className="card-header">
            <div>
              <h3 id="seriado-chart-title" className="card-title">
                Distribuição das notas do Seriado
              </h3>
              <p className="card-subtitle">
                Candidatos por faixa de 1 ponto (0 a 100).
              </p>
            </div>
            <span className="pill pill-soft">{formatNumber(total, 0)} notas</span>
          </div>
          <ScoreHistogram
            rows={distribution.rows}
            summary={summary}
            userScore={userScore}
            max={SERIADO_MAX}
            step={1}
            scoreLabel="total"
            scoreDecimals={0}
            bucketLabel={(row) => row.rangeLabel}
            extraLabel="objetiva média"
            extraDecimals={2}
            getExtra={(row) => row.objectiveAvg}
            secondaryExtraLabel="discursiva média"
            secondaryExtraDecimals={2}
            getSecondaryExtra={(row) => row.discursiveAvg}
            xTickStep={10}
            scoreAxisLabel="Nota total (0 a 100)"
            subject="do Seriado UFMG"
            hint="Passe o mouse, toque em uma barra ou use o controle abaixo para ver quantos candidatos estão em cada faixa de 1 ponto. As médias de objetiva e discursiva aparecem na leitura."
          />
        </section>
      </div>

      <SeriadoFrequencyTable rows={distribution.rows} userScore={userScore} />

      <section className="card phase-source-card">
        <div className="card-header">
          <div>
            <h3 className="card-title">Fonte e método</h3>
            <p className="card-subtitle">
              Dados extraídos do resultado oficial do Seriado UFMG.
            </p>
          </div>
          <span className="pill pill-soft">PDF oficial</span>
        </div>
        <p className="phase-source-text">
          <strong>Fonte:</strong>{' '}
          {meta?.source ||
            'Resultado_Desempenho_Pos_Recurso_Ordem_Alfabetica.pdf'}
          .{' '}
          {meta?.note ||
            'Resultado do desempenho dos candidatos no Seriado UFMG após recursos (ciclo 2025-2027).'}
        </p>
        <p className="phase-source-text">
          Foram considerados {formatNumber(total, 0)} candidatos
          {distribution.zeros > 0
            ? includeZero
              ? `, incluindo ${formatNumber(distribution.zeros, 0)} com nota 0,00`
              : `; ${formatNumber(distribution.zeros, 0)} com nota 0,00 ficaram fora`
            : ''}
          . A nota total é (objetiva + discursiva) ÷ 49 × 100, em uma escala de
          0 a 100.
        </p>
      </section>
    </div>
  );
}
