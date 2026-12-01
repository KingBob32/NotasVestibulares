'use client';

import { useMemo, useState } from 'react';
import Icon from './Icons';
import AheadList from './AheadList';
import ScoreHistogram from './ScoreHistogram';
import PismFrequencyTable from './PismFrequencyTable';
import { clamp, toNumber } from '@/lib/exams';
import { formatNumber } from '@/lib/format';
import { AHEAD_LIMIT, listCandidatesAhead } from '@/lib/ahead';
import {
  PISM_MAX,
  PISM_MODULE_MAX,
  buildPismDistribution,
  formatBucketRange,
  formatRankRange,
  getPismPosition,
  searchPismCandidates,
} from '@/lib/pism';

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

export default function PismAnalysis({ records, meta, values, onChange }) {
  const [includeZero, setIncludeZero] = useState(false);
  const [query, setQuery] = useState('');

  const distribution = useMemo(
    () => buildPismDistribution(records, { includeZero }),
    [records, includeZero],
  );

  const rawScore = toNumber(values?.pismTotal);
  const outOfRange = rawScore !== null && (rawScore < 0 || rawScore > PISM_MAX);
  const userScore = rawScore === null ? null : clamp(rawScore, 0, PISM_MAX);
  const position = useMemo(
    () =>
      userScore === null
        ? null
        : getPismPosition(records, userScore, { includeZero }),
    [records, userScore, includeZero],
  );
  const matches = useMemo(
    () => searchPismCandidates(records, query),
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
        meta: `${record.id} • total ${formatNumber(score, 1)} • módulo ${formatNumber(record.module, 1)}`,
      }),
    );
  }, [records, userScore, position]);

  const summary = distribution.summary;
  const total = distribution.total;
  const userBucket =
    userScore === null ? null : Math.floor(userScore / 4 + 1e-9);
  const userRange =
    userBucket === null ? null : formatBucketRange(userBucket);
  const userModule = userScore === null ? null : userScore / 2;

  const setScore = (raw) => {
    const number = toNumber(raw);
    onChange({
      ...(values || {}),
      pismTotal: raw,
      m1: number === null ? '' : String(Math.round((number / 2) * 10) / 10),
    });
  };

  const chooseCandidate = (record) => {
    setScore(String(record.final));
    setQuery('');
  };

  if (!total || !summary) {
    return (
      <section className="card phase-empty">
        <Icon name="database" size={26} />
        <h3>Base do Módulo I do PISM não encontrada.</h3>
        <p>
          Rode <code>py -X utf8 scripts/scrape-pism-ufjf.py</code> para gerar{' '}
          <code>data/pism.json</code> e liberar as estatísticas.
        </p>
      </section>
    );
  }

  const markerPosition =
    userScore === null ? 0 : (userScore / PISM_MAX) * 100;
  const percentile = position?.percentile ?? 0;

  return (
    <div className="pases-phase">
      <section className="card phase-hero">
        <div className="phase-hero-main">
          <div>
            <div className="eyebrow">PISM/UFJF • Módulo I • 2025–2027</div>
            <h3 className="phase-title">Resultado do Módulo I</h3>
            <p className="phase-description">
              Total publicado (“Tot.Pts.”) em uma escala de 0 a 240, que é a nota
              do módulo (0 a 120) multiplicada por 2. As notas 0 (possivelmente
              ausentes) ficam fora da análise por padrão.
            </p>
          </div>
          <div className="phase-badges">
            <span className="pill">{formatNumber(total, 0)} candidatos</span>
            <span className="pill pill-soft">
              {formatNumber(distribution.valid, 0)} no site
            </span>
            {distribution.zeros > 0 && (
              <span className="pill pill-soft">
                {formatNumber(distribution.zeros, 0)} com 0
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
          Incluir as notas 0 na análise
          {distribution.zeros > 0 && (
            <span className="phase-zero-note">
              {formatNumber(distribution.zeros, 0)} candidatos
            </span>
          )}
        </label>

        <div className="phase-stat-grid">
          <PhaseStat label="Média" value={summary.mean} decimals={1} unit="pts" />
          <PhaseStat
            label="Mediana"
            value={summary.median}
            decimals={1}
            unit="pts"
          />
          <PhaseStat
            label="Faixa mais comum"
            display={distribution.mode.rangeLabel}
            hint={`${formatNumber(distribution.mode.count, 0)} candidatos`}
          />
          <PhaseStat
            label="Mínimo"
            value={summary.min}
            decimals={1}
            unit="pts"
          />
          <PhaseStat
            label="Máximo"
            value={summary.max}
            decimals={1}
            unit="pts"
          />
          <PhaseStat label="P25" value={summary.p25} decimals={1} unit="pts" />
          <PhaseStat label="P75" value={summary.p75} decimals={1} unit="pts" />
          <PhaseStat label="P90" value={summary.p90} decimals={1} unit="pts" />
          <PhaseStat
            label="Desvio padrão"
            value={summary.sd}
            decimals={1}
            unit="pts"
          />
        </div>
      </section>

      <div className="phase-grid">
        <section
          className="card phase-position-card"
          aria-labelledby="pism-position-title"
        >
          <div className="card-header">
            <div>
              <h3 id="pism-position-title" className="card-title">
                Sua posição no Módulo I
              </h3>
              <p className="card-subtitle">
                Digite seu total publicado (0 a 240) ou busque seu nome.
              </p>
            </div>
            {userRange && (
              <div className="phase-badges">
                <span className="pill pill-soft">Faixa: {userRange}</span>
                <span className="pill pill-soft">
                  Módulo: {formatNumber(userModule, 1)} / {PISM_MODULE_MAX}
                </span>
              </div>
            )}
          </div>

          <label className="field phase-score-field">
            <span className="field-label">Total publicado no módulo</span>
            <span className={`input-wrap${outOfRange ? ' is-invalid' : ''}`}>
              <input
                className="input"
                type="text"
                inputMode="decimal"
                value={values?.pismTotal ?? ''}
                onChange={(event) => setScore(event.target.value)}
                placeholder="Ex.: 213,0"
                aria-label="Seu total publicado no Módulo I do PISM/UFJF (0 a 240)"
              />
              <span className="input-suffix">/ {PISM_MAX}</span>
            </span>
            <span className={`field-hint${outOfRange ? ' field-error' : ''}`}>
              {outOfRange
                ? `O total deve ficar entre 0 e ${PISM_MAX}.`
                : 'A posição usa o total exato; o gráfico agrupa em faixas de 4 pontos. A calculadora recebe a nota do módulo (total ÷ 2).'}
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
                  <span>Mesmo total</span>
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
                    left: `${Math.min(100, Math.max(0, (summary.p25 / PISM_MAX) * 100))}%`,
                  }}
                />
                <span
                  className="position-tick"
                  style={{
                    left: `${Math.min(100, Math.max(0, (summary.median / PISM_MAX) * 100))}%`,
                  }}
                />
                <span
                  className="position-tick"
                  style={{
                    left: `${Math.min(100, Math.max(0, (summary.p75 / PISM_MAX) * 100))}%`,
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
                <span>{PISM_MAX}</span>
              </div>

              <p className="position-note">
                {percentile >= 99.5
                  ? 'Você está entre os melhores da base do Módulo I.'
                  : `Seu total é maior ou igual ao de ${formatNumber(percentile, 1)}% dos candidatos considerados.`}{' '}
                {position.same === 0
                  ? 'Não há candidato com esse total exato; a posição é a de inserção.'
                  : `${formatNumber(position.same, 0)} candidato(s) têm exatamente esse total.`}{' '}
                {formatNumber(position.bucketSame, 0)} estão na mesma faixa de 4
                pontos.
              </p>

              <AheadList
                items={aheadItems}
                description="Candidatos com total maior que o seu, do maior para o menor."
              />
            </div>
          ) : (
            <p className="phase-empty-hint">
              Digite seu total publicado para ver a posição, o percentil e quantos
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
                aria-label="Buscar candidato na base do Módulo I do PISM/UFJF"
              />
            </label>

            {query.trim() &&
              (matches.length ? (
                <ul className="phase-matches">
                  {matches.map((record) => {
                    const matchPosition = getPismPosition(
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
                            {record.id} • total {formatNumber(record.final, 1)} •
                            {' '}módulo {formatNumber(record.module, 1)} •{' '}
                            {formatRankRange(matchPosition)}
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
          aria-labelledby="pism-chart-title"
        >
          <div className="card-header">
            <div>
              <h3 id="pism-chart-title" className="card-title">
                Distribuição do Módulo I
              </h3>
              <p className="card-subtitle">
                Candidatos por faixa de 4 pontos (0 a 240).
              </p>
            </div>
            <span className="pill pill-soft">{formatNumber(total, 0)} notas</span>
          </div>
          <ScoreHistogram
            rows={distribution.rows}
            summary={summary}
            userScore={userScore}
            max={PISM_MAX}
            step={4}
            scoreLabel="total"
            scoreDecimals={0}
            bucketLabel={(row) => row.rangeLabel}
            extraLabel="módulo médio"
            extraDecimals={1}
            getExtra={(row) => row.moduleAvg}
            xTickStep={20}
            scoreAxisLabel="Total publicado (0 a 240)"
            subject="do Módulo I do PISM/UFJF"
            hint="Passe o mouse, toque em uma barra ou use o controle abaixo para ver quantos candidatos estão em cada faixa de 4 pontos. A nota média do módulo (0 a 120) aparece na leitura."
          />
        </section>
      </div>

      <PismFrequencyTable rows={distribution.rows} userScore={userScore} />

      <section className="card phase-source-card">
        <div className="card-header">
          <div>
            <h3 className="card-title">Fonte e método</h3>
            <p className="card-subtitle">
              Dados extraídos do site oficial do PISM/UFJF, letra por letra.
            </p>
          </div>
          <span className="pill pill-soft">Site oficial</span>
        </div>
        <p className="phase-source-text">
          <strong>Fonte:</strong>{' '}
          {meta?.source ||
            'https://processoseletivo.ufjf.br/2026/notaspism1_posrecurso/'}
          . {meta?.note || 'Notas do Módulo I do PISM/UFJF após recursos.'}
        </p>
        <p className="phase-source-text">
          Foram considerados {formatNumber(total, 0)} candidatos
          {distribution.zeros > 0
            ? includeZero
              ? `, incluindo ${formatNumber(distribution.zeros, 0)} com nota 0`
              : `; ${formatNumber(distribution.zeros, 0)} com nota 0 ficaram fora`
            : ''}
          . O total publicado é a nota do módulo (0 a 120) multiplicada por 2,
          em uma escala de 0 a 240.
        </p>
      </section>
    </div>
  );
}
