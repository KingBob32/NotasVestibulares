'use client';

import { formatNumber } from '@/lib/format';

export default function AheadList({
  items,
  title = 'Quem está na frente',
  description,
}) {
  if (!items?.length) return null;

  return (
    <section className="phase-ahead" aria-label={title}>
      <div className="phase-ahead-head">
        <h4 className="phase-ahead-title">{title}</h4>
        <span className="pill pill-soft">
          {formatNumber(items.length, 0)}{' '}
          {items.length === 1 ? 'candidato' : 'candidatos'}
        </span>
      </div>

      {description && <p className="phase-ahead-desc">{description}</p>}

      <ol className="phase-ahead-list">
        {items.map((item) => (
          <li key={item.key} className="phase-ahead-item">
            <span className="phase-ahead-rank">{item.rank}º</span>
            <span className="phase-ahead-body">
              <span className="phase-ahead-name">{item.name}</span>
              {item.meta && <span className="phase-ahead-meta">{item.meta}</span>}
            </span>
          </li>
        ))}
      </ol>
    </section>
  );
}
