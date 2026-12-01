import { summarize } from './stats';

/** Nota total do Seriado UFMG: 0 a 100. */
export const SERIADO_MAX = 100;
/** O gráfico e a posição agrupam as notas em faixas de 1 ponto. */
export const SERIADO_STEP = 1;
export const SERIADO_BUCKETS = SERIADO_MAX + 1;

function toBucket(value) {
  const number = Number(value);
  if (!Number.isFinite(number)) return null;
  return Math.max(0, Math.min(SERIADO_MAX, Math.floor(number + 1e-9)));
}

export function formatBucketRange(bucket) {
  if (bucket >= SERIADO_MAX) return '100';
  return `${bucket},0–${bucket},9`;
}

function normalizeText(value) {
  return String(value ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

export function buildSeriadoDistribution(records, { includeZero = false } = {}) {
  const list = Array.isArray(records) ? records : [];
  const counts = Array.from({ length: SERIADO_BUCKETS }, () => 0);
  const objectiveSums = Array.from({ length: SERIADO_BUCKETS }, () => 0);
  const discursiveSums = Array.from({ length: SERIADO_BUCKETS }, () => 0);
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
    objectiveSums[bucket] += Number(record?.objective) || 0;
    discursiveSums[bucket] += Number(record?.discursive) || 0;
    values.push(final);
  }

  const total = values.length;
  let cumulative = 0;
  const rows = counts.map((count, bucket) => {
    cumulative += count;
    const ahead = total - cumulative;
    return {
      bucket,
      score: bucket,
      rangeLabel: formatBucketRange(bucket),
      count,
      percent: total ? (count / total) * 100 : 0,
      cumulative,
      cumulativePercent: total ? (cumulative / total) * 100 : 0,
      firstRank: ahead + 1,
      lastRank: ahead + count,
      ahead,
      objectiveAvg: count ? objectiveSums[bucket] / count : null,
      discursiveAvg: count ? discursiveSums[bucket] / count : null,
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

export function getSeriadoPosition(records, score, { includeZero = false } = {}) {
  const target = toBucket(score);
  if (target === null) return null;

  const exact = Math.round(Number(score) * 100) / 100;
  let ahead = 0;
  let same = 0;
  let behind = 0;
  let bucketSame = 0;

  for (const record of records || []) {
    const final = Number(record?.final);
    if (!Number.isFinite(final)) continue;
    if (final === 0 && !includeZero) continue;

    if (final > exact + 1e-9) ahead += 1;
    else if (final < exact - 1e-9) behind += 1;
    else same += 1;

    if (toBucket(final) === target) bucketSame += 1;
  }

  const total = ahead + same + behind;
  if (!total) return null;

  return {
    score: exact,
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

export function searchSeriadoCandidates(records, query, limit = 8) {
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
