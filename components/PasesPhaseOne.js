'use client';

import { useMemo, useState } from 'react';
import Icon from './Icons';
import AheadList from './AheadList';
import ScoreHistogram from './ScoreHistogram';
import PasesFrequencyTable from './PasesFrequencyTable';
import { clamp, toNumber } from '@/lib/exams';
import { formatNumber } from '@/lib/format';
import { AHEAD_LIMIT, listCandidatesAhead } from '@/lib/ahead';
import {
  PASES_FINAL_MAX,
  PASES_RAW_MAX,
  buildPasesDistribution,
  formatRankRange,
  getPasesPosition,
  searchPasesCandidates,
} from '@/lib/pases';

function PhaseStat({ label, value, decimals = 1, unit, hint }) {
  return (
    <div className="stat phase-stat">
      <span className="stat-label">{label}</span>
      <div className="stat-value">
        {value === null || value === undefined
          ? '—'
          : formatNumber(value, decimals)}
        {unit && <span className="stat-unit">{unit}</span>}
      </div>
      {hint && <span className="phase-stat-hint">{hint}</span>}
    </div>
  );
}

export default function PasesPhaseOne({ records, meta, values, onChange }) {
  const distribution = useMemo(
    () => buildPasesDistribution(records),
    [records],
  );
  const [query, setQuery] = useState('');

  const rawScore = toNumber(values?.p1);
  const outOfRange =
    rawScore !== null && (rawScore < 0 || rawScore > PASES_FINAL_MAX);
  const userScore =
    rawScore === null ? null : clamp(rawScore, 0, PASES_FINAL_MAX);
  const position = useMemo(
    () => (userScore === null ? null : getPasesPosition(records, userScore)),
    [records, userScore],
  );
  const matches = useMemo(
    () => searchPasesCandidates(records, query),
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
        meta: `${record.id} • RFP1 ${formatNumber(score, 1)} • prova ${formatNumber(score * 2, 0)}`,
      }),
    );
  }, [records, userScore, position]);

  const summary = distribution.summary;
  const total = distribution.total;
  const userRaw = userScore === null ? null : userScore * 2;

  const setScore = (raw) => {
    onChange({ ...(values || {}), p1: raw });
  };

  const chooseCandidate = (record) => {
    setScore(String(record.final));
    setQuery('');
  };

  if (!total || !summary) {
    return (
      <section className="card phase-empty">
        <Icon name="database" size={26} />
        <h3>Base da fase 1 não encontrada.</h3>
        <p>
          Gere o arquivo <code>data/pases-fase1.json</code> a partir do PDF
          oficial para liberar as estatísticas.
        </p>
      </section>
    );
  }

  const markerPosition = userScore === null ? 0 : (userScore / PASES_FINAL_MAX) * 100;
  const percentile = position?.percentile ?? 0;

  return (
    <div className="pases-phase">
      <section className="card phase-hero">
        <div className="phase-hero-main">
          <div>
            <div className="eyebrow">PASES/UFV • Fase 1 • Triênio 2025–2027</div>
            <h3 className="phase-title">Resultado da 1ª etapa (RFP1)</h3>
            <p className="phase-description">
              A nota que entra na soma do RFP é a nota final da 1ª etapa
              (RFP1, de 0 a 25). No PDF ela aparece como a segunda nota: nota
              da prova de conhecimentos × 0,5.
            </p>
          </div>
          <div className="phase-badges">
            <span className="pill">{formatNumber(total, 0)} candidatos</span>
            <span className="pill pill-soft">
              {formatNumber(distribution.regular, 0)} regulares
            </span>
            {distribution.subJudice > 0 && (
              <span className="pill pill-soft">
                {formatNumber(distribution.subJudice, 0)} sub judice
              </span>
            )}
          </div>
        </div>

        <div className="phase-stat-grid">
          <PhaseStat label="Média RFP1" value={summary.mean} unit="pts" />
          <PhaseStat label="Mediana RFP1" value={summary.median} unit="pts" />
          <PhaseStat
            label="Nota mais comum"
            value={distribution.mode.score}
            hint={`${formatNumber(distribution.mode.count, 0)} candidatos`}
          />
          <PhaseStat label="Mínimo" value={summary.min} unit="pts" />
          <PhaseStat label="Máximo" value={summary.max} unit="pts" />
          <PhaseStat label="P25" value={summary.p25} unit="pts" />
          <PhaseStat label="P75" value={summary.p75} unit="pts" />
          <PhaseStat label="P90" value={summary.p90} unit="pts" />
          <PhaseStat label="Desvio padrão" value={summary.sd} unit="pts" />
        </div>
      </section>

      <div className="phase-grid">
        <section className="card phase-position-card" aria-labelledby="phase-position-title">
          <div className="card-header">
            <div>
              <h3 id="phase-position-title" className="card-title">
                Sua posição na 1ª etapa
              </h3>
              <p className="card-subtitle">
                Digite sua nota final da 1ª etapa (RFP1) ou busque seu nome.
              </p>
            </div>
            {userRaw !== null && (
              <span className="pill pill-soft">
                Prova: {formatNumber(userRaw, 0)} / {PASES_RAW_MAX}
              </span>
            )}
          </div>

          <label className="field phase-score-field">
            <span className="field-label">Nota final da 1ª etapa (RFP1)</span>
            <span className={`input-wrap${outOfRange ? ' is-invalid' : ''}`}>
              <input
                className="input"
                type="text"
                inputMode="decimal"
                value={values?.p1 ?? ''}
                onChange={(event) => setScore(event.target.value)}
                placeholder="Ex.: 18,5"
                aria-label="Sua nota final da 1ª etapa do PASES (RFP1, de 0 a 25)"
              />
              <span className="input-suffix">/ {PASES_FINAL_MAX}</span>
            </span>
            <span className={`field-hint${outOfRange ? ' field-error' : ''}`}>
              {outOfRange
                ? `A nota deve ficar entre 0 e ${PASES_FINAL_MAX}.`
                : `É a segunda nota do PDF. A nota da prova é RFP1 × 2 (0 a ${PASES_RAW_MAX}).`}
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
                    left: `${Math.min(100, Math.max(0, (summary.p25 / PASES_FINAL_MAX) * 100))}%`,
                  }}
                />
                <span
                  className="position-tick"
                  style={{
                    left: `${Math.min(100, Math.max(0, (summary.median / PASES_FINAL_MAX) * 100))}%`,
                  }}
                />
                <span
                  className="position-tick"
                  style={{
                    left: `${Math.min(100, Math.max(0, (summary.p75 / PASES_FINAL_MAX) * 100))}%`,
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
                <span>{PASES_FINAL_MAX}</span>
              </div>

              <p className="position-note">
                {percentile >= 99.5
                  ? 'Você está entre os melhores da base da fase 1.'
                  : `Sua nota é maior ou igual à de ${formatNumber(percentile, 1)}% dos candidatos.`}{' '}
                {position.same === 0
                  ? 'Não há candidato com essa nota exata; a posição é a de inserção.'
                  : `${formatNumber(position.same, 0)} candidato(s) tiraram a mesma nota.`}
              </p>

              <AheadList
                items={aheadItems}
                description="Candidatos com nota maior que a sua, do maior para o menor."
              />
            </div>
          ) : (
            <p className="phase-empty-hint">
              Digite sua RFP1 (a segunda nota do PDF) para ver a posição, o
              percentil e quantos candidatos tiraram a mesma nota.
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
                aria-label="Buscar candidato na base da fase 1"
              />
            </label>

            {query.trim() &&
              (matches.length ? (
                <ul className="phase-matches">
                  {matches.map((record) => {
                    const matchPosition = getPasesPosition(records, record.final);
                    return (
                      <li key={record.id}>
                        <button
                          type="button"
                          onClick={() => chooseCandidate(record)}
                        >
                          <span className="phase-match-name">{record.name}</span>
                          <span className="phase-match-meta">
                            {record.id} • RFP1 {formatNumber(record.final, 1)} •
                            {' '}prova {formatNumber(record.raw, 0)} •{' '}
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

        <section className="card phase-chart-card" aria-labelledby="phase-chart-title">
          <div className="card-header">
            <div>
              <h3 id="phase-chart-title" className="card-title">
                Distribuição das notas da 1ª etapa
              </h3>
              <p className="card-subtitle">
                Candidatos por RFP1 (0 a 25). A nota da prova é o dobro
                (0 a 50).
              </p>
            </div>
            <span className="pill pill-soft">{formatNumber(total, 0)} notas</span>
          </div>
          <ScoreHistogram
            rows={distribution.rows}
            summary={summary}
            userScore={userScore}
            hint="Passe o mouse, toque em uma barra ou use o controle abaixo para ver quantos candidatos tiraram cada nota. A nota da prova é RFP1 × 2."
          />
        </section>
      </div>

      <PasesFrequencyTable rows={distribution.rows} userScore={userScore} />

      <section className="card phase-source-card">
        <div className="card-header">
          <div>
            <h3 className="card-title">Fonte e método</h3>
            <p className="card-subtitle">
              Dados extraídos do resultado oficial da 1ª etapa.
            </p>
          </div>
          <span className="pill pill-soft">PDF oficial</span>
        </div>
        <p className="phase-source-text">
          <strong>Fonte:</strong> {meta?.source || 'NOTAS PASES 2025-2027 FASE1.pdf'}.
          {' '}
          {meta?.note ||
            'Resultado final na prova de conhecimentos e na primeira etapa do PASES/UFV — triênio 2025–2027.'}
        </p>
        <p className="phase-source-text">
          Foram considerados {formatNumber(total, 0)} candidatos
          {distribution.subJudice > 0
            ? `, incluindo ${formatNumber(distribution.subJudice, 0)} candidato sub judice`
            : ''}
          . A análise usa a nota final da 1ª etapa (RFP1), que é a segunda nota
          do PDF e a parcela que entra na soma do RFP. A nota da prova de
          conhecimentos é RFP1 × 2.
        </p>
      </section>
    </div>
  );
}
