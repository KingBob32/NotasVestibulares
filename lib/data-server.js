import fs from 'node:fs/promises';
import path from 'node:path';
import { EXAM_ORDER } from './exams';

const DATA_DIR = path.join(process.cwd(), 'data');

function normalizeDataset(examId, parsed) {
  return {
    exam: examId,
    meta: parsed?.meta && typeof parsed.meta === 'object' ? parsed.meta : {},
    records: Array.isArray(parsed?.records) ? parsed.records : [],
  };
}

export async function readExamData(examId) {
  try {
    const text = await fs.readFile(path.join(DATA_DIR, `${examId}.json`), 'utf8');
    return normalizeDataset(examId, JSON.parse(text));
  } catch (error) {
    if (error.code !== 'ENOENT') {
      console.error(`Não foi possível ler data/${examId}.json:`, error);
    }
    return { exam: examId, meta: {}, records: [] };
  }
}

export async function readPasesPhaseOne() {
  try {
    const text = await fs.readFile(
      path.join(DATA_DIR, 'pases-fase1.json'),
      'utf8',
    );
    const parsed = JSON.parse(text);
    return {
      exam: 'pases',
      phase: 1,
      meta: parsed?.meta && typeof parsed.meta === 'object' ? parsed.meta : {},
      records: Array.isArray(parsed?.records) ? parsed.records : [],
    };
  } catch (error) {
    if (error.code !== 'ENOENT') {
      console.error('Não foi possível ler data/pases-fase1.json:', error);
    }
    return { exam: 'pases', phase: 1, meta: {}, records: [] };
  }
}

export async function readAllData() {
  const entries = await Promise.all(
    EXAM_ORDER.filter((examId) => examId !== 'pases').map(async (examId) => [
      examId,
      await readExamData(examId),
    ]),
  );
  return Object.fromEntries(entries);
}
