import { getExam, getFieldMap, toNumber } from './exams';

const FIXED_YEARS = [2025, 2026, 2027];

export function buildComputedRecords(config, records, options = {}) {
  return (records || []).map((record) => {
    const values =
      record.values && typeof record.values === 'object' && !Array.isArray(record.values)
        ? record.values
        : {};
    const computed = config.compute(values, options);
    const storedFinal = toNumber(record.final);
    const final = storedFinal !== null ? storedFinal : computed.complete ? computed.total : null;

    return {
      ...record,
      values,
      computed,
      final,
      normalized: final === null ? null : config.normalize(final),
    };
  });
}

export function filterRecords(records, { year = 'all', course = 'all' } = {}) {
  return (records || []).filter((record) => {
    const yearMatches = year === 'all' || Number(record.year) === Number(year);
    const recordCourse = (record.course || '').trim() || 'Não informado';
    const courseMatches = course === 'all' || recordCourse === course;
    return yearMatches && courseMatches;
  });
}

export function getYearOptions(records) {
  const years = new Set(FIXED_YEARS);
  for (const record of records || []) {
    const year = Number(record.year);
    if (Number.isFinite(year)) years.add(year);
  }
  return [...years].sort((a, b) => a - b);
}

export function getCourseOptions(records) {
  const courses = new Set();
  for (const record of records || []) {
    courses.add((record.course || '').trim() || 'Não informado');
  }
  return [...courses].sort((a, b) => a.localeCompare(b, 'pt-BR'));
}

export function countByYear(records) {
  const counts = new Map();
  for (const record of records || []) {
    const year = Number(record.year);
    if (Number.isFinite(year)) counts.set(year, (counts.get(year) || 0) + 1);
  }
  return counts;
}

export function getLatestYear(records, fallback = 2025) {
  const years = (records || [])
    .map((record) => Number(record.year))
    .filter((year) => Number.isFinite(year));
  return years.length ? Math.max(...years) : fallback;
}

export function makeId(examId, year) {
  const random = Math.random().toString(36).slice(2, 7);
  return `${examId}-${year || 'sem-ano'}-${Date.now().toString(36)}-${random}`;
}

export function normalizeImportedRecords(examId, raw) {
  const config = getExam(examId);
  if (!config) {
    return { records: [], errors: ['Vestibular inválido.'] };
  }

  const list = Array.isArray(raw)
    ? raw
    : Array.isArray(raw?.records)
      ? raw.records
      : null;

  if (!list) {
    return {
      records: [],
      errors: [
        'O JSON deve ser uma lista de registros ou um objeto com a chave "records".',
      ],
    };
  }

  const fieldMap = getFieldMap(examId);
  const errors = [];
  const records = [];
  const usedIds = new Set();

  list.forEach((item, index) => {
    const label = `Registro ${index + 1}`;

    if (!item || typeof item !== 'object' || Array.isArray(item)) {
      errors.push(`${label}: deve ser um objeto.`);
      return;
    }

    const year = toNumber(item.year);
    if (!Number.isInteger(year) || year < 2000 || year > 2100) {
      errors.push(`${label}: "year" precisa ser um ano válido (ex.: 2025).`);
      return;
    }

    const sourceValues =
      item.values && typeof item.values === 'object' && !Array.isArray(item.values)
        ? item.values
        : item.scores && typeof item.scores === 'object' && !Array.isArray(item.scores)
          ? item.scores
          : {};

    const values = {};
    let valuesError = false;

    for (const [key, field] of Object.entries(fieldMap)) {
      const rawValue = sourceValues[key] !== undefined ? sourceValues[key] : item[key];
      const number = toNumber(rawValue);
      if (number === null) continue;
      if (number < 0 || number > field.max) {
        errors.push(
          `${label}: "${key}" deve ficar entre 0 e ${field.max}.`,
        );
        valuesError = true;
        continue;
      }
      values[key] = number;
    }

    if (valuesError) return;

    const final = toNumber(item.final);
    if (final !== null && (final < 0 || final > config.scale.max)) {
      errors.push(
        `${label}: "final" deve ficar entre 0 e ${config.scale.max}.`,
      );
      return;
    }

    if (final === null && Object.keys(values).length === 0) {
      errors.push(
        `${label}: informe "final" ou pelo menos uma nota em "values".`,
      );
      return;
    }

    let id =
      typeof item.id === 'string' && item.id.trim()
        ? item.id.trim()
        : makeId(examId, year);
    const baseId = id;
    let suffix = 2;
    while (usedIds.has(id)) {
      id = `${baseId}-${suffix}`;
      suffix += 1;
    }
    usedIds.add(id);

    records.push({
      id,
      year,
      course:
        typeof item.course === 'string'
          ? item.course.trim() || null
          : item.course != null
            ? String(item.course)
            : null,
      values,
      final,
      source:
        typeof item.source === 'string'
          ? item.source.trim() || null
          : item.source != null
            ? String(item.source)
            : null,
      notes:
        typeof item.notes === 'string'
          ? item.notes.trim() || null
          : item.notes != null
            ? String(item.notes)
            : null,
    });
  });

  return { records, errors };
}
