export const STORAGE_KEYS = {
  theme: 'vestibulares:theme',
  userValues: 'vestibulares:user-values:v1',
  enemBounds: 'vestibulares:enem-bounds:v1',
  activeExam: 'vestibulares:active-exam:v1',
};

export function readStorage(key, fallback) {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

export function writeStorage(key, value) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // localStorage pode estar indisponível ou cheio; o app continua funcionando na sessão.
  }
}

export function readPlainStorage(key, fallback) {
  if (typeof window === 'undefined') return fallback;
  try {
    return window.localStorage.getItem(key) || fallback;
  } catch {
    return fallback;
  }
}

export function writePlainStorage(key, value) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // Ignora falhas de armazenamento local.
  }
}
