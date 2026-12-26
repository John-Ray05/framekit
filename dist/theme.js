'use strict';

// Apply the palette before the stylesheet paints, including in the offline build.
(() => {
  const key = 'framekit.theme';
  const system = matchMedia('(prefers-color-scheme: dark)');
  const valid = value => value === 'light' || value === 'dark';
  let choice;
  try { choice = localStorage.getItem(key); } catch { /* Storage may be disabled. */ }

  function render() {
    const dark = valid(choice) ? choice === 'dark' : system.matches;
    document.documentElement.dataset.theme = dark ? 'dark' : 'light';
    document.querySelector('meta[name="theme-color"]').content = dark ? '#132321' : '#ffffff';
    const toggle = document.getElementById('themeToggle');
    if (toggle) {
      toggle.setAttribute('aria-checked', String(dark));
      toggle.title = dark ? 'Switch to light mode' : 'Switch to dark mode';
    }
  }

  render();
  system.addEventListener('change', render);
  window.addEventListener('storage', event => {
    if (event.key !== key && event.key !== null) return;
    choice = event.newValue;
    render();
  });
  document.addEventListener('DOMContentLoaded', () => {
    render();
    document.getElementById('themeToggle').addEventListener('click', () => {
      choice = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
      render();
      try { localStorage.setItem(key, choice); } catch { /* Keep the in-tab choice. */ }
    });
  });
})();
