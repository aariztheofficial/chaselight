export type Theme = 'dark' | 'light';

export function getTheme(): Theme {
  try {
    return localStorage.getItem('cl-theme') === 'light' ? 'light' : 'dark';
  } catch {
    return 'dark';
  }
}

export function setTheme(theme: Theme): void {
  document.documentElement.dataset.theme = theme;
  try {
    localStorage.setItem('cl-theme', theme);
  } catch {
    // Private browsing can block storage. The theme still applies until the page closes.
  }
}
