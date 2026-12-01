import { summarize } from './stats';

/** Nota final da 1ª etapa (RFP1): 0 a 25, em passos de 0,5. */
export const PASES_FINAL_MAX = 25;
export const PASES_STEP = 0.5;
export const PASES_BUCKETS = Math.round(PASES_FINAL_MAX / PASES_STEP) + 1;

/** Nota bruta da prova de conhecimentos: 0 a 50 (RFP1 × 2). */
export const PASES_RAW_MAX = PASES_FINAL_MAX * 2;

function toBucket(value) {
  const number = Number(value);
  if (!Number.isFinite(number)) return null;
  return Math.max(
    0,
    Math.min(PASES_BUCKETS - 1, Math.round(number / PASES_STEP)),
  );
}

function bucketScore(bucket) {
  return bucket * PASES_STEP;
}

function normalizeText(value) {
  return String(value ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

export function buildPasesDistribution(records) {
  const list = Array.isArray(records) ? records : [];
  const counts = Array.from({ length: PASES_BUCKETS }, () => 0);
  const scores = [];
  let subJudice = 0;

  for (const record of list) {
    const bucket = toBucket(record?.final);
    if (bucket === null) continue;
    counts[bucket] += 1;
    scores.push(bucketScore(bucket));
    if (record?.subJudice) subJudice += 1;
  }

  const total = scores.length;
  let cumulative = 0;
  const rows = counts.map((count, bucket) => {
    cumulative += count;
    const ahead = total - cumulative;
    const score = bucketScore(bucket);
    return {
      bucket,
      score,
      raw: score * 2,
      count,
      percent: total ? (count / total) * 100 : 0,
      cumulative,
      cumulativePercent: total ? (cumulative / total) * 100 : 0,
      firstRank: ahead + 1,
      lastRank: ahead + count,
      ahead,
    };
  });

  const summary = summarize(scores);
  const mode = rows.reduce(
    (best, row) => (row.count > best.count ? row : best),
    rows[0],
  );

  return {
    total,
    regular: total - subJudice,
    subJudice,
    summary,
    mode,
    rows,
  };
}

export function getPasesPosition(records, score) {
  const target = toBucket(score);
  if (target === null) return null;

  let ahead = 0;
  let same = 0;
  let behind = 0;

  for (const record of records || []) {
    const bucket = toBucket(record?.final);
    if (bucket === null) continue;
    if (bucket > target) ahead += 1;
    else if (bucket < target) behind += 1;
    else same += 1;
  }

  const total = ahead + same + behind;
  if (!total) return null;

  return {
    score: bucketScore(target),
    total,
    ahead,
    same,
    behind,
    firstRank: ahead + 1,
    lastRank: ahead + same,
    percentile: ((behind + same) / total) * 100,
  };
}

export function searchPasesCandidates(records, query, limit = 8) {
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
