'use client';

import { useMemo, useState } from 'react';
import Icon from './Icons';
import Calculator from './Calculator';
import StatsSummary from './StatsSummary';
import DistributionChart from './DistributionChart';
import {
  buildComputedRecords,
  countByYear,
  filterRecords,
  getCourseOptions,
  getYearOptions,
} from '@/lib/records';

export default function GenericExamPanel({
  config,
  data,
  userValues,
  onUserValuesChange,
  bounds,
  onBoundsChange,
}) {
  const [year, setYear] = useState('all');
  const [course, setCourse] = useState('all');

  const records = useMemo(() => data?.records || [], [data]);
  const computedRecords = useMemo(
    () => buildComputedRecords(config, records, { bounds }),
    [config, records, bounds],
  );
  const years = useMemo(() => getYearOptions(computedRecords), [computedRecords]);
  const yearCounts = useMemo(() => countByYear(computedRecords), [computedRecords]);
  const courses = useMemo(() => getCourseOptions(computedRecords), [computedRecords]);
  const filtered = useMemo(
    () => filterRecords(computedRecords, { year, course }),
    [computedRecords, year, course],
  );

  const userComputed = config.compute(userValues, { bounds });
  const userFinal = userComputed.complete ? userComputed.total : null;

  return (
    <div
      id={`panel-${config.id}`}
      role="tabpanel"
      aria-labelledby={`tab-${config.id}`}
      className="exam-panel"
      style={{ '--exam-accent': config.accent }}
    >
      <div className="exam-intro">
        <div>
          <div className="eyebrow">
            {config.institution} • {config.years}
          </div>
          <h2 className="exam-title">{config.name}</h2>
          <p className="exam-description">{config.description}</p>
        </div>
        <div className="exam-meta">
          <span className="pill">
            {config.scale.max} {config.scale.unit}
          </span>
          <span className="pill">{records.length} registros</span>
        </div>
      </div>

      {records.length === 0 && (
        <div className="banner banner-demo">
          <Icon name="info" size={16} />
          <div>
            <strong>Sem base de dados.</strong>{' '}
            {data?.meta?.note ||
              'Você ainda não tem informações deste vestibular. A calculadora continua disponível.'}
          </div>
        </div>
      )}

      {records.length > 0 && (
        <div className="filter-bar">
          <div className="filter-group">
            <span className="filter-label">Ano</span>
            <div className="chips">
              <button
                type="button"
                className={`chip${year === 'all' ? ' is-active' : ''}`}
                onClick={() => setYear('all')}
              >
                Todos <span>{records.length}</span>
              </button>
              {years.map((yearOption) => (
                <button
                  key={yearOption}
                  type="button"
                  className={`chip${Number(year) === yearOption ? ' is-active' : ''}`}
                  onClick={() => setYear(yearOption)}
                >
                  {yearOption} <span>{yearCounts.get(yearOption) || 0}</span>
                </button>
              ))}
            </div>
          </div>

          {courses.length > 0 && (
            <label className="filter-select">
              <span className="filter-label">Curso</span>
              <select value={course} onChange={(event) => setCourse(event.target.value)}>
                <option value="all">Todos os cursos</option>
                {courses.map((courseOption) => (
                  <option key={courseOption} value={courseOption}>
                    {courseOption}
                  </option>
                ))}
              </select>
            </label>
          )}

          <div className="filter-summary">
            {filtered.length} de {records.length} registros
          </div>
        </div>
      )}

      <div className="main-grid">
        <Calculator
          config={config}
          values={userValues}
          onChange={onUserValuesChange}
          bounds={bounds}
          onBoundsChange={onBoundsChange}
          records={filtered}
        />
        <StatsSummary config={config} records={filtered} userFinal={userFinal} />
      </div>

      <DistributionChart config={config} records={filtered} />
    </div>
  );
}
