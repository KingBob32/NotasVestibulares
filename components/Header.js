import Icon from './Icons';

export default function Header({ theme, onToggleTheme }) {
  const isDark = theme === 'dark';
  const label = isDark ? 'Ativar tema claro' : 'Ativar tema escuro';

  return (
    <header className="topbar">
      <div className="brand">
        <div className="brand-mark" aria-hidden="true">
          NV
        </div>
        <div>
          <h1 className="brand-title">Notas &amp; Vestibulares</h1>
          <p className="brand-subtitle">Painel comparativo • 2025–2027</p>
        </div>
      </div>

      <div className="topbar-actions">
        <span className="local-chip">
          <span className="status-dot" />
          100% local
        </span>
        <button
          type="button"
          className="icon-btn"
          onClick={onToggleTheme}
          aria-label={label}
          title={label}
        >
          {theme ? (
            <Icon name={isDark ? 'sun' : 'moon'} size={18} />
          ) : (
            <span className="icon-placeholder" />
          )}
        </button>
      </div>
    </header>
  );
}
