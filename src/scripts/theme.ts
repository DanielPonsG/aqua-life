/**
 * Gestión de tema Claro / Oscuro para AquaLife (cero FOUC + compatible con `<ClientRouter />`).
 *
 * - Respeta `prefers-color-scheme` en la primera visita cuando no hay preferencia manual guardada.
 * - Persiste la elección manual en `localStorage` (`aqualife:theme`).
 * - Copia `data-theme` al nuevo documento durante `astro:before-swap` para evitar destellos.
 * - Sincroniza `<meta name="theme-color">` y los atributos accesibles de todos los botones toggle.
 */
export type Theme = 'light' | 'dark';

const STORAGE_KEY = 'aqualife:theme';
let globalBound = false;

export function getStoredTheme(): Theme | null {
  try {
    const val = localStorage.getItem(STORAGE_KEY);
    return val === 'dark' || val === 'light' ? val : null;
  } catch {
    return null;
  }
}

export function resolveTheme(): Theme {
  const stored = getStoredTheme();
  if (stored) return stored;
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

export function applyTheme(theme: Theme, doc: Document = document): void {
  const root = doc.documentElement;
  root.dataset.theme = theme;
  root.style.colorScheme = theme;

  const meta = doc.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
  if (meta) {
    const darkHero = doc.body?.dataset.darkHero === 'true';
    meta.content = theme === 'dark' || darkHero ? '#061D2F' : '#FFFFFF';
  }

  doc.querySelectorAll<HTMLButtonElement>('[data-theme-toggle]').forEach((btn) => {
    const isDark = theme === 'dark';
    btn.setAttribute('aria-pressed', String(isDark));
    const label = isDark ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro';
    btn.setAttribute('aria-label', label);
    btn.title = label;
  });
}

export function toggleTheme(): Theme {
  const current = document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light';
  const next: Theme = current === 'dark' ? 'light' : 'dark';
  try {
    localStorage.setItem(STORAGE_KEY, next);
  } catch {
    // Modo privado o almacenamiento bloqueado: aplica solo en memoria.
  }
  applyTheme(next);
  return next;
}

function bindGlobalThemeHooks(): void {
  if (globalBound) return;
  globalBound = true;

  // Preservar `data-theme` antes de que ClientRouter intercambie el <html>.
  document.addEventListener('astro:before-swap', (rawEvent) => {
    const event = rawEvent as Event & { newDocument?: Document };
    if (event.newDocument) {
      applyTheme(resolveTheme(), event.newDocument);
    }
  });

  // Si el usuario no eligió un tema manual, seguir los cambios del sistema en vivo.
  const mq = window.matchMedia('(prefers-color-scheme: dark)');
  const onSystemChange = (event: MediaQueryListEvent) => {
    if (!getStoredTheme()) applyTheme(event.matches ? 'dark' : 'light');
  };
  mq.addEventListener('change', onSystemChange);
}

/** Enlaza todos los botones `[data-theme-toggle]` de la página actual y devuelve su teardown. */
export function initThemeToggle(): () => void {
  bindGlobalThemeHooks();
  applyTheme(resolveTheme());

  const buttons = Array.from(document.querySelectorAll<HTMLButtonElement>('[data-theme-toggle]'));
  const onClick = () => {
    toggleTheme();
  };
  buttons.forEach((btn) => btn.addEventListener('click', onClick));

  return () => {
    buttons.forEach((btn) => btn.removeEventListener('click', onClick));
  };
}
