/** Quantos candidatos à frente ainda vale listar com nome. */
export const AHEAD_LIMIT = 30;

/**
 * Lista os candidatos com nota estritamente maior que a nota informada,
 * do maior para o menor. Usa a posição de competição (empates dividem o
 * mesmo lugar) e limita o resultado a `limit` registros.
 */
export function listCandidatesAhead(records, score, { limit = AHEAD_LIMIT } = {}) {
  const target = Number(score);
  if (!Number.isFinite(target)) return [];

  const entries = [];
  for (const record of records || []) {
    const value = Number(record?.final);
    if (!Number.isFinite(value) || value <= target + 1e-9) continue;
    entries.push({ record, score: value });
  }

  entries.sort(
    (a, b) =>
      b.score - a.score ||
      String(a.record?.name || '').localeCompare(
        String(b.record?.name || ''),
        'pt-BR',
      ),
  );

  let rank = 0;
  let lastScore = null;
  return entries.slice(0, limit).map((entry, index) => {
    if (lastScore === null || entry.score < lastScore - 1e-9) {
      rank = index + 1;
      lastScore = entry.score;
    }
    return { ...entry, rank };
  });
}
