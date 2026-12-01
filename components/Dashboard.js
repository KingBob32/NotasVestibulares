'use client';

import { useEffect, useMemo, useState } from 'react';
import Header from './Header';
import TabBar from './TabBar';
import ComparisonStrip from './ComparisonStrip';
import ExamPanel from './ExamPanel';
import { DEFAULT_ENEM_BOUNDS, EXAMS, EXAM_ORDER, toNumber } from '@/lib/exams';
import {
  STORAGE_KEYS,
  readPlainStorage,
  readStorage,
  writePlainStorage,
  writeStorage,
} from '@/lib/storage';

function mergeBounds(base, saved) {
  const result = {};
  for (const key of Object.keys(base)) {
    result[key] = {
      min: toNumber(saved?.[key]?.min) ?? base[key].min,
      max: toNumber(saved?.[key]?.max) ?? base[key].max,
    };
  }
  return result;
}

export default function Dashboard({ initialData, pasesPhaseOne }) {
  const [activeExam, setActiveExam] = useState('pism');
  const dataByExam = initialData;
  const [userValues, setUserValues] = useState({});
  const [bounds, setBounds] = useState(DEFAULT_ENEM_BOUNDS);
  const [theme, setTheme] = useState(null);

  useEffect(() => {
    const savedValues = readStorage(STORAGE_KEYS.userValues, {});
    if (savedValues && typeof savedValues === 'object' && !Array.isArray(savedValues)) {
      setUserValues(savedValues);
    }

    const savedBounds = readStorage(STORAGE_KEYS.enemBounds, null);
    if (savedBounds && typeof savedBounds === 'object') {
      setBounds(mergeBounds(DEFAULT_ENEM_BOUNDS, savedBounds));
    }

    const savedExam = readPlainStorage(STORAGE_KEYS.activeExam, 'pism');
    if (EXAMS[savedExam]) setActiveExam(savedExam);

    setTheme(document.documentElement.dataset.theme || 'dark');
  }, []);

  const updateUserValues = (examId, values) => {
    setUserValues((previous) => {
      const next = { ...previous, [examId]: values };
      writeStorage(STORAGE_KEYS.userValues, next);
      return next;
    });
  };

  const updateBounds = (nextBounds) => {
    setBounds(nextBounds);
    writeStorage(STORAGE_KEYS.enemBounds, nextBounds);
  };

  const changeExam = (examId) => {
    setActiveExam(examId);
    writePlainStorage(STORAGE_KEYS.activeExam, examId);
  };

  const toggleTheme = () => {
    const next = theme === 'dark' ? 'light' : 'dark';
    setTheme(next);
    document.documentElement.dataset.theme = next;
    writePlainStorage(STORAGE_KEYS.theme, next);
  };

  const comparison = useMemo(
    () =>
      EXAM_ORDER.map((examId) => {
        const config = EXAMS[examId];
        const values = userValues[examId] || {};
        const computed = config.compute(values, { bounds });
        const complete = computed.complete;
        const final = complete ? computed.total : null;
        return {
          id: examId,
          config,
          final,
          normalized: final === null ? null : config.normalize(final),
          complete,
        };
      }),
    [userValues, bounds],
  );

  const counts = useMemo(
    () =>
      Object.fromEntries(
        EXAM_ORDER.map((examId) => [
          examId,
          examId === 'pases'
            ? pasesPhaseOne?.records?.length || 0
            : dataByExam?.[examId]?.records?.length || 0,
        ]),
      ),
    [dataByExam, pasesPhaseOne],
  );

  const activeConfig = EXAMS[activeExam];
  const activeData = dataByExam?.[activeExam] || { meta: {}, records: [] };

  return (
    <div className="app-shell">
      <Header theme={theme} onToggleTheme={toggleTheme} />

      <ComparisonStrip
        items={comparison}
        activeExam={activeExam}
        onSelect={changeExam}
      />

      <TabBar activeExam={activeExam} onChange={changeExam} counts={counts} />

      <main className="main-content">
        <ExamPanel
          key={activeExam}
          config={activeConfig}
          data={activeData}
          userValues={userValues[activeExam] || {}}
          onUserValuesChange={(values) => updateUserValues(activeExam, values)}
          bounds={bounds}
          onBoundsChange={updateBounds}
          phaseOne={pasesPhaseOne}
        />
      </main>

      <footer className="footer">
        <span>
          <strong>Dados locais.</strong> Suas notas ficam no navegador; as bases
          do PISM, PASES e Seriado vêm dos resultados oficiais em{' '}
          <code>data/pism.json</code>, <code>data/pases-fase1.json</code> e{' '}
          <code>data/seriado.json</code>.
        </span>
        <span>PISM · PASES · Seriado UFMG · ENEM</span>
      </footer>
    </div>
  );
}
