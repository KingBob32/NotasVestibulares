export const EXAM_ORDER = ['pism', 'pases', 'seriado', 'enem'];

export const DEFAULT_ENEM_BOUNDS = {
  cn: { min: 0, max: 1000 },
  ch: { min: 0, max: 1000 },
  lc: { min: 0, max: 1000 },
  mt: { min: 0, max: 1000 },
};

export const ENEM_AREA_FIELDS = [
  { key: 'cn', label: 'Ciências da Natureza', short: 'CN', max: 1000, step: 1, suffix: '/ 1.000' },
  { key: 'ch', label: 'Ciências Humanas', short: 'CH', max: 1000, step: 1, suffix: '/ 1.000' },
  { key: 'lc', label: 'Linguagens e Códigos', short: 'LC', max: 1000, step: 1, suffix: '/ 1.000' },
  { key: 'mt', label: 'Matemática', short: 'MT', max: 1000, step: 1, suffix: '/ 1.000' },
  { key: 'red', label: 'Redação', short: 'Red', max: 1000, step: 1, suffix: '/ 1.000' },
];

export function toNumber(value) {
  if (value === null || value === undefined || value === '') return null;
  const normalized =
    typeof value === 'string' ? value.trim().replace(/\s/g, '').replace(',', '.') : value;
  const number = typeof normalized === 'number' ? normalized : Number(normalized);
  return Number.isFinite(number) ? number : null;
}

export function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function sum(values) {
  return values.reduce((total, value) => total + value, 0);
}

function rangeWarning(items) {
  return items.some((item) => item.outOfRange)
    ? 'Alguns valores estavam fora do intervalo permitido e foram limitados para o cálculo.'
    : null;
}

/* ------------------------------------------------------------------ */
/* PISM                                                                */
/* ------------------------------------------------------------------ */

const PISM_STAGES = [
  {
    key: 'm1',
    label: 'Módulo 1',
    short: 'M1',
    max: 120,
    weight: 2,
    weightLabel: '×2',
    hint: '1º ano • vale 240',
    suffix: '/ 120',
    step: 0.1,
  },
  {
    key: 'm2',
    label: 'Módulo 2',
    short: 'M2',
    max: 120,
    weight: 3,
    weightLabel: '×3',
    hint: '2º ano • vale 360',
    suffix: '/ 120',
    step: 0.1,
  },
  {
    key: 'm3',
    label: 'Módulo 3',
    short: 'M3',
    max: 140,
    weight: 5,
    weightLabel: '×5',
    hint: '3º ano • vale 700',
    suffix: '/ 140',
    step: 0.1,
  },
];

function computePism(values = {}) {
  const breakdown = PISM_STAGES.map((stage) => {
    const raw = toNumber(values[stage.key]);
    const value = raw === null ? null : clamp(raw, 0, stage.max);
    const points = value === null ? null : value * stage.weight;
    return {
      key: stage.key,
      label: stage.label,
      short: stage.short,
      weightLabel: stage.weightLabel,
      value,
      max: stage.max,
      weight: stage.weight,
      points,
      maxPoints: stage.max * stage.weight,
      missing: value === null,
      outOfRange: raw !== null && (raw < 0 || raw > stage.max),
    };
  });

  const available = breakdown.filter((item) => item.points !== null);
  const total = available.length ? sum(available.map((item) => item.points)) : null;
  const complete = breakdown.every((item) => item.value !== null);
  const final = complete ? total : null;
  const warning = rangeWarning(breakdown);

  return {
    breakdown,
    total,
    final,
    complete,
    normalized: total === null ? null : (total / 1300) * 100,
    maxFinal: 1300,
    warnings: warning ? [warning] : [],
  };
}

/* ------------------------------------------------------------------ */
/* PASES                                                               */
/* ------------------------------------------------------------------ */

const PASES_OBJECTIVE_FIELDS = [
  {
    key: 'p1',
    label: '1ª etapa (RFP1)',
    short: 'RFP1',
    max: 25,
    step: 0.5,
    weightLabel: '25%',
    hint: '0 a 25 • nota final da etapa',
    suffix: '/ 25',
  },
  {
    key: 'p2',
    label: '2ª etapa (RFP2)',
    short: 'RFP2',
    max: 35,
    step: 0.5,
    weightLabel: '35%',
    hint: '0 a 35 • nota final da etapa',
    suffix: '/ 35',
  },
];

function meanEnem(values = {}) {
  const numbers = ENEM_AREA_FIELDS.map((field) => toNumber(values[field.key])).filter(
    (value) => value !== null,
  );
  return numbers.length ? sum(numbers) / numbers.length : null;
}

function computePases(values = {}, options = {}) {
  const bounds = options.bounds || DEFAULT_ENEM_BOUNDS;
  const warnings = [];

  const p1Raw = toNumber(values.p1);
  const p2Raw = toNumber(values.p2);
  const p1 = p1Raw === null ? null : clamp(p1Raw, 0, 25);
  const p2 = p2Raw === null ? null : clamp(p2Raw, 0, 35);

  const rfp1 = p1;
  const rfp2 = p2;

  let invalidBounds = false;
  const enemBreakdown = ENEM_AREA_FIELDS.map((field) => {
    const raw = toNumber(values[field.key]);
    const score = raw === null ? null : clamp(raw, 0, 1000);
    let converted = null;

    if (score !== null) {
      if (field.key === 'red') {
        converted = clamp(score / 10, 0, 100);
      } else {
        const min = toNumber(bounds?.[field.key]?.min) ?? 0;
        const max = toNumber(bounds?.[field.key]?.max) ?? 1000;
        if (max <= min) {
          invalidBounds = true;
          converted = 0;
        } else {
          converted = clamp(((score - min) / (max - min)) * 100, 0, 100);
        }
      }
    }

    return {
      ...field,
      score,
      converted,
      missing: score === null,
      outOfRange: raw !== null && (raw < 0 || raw > 1000),
    };
  });

  const convertedValues = enemBreakdown.map((item) => item.converted);
  const rfp3 =
    convertedValues.every((value) => value !== null)
      ? (sum(convertedValues) / 5) * 0.4
      : null;

  const parts = [rfp1, rfp2, rfp3];
  const available = parts.filter((value) => value !== null);
  const total = available.length ? sum(available) : null;
  const complete = parts.every((value) => value !== null);
  const final = complete ? total : null;

  if (rangeWarning(enemBreakdown) || (p1Raw !== null && (p1Raw < 0 || p1Raw > 25)) || (p2Raw !== null && (p2Raw < 0 || p2Raw > 35))) {
    warnings.push('Alguns valores estavam fora do intervalo permitido e foram limitados para o cálculo.');
  }
  if (invalidBounds) {
    warnings.push('Os parâmetros mín/máx do ENEM estão inválidos. A conversão da área afetada usou 0.');
  }

  return {
    breakdown: [
      {
        key: 'rfp1',
        label: '1ª etapa',
        weightLabel: '25%',
        points: rfp1,
        maxPoints: 25,
        value: p1,
        max: 25,
        missing: p1 === null,
      },
      {
        key: 'rfp2',
        label: '2ª etapa',
        weightLabel: '35%',
        points: rfp2,
        maxPoints: 35,
        value: p2,
        max: 35,
        missing: p2 === null,
      },
      {
        key: 'rfp3',
        label: '3ª etapa (ENEM)',
        weightLabel: '40%',
        points: rfp3,
        maxPoints: 40,
        value: null,
        max: null,
        missing: rfp3 === null,
      },
    ],
    enemBreakdown,
    rfp1,
    rfp2,
    rfp3,
    total,
    final,
    complete,
    normalized: total,
    maxFinal: 100,
    eliminated: complete && total < 30,
    warnings,
  };
}

/* ------------------------------------------------------------------ */
/* Seriado UFMG                                                        */
/* ------------------------------------------------------------------ */

const SERIADO_STAGES = [
  {
    key: 'e1',
    label: '1ª etapa',
    short: 'E1',
    max: 100,
    weight: 0.2,
    weightLabel: '20%',
    hint: '1º ano',
    suffix: '/ 100',
    step: 0.1,
  },
  {
    key: 'e2',
    label: '2ª etapa',
    short: 'E2',
    max: 100,
    weight: 0.25,
    weightLabel: '25%',
    hint: '2º ano',
    suffix: '/ 100',
    step: 0.1,
  },
  {
    key: 'd1',
    label: '3ª etapa — 1º dia',
    short: 'D1',
    max: 100,
    weight: 0.25,
    weightLabel: '25%',
    hint: '3º ano • 1º dia',
    suffix: '/ 100',
    step: 0.1,
  },
  {
    key: 'd2',
    label: '3ª etapa — 2º dia',
    short: 'D2',
    max: 100,
    weight: 0.3,
    weightLabel: '30%',
    hint: '3º ano • 2º dia',
    suffix: '/ 100',
    step: 0.1,
  },
];

function computeSeriado(values = {}) {
  const breakdown = SERIADO_STAGES.map((stage) => {
    const raw = toNumber(values[stage.key]);
    const value = raw === null ? null : clamp(raw, 0, 100);
    const points = value === null ? null : value * stage.weight;
    return {
      key: stage.key,
      label: stage.label,
      short: stage.short,
      weightLabel: stage.weightLabel,
      value,
      max: 100,
      weight: stage.weight,
      points,
      maxPoints: 100 * stage.weight,
      missing: value === null,
      outOfRange: raw !== null && (raw < 0 || raw > 100),
    };
  });

  const available = breakdown.filter((item) => item.points !== null);
  const total = available.length ? sum(available.map((item) => item.points)) : null;
  const complete = breakdown.every((item) => item.value !== null);
  const final = complete ? total : null;
  const warning = rangeWarning(breakdown);

  return {
    breakdown,
    total,
    final,
    complete,
    normalized: total,
    maxFinal: 100,
    warnings: warning ? [warning] : [],
  };
}

/* ------------------------------------------------------------------ */
/* ENEM                                                                */
/* ------------------------------------------------------------------ */

function computeEnem(values = {}) {
  const breakdown = ENEM_AREA_FIELDS.map((field) => {
    const raw = toNumber(values[field.key]);
    const value = raw === null ? null : clamp(raw, 0, 1000);
    return {
      key: field.key,
      label: field.label,
      short: field.short,
      weightLabel: '20%',
      value,
      max: 1000,
      weight: 0.2,
      points: value === null ? null : value * 0.2,
      maxPoints: 200,
      missing: value === null,
      outOfRange: raw !== null && (raw < 0 || raw > 1000),
    };
  });

  const available = breakdown.filter((item) => item.value !== null);
  const total = available.length
    ? sum(available.map((item) => item.value)) / available.length
    : null;
  const complete = breakdown.every((item) => item.value !== null);
  const final = complete ? total : null;
  const warning = rangeWarning(breakdown);

  return {
    breakdown,
    total,
    final,
    complete,
    normalized: total === null ? null : total / 10,
    maxFinal: 1000,
    warnings: warning ? [warning] : [],
  };
}

/* ------------------------------------------------------------------ */
/* Configurações                                                       */
/* ------------------------------------------------------------------ */

export const EXAMS = {
  pism: {
    id: 'pism',
    name: 'PISM',
    fullName: 'Programa de Ingresso Seletivo Misto da UFJF',
    institution: 'UFJF',
    years: '2025–2027',
    accent: 'var(--pism)',
    description:
      'Três módulos anuais. A nota final é a soma ponderada das provas do 1º, 2º e 3º ano; o Módulo I publicado vai de 0 a 240.',
    scale: { max: 1300, unit: 'pontos', shortUnit: 'pts', decimals: 1 },
    histogramBins: 13,
    groups: [
      {
        title: 'Notas por módulo',
        description: 'Informe os pontos da prova de cada módulo, sem multiplicar pelo peso.',
        fields: PISM_STAGES,
      },
    ],
    compute: computePism,
    normalize: (final) => (final / 1300) * 100,
    metrics: [
      { key: 'final', label: 'Nota final', short: 'Final', max: 1300, decimals: 1, get: (record) => record.final },
      ...PISM_STAGES.map((stage) => ({
        key: stage.key,
        label: stage.label,
        short: stage.short,
        max: stage.max,
        decimals: 1,
        get: (record) => toNumber(record.values?.[stage.key]),
      })),
    ],
    tableColumns: [
      ...PISM_STAGES.map((stage) => ({
        key: stage.key,
        label: stage.short,
        decimals: 1,
        get: (record) => toNumber(record.values?.[stage.key]),
      })),
      { key: 'final', label: 'Final', decimals: 1, strong: true, get: (record) => record.final },
    ],
    formulaNotes: [
      'Nota final = (Módulo 1 × 2) + (Módulo 2 × 3) + (Módulo 3 × 5).',
      'Máximos das provas: 120, 120 e 140 pontos.',
      'Total máximo: 240 + 360 + 700 = 1.300 pontos.',
    ],
  },

  pases: {
    id: 'pases',
    name: 'PASES',
    fullName: 'Programa de Avaliação Seriada da UFV',
    institution: 'UFV',
    years: '2025–2027',
    accent: 'var(--pases)',
    description:
      'Duas etapas valendo 25 e 35 pontos, e o ENEM como terceira etapa (40 pontos). O RFP final soma as três notas, de 0 a 100.',
    scale: { max: 100, unit: 'pontos RFP', shortUnit: 'RFP', decimals: 2 },
    histogramBins: 10,
    groups: [
      {
        title: '1ª e 2ª etapas (RFP)',
        description:
          'Informe a nota final de cada etapa (RFP1 e RFP2), como aparece no resultado oficial — não os acertos da prova.',
        fields: PASES_OBJECTIVE_FIELDS,
      },
      {
        title: '3ª etapa — ENEM 2027',
        description:
          'Notas por área (0 a 1.000). As áreas objetivas são normalizadas pelo mín/máx do INEP e a redação é dividida por 10.',
        fields: ENEM_AREA_FIELDS.map((field) => ({
          ...field,
          label: field.label,
          hint: '0 a 1.000',
        })),
      },
    ],
    compute: computePases,
    normalize: (final) => final,
    metrics: [
      { key: 'final', label: 'RFP final', short: 'RFP', max: 100, decimals: 2, get: (record) => record.final },
      { key: 'rfp1', label: '1ª etapa (RFP1)', short: 'RFP1', max: 25, decimals: 2, get: (record) => record.computed?.rfp1 },
      { key: 'rfp2', label: '2ª etapa (RFP2)', short: 'RFP2', max: 35, decimals: 2, get: (record) => record.computed?.rfp2 },
      { key: 'rfp3', label: '3ª etapa (RFP3)', short: 'RFP3', max: 40, decimals: 2, get: (record) => record.computed?.rfp3 },
    ],
    tableColumns: [
      { key: 'p1', label: 'RFP1', decimals: 1, get: (record) => toNumber(record.values?.p1) },
      { key: 'p2', label: 'RFP2', decimals: 1, get: (record) => toNumber(record.values?.p2) },
      { key: 'enem', label: 'Média ENEM', decimals: 0, get: (record) => meanEnem(record.values) },
      { key: 'final', label: 'RFP', decimals: 2, strong: true, get: (record) => record.final },
    ],
    formulaNotes: [
      'RFP1 é a nota final da 1ª etapa (0 a 25). No PDF, é a segunda nota: nota da prova × 0,5.',
      'RFP2 é a nota final da 2ª etapa (0 a 35).',
      'RFP3 = (média das 5 notas convertidas do ENEM) × 0,40.',
      'RFP = RFP1 + RFP2 + RFP3. RFP inferior a 30 elimina o participante.',
      'Cada área objetiva do ENEM é convertida para 0–100 por (nota − mín) ÷ (máx − mín) × 100. A redação é nota ÷ 10.',
    ],
    finalHint:
      'A nota oficial do RFP pode ser informada manualmente. Se ficar em branco, o app calcula a partir das etapas.',
  },

  seriado: {
    id: 'seriado',
    name: 'Seriado UFMG',
    fullName: 'Processo Seletivo de Avaliação Seriada da UFMG',
    institution: 'UFMG',
    years: '2025–2027',
    accent: 'var(--seriado)',
    description:
      'Três etapas, com a 3ª etapa dividida em dois dias de prova. A nota final vai de 0 a 100.',
    scale: { max: 100, unit: 'pontos', shortUnit: 'pts', decimals: 2 },
    histogramBins: 10,
    groups: [
      {
        title: 'Notas por etapa',
        description: 'Cada parcela é avaliada de 0 a 100 pontos.',
        fields: SERIADO_STAGES,
      },
    ],
    compute: computeSeriado,
    normalize: (final) => final,
    metrics: [
      { key: 'final', label: 'Nota final', short: 'Final', max: 100, decimals: 2, get: (record) => record.final },
      ...SERIADO_STAGES.map((stage) => ({
        key: stage.key,
        label: stage.label,
        short: stage.short,
        max: 100,
        decimals: 2,
        get: (record) => toNumber(record.values?.[stage.key]),
      })),
    ],
    tableColumns: [
      ...SERIADO_STAGES.map((stage) => ({
        key: stage.key,
        label: stage.short,
        decimals: 1,
        get: (record) => toNumber(record.values?.[stage.key]),
      })),
      { key: 'final', label: 'Final', decimals: 2, strong: true, get: (record) => record.final },
    ],
    formulaNotes: [
      'Nota final = 0,20 × E1 + 0,25 × E2 + 0,25 × D1 + 0,30 × D2.',
      'E1 e E2 são as notas da 1ª e 2ª etapas.',
      'D1 e D2 são as notas do 1º e do 2º dia de provas da 3ª etapa.',
      'Cada parcela vale de 0 a 100 pontos; a nota final também fica entre 0 e 100.',
    ],
  },

  enem: {
    id: 'enem',
    name: 'ENEM',
    fullName: 'Exame Nacional do Ensino Médio',
    institution: 'INEP',
    years: '2025–2027',
    accent: 'var(--enem)',
    description:
      'Média simples das cinco notas: quatro áreas objetivas e a redação. Escala de 0 a 1.000.',
    scale: { max: 1000, unit: 'pontos', shortUnit: 'pts', decimals: 1 },
    histogramBins: 10,
    groups: [
      {
        title: 'Notas por área',
        description: 'A nota final do ENEM usada aqui é a média simples das cinco notas.',
        fields: ENEM_AREA_FIELDS,
      },
    ],
    compute: computeEnem,
    normalize: (final) => final / 10,
    metrics: [
      { key: 'final', label: 'Média final', short: 'Média', max: 1000, decimals: 1, get: (record) => record.final },
      ...ENEM_AREA_FIELDS.map((field) => ({
        key: field.key,
        label: field.label,
        short: field.short,
        max: 1000,
        decimals: 1,
        get: (record) => toNumber(record.values?.[field.key]),
      })),
    ],
    tableColumns: [
      ...ENEM_AREA_FIELDS.map((field) => ({
        key: field.key,
        label: field.short,
        decimals: 0,
        get: (record) => toNumber(record.values?.[field.key]),
      })),
      { key: 'final', label: 'Média', decimals: 1, strong: true, get: (record) => record.final },
    ],
    formulaNotes: [
      'Média = (CN + CH + LC + MT + Redação) ÷ 5.',
      'Cada área vale de 0 a 1.000 pontos.',
      'A média final também fica entre 0 e 1.000.',
    ],
  },
};

export function getExam(examId) {
  return EXAMS[examId] || null;
}

export function getAllFieldKeys(examId) {
  const config = getExam(examId);
  if (!config) return [];
  return config.groups.flatMap((group) => group.fields.map((field) => field.key));
}

export function getFieldMap(examId) {
  const config = getExam(examId);
  if (!config) return {};
  return Object.fromEntries(
    config.groups.flatMap((group) =>
      group.fields.map((field) => [field.key, field]),
    ),
  );
}
