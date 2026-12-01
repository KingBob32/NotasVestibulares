'use client';

import { useRef } from 'react';
import { EXAMS, EXAM_ORDER } from '@/lib/exams';

export default function TabBar({ activeExam, onChange, counts }) {
  const refs = useRef({});

  const handleKeyDown = (event, index) => {
    if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
    event.preventDefault();

    let nextIndex = index;
    if (event.key === 'ArrowLeft') {
      nextIndex = (index - 1 + EXAM_ORDER.length) % EXAM_ORDER.length;
    } else if (event.key === 'ArrowRight') {
      nextIndex = (index + 1) % EXAM_ORDER.length;
    } else if (event.key === 'Home') {
      nextIndex = 0;
    } else if (event.key === 'End') {
      nextIndex = EXAM_ORDER.length - 1;
    }

    const nextId = EXAM_ORDER[nextIndex];
    onChange(nextId);
    requestAnimationFrame(() => refs.current[nextId]?.focus());
  };

  return (
    <nav className="tabs-wrap" aria-label="Vestibulares">
      <div className="tabs" role="tablist" aria-label="Selecione o vestibular">
        {EXAM_ORDER.map((examId, index) => {
          const config = EXAMS[examId];
          const isActive = activeExam === examId;

          return (
            <button
              key={examId}
              ref={(node) => {
                refs.current[examId] = node;
              }}
              type="button"
              role="tab"
              id={`tab-${examId}`}
              aria-selected={isActive}
              aria-controls={`panel-${examId}`}
              tabIndex={isActive ? 0 : -1}
              className="tab"
              style={{ '--tab-accent': config.accent }}
              onClick={() => onChange(examId)}
              onKeyDown={(event) => handleKeyDown(event, index)}
            >
              <span className="tab-dot" />
              <span className="tab-text">
                <span className="tab-name">{config.name}</span>
                <span className="tab-inst">{config.institution}</span>
              </span>
              <span className="tab-count">{counts?.[examId] ?? 0}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
