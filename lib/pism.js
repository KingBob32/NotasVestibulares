import { summarize } from './stats';

/** Total publicado do Módulo I ("Tot.Pts."): 0 a 240. */
export const PISM_MAX = 240;
/** Nota bruta do módulo: 0 a 120 (o total publicado é o dobro). */
export const PISM_MODULE_MAX = 120;
/** O gráfico e a posição agrupam as notas em faixas de 4 pontos. */
export const PISM_BAND = 4;
export const PISM_BUCKETS = PISM_MAX / PISM_BAND + 1;

function toBucket(value) {
  const number = Number(value);
  if (!Number.isFinite(number)) return null;
  return Math.max(0, Math.min(PISM_MAX / PISM_BAND, Math.floor(number / PISM_BAND + 1e-9)));
}

export function formatBucketRange(bucket) {
  const start = bucket * PISM_BAND;
  if (start >= PISM_MAX) return '240';
  return `${start}–${start + PISM_BAND - 1},9`;
}

function normalizeText(value) {
  return String(value ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

export function buildPismDistribution(records, { includeZero = false } = {}) {
  const list = Array.isArray(records) ? records : [];
  const counts = Array.from({ length: PISM_BUCKETS }, () => 0);
  const moduleSums = Array.from({ length: PISM_BUCKETS }, () => 0);
  const values = [];
  let zeros = 0;
  let valid = 0;

  for (const record of list) {
    const final = Number(record?.final);
    if (!Number.isFinite(final)) continue;
    valid += 1;

    if (final === 0) {
      zeros += 1;
      if (!includeZero) continue;
    }

    const bucket = toBucket(final);
    if (bucket === null) continue;

    counts[bucket] += 1;
    moduleSums[bucket] += Number(record?.module) || 0;
    values.push(final);
  }

  const total = values.length;
  let cumulative = 0;
  const rows = counts.map((count, bucket) => {
    cumulative += count;
    const ahead = total - cumulative;
    return {
      bucket,
      score: bucket * PISM_BAND,
      rangeLabel: formatBucketRange(bucket),
      count,
      percent: total ? (count / total) * 100 : 0,
      cumulative,
      cumulativePercent: total ? (cumulative / total) * 100 : 0,
      firstRank: ahead + 1,
      lastRank: ahead + count,
      ahead,
      moduleAvg: count ? moduleSums[bucket] / count : null,
    };
  });

  const summary = summarize(values);
  const mode = rows.reduce(
    (best, row) => (row.count > best.count ? row : best),
    rows[0],
  );

  return {
    total,
    valid,
    zeros,
    summary,
    mode,
    rows,
  };
}

export function getPismPosition(records, score, { includeZero = false } = {}) {
  const exact = Number(score);
  if (!Number.isFinite(exact)) return null;
  const target = toBucket(exact);
  if (target === null) return null;

  const rounded = Math.round(exact * 100) / 100;
  let ahead = 0;
  let same = 0;
  let behind = 0;
  let bucketSame = 0;

  for (const record of records || []) {
    const final = Number(record?.final);
    if (!Number.isFinite(final)) continue;
    if (final === 0 && !includeZero) continue;

    if (final > rounded + 1e-9) ahead += 1;
    else if (final < rounded - 1e-9) behind += 1;
    else same += 1;

    if (toBucket(final) === target) bucketSame += 1;
  }

  const total = ahead + same + behind;
  if (!total) return null;

  return {
    score: rounded,
    bucket: target,
    rangeLabel: formatBucketRange(target),
    total,
    ahead,
    same,
    behind,
    bucketSame,
    firstRank: ahead + 1,
    lastRank: ahead + same,
    percentile: ((behind + same) / total) * 100,
  };
}

export function searchPismCandidates(records, query, limit = 8) {
  const needle = normalizeText(query).trim();
  if (!needle) return [];

  const matches = [];
  for (const record of records || []) {
    const haystack = `${record.id} ${record.name}`;
    if (!normalizeText(haystack).includes(needle)) continue;
    matches.push(record);
    if (matches.length >= limit) break;
  }
  return matches;
}

export function formatRankRange(position) {
  if (!position) return '—';
  if (position.same <= 1 || position.firstRank === position.lastRank) {
    return `${position.firstRank}º`;
  }
  return `${position.firstRank}º–${position.lastRank}º`;
}
