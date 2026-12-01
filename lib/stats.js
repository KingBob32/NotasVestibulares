export function quantileSorted(sorted, q) {
  if (!sorted.length) return null;
  const position = (sorted.length - 1) * q;
  const base = Math.floor(position);
  const rest = position - base;
  const next = sorted[base + 1];
  return next !== undefined ? sorted[base] + rest * (next - sorted[base]) : sorted[base];
}

export function summarize(values) {
  const numbers = (values || [])
    .filter((value) => Number.isFinite(value))
    .sort((a, b) => a - b);

  if (!numbers.length) return null;

  const count = numbers.length;
  const mean = numbers.reduce((total, value) => total + value, 0) / count;
  const variance =
    numbers.reduce((total, value) => total + (value - mean) ** 2, 0) / count;

  return {
    count,
    mean,
    median: quantileSorted(numbers, 0.5),
    min: numbers[0],
    max: numbers[count - 1],
    p25: quantileSorted(numbers, 0.25),
    p75: quantileSorted(numbers, 0.75),
    p90: quantileSorted(numbers, 0.9),
    sd: Math.sqrt(variance),
  };
}

export function histogram(values, min, max, bins = 10) {
  const numbers = (values || []).filter((value) => Number.isFinite(value));
  if (!numbers.length || !(max > min) || bins < 1) return [];

  const width = (max - min) / bins;
  const buckets = Array.from({ length: bins }, (_, index) => ({
    from: min + index * width,
    to: min + (index + 1) * width,
    count: 0,
  }));

  for (const value of numbers) {
    let index = Math.floor((value - min) / width);
    if (index < 0) index = 0;
    if (index >= bins) index = bins - 1;
    buckets[index].count += 1;
  }

  return buckets;
}

export function percentileRank(values, score) {
  const numbers = (values || []).filter((value) => Number.isFinite(value));
  if (!numbers.length || !Number.isFinite(score)) return null;
  const below = numbers.filter((value) => value <= score).length;
  return (below / numbers.length) * 100;
}
