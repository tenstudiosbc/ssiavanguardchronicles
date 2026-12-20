/* Loads the generated Pages/index.json manifest into any [data-pages-directory] target. */
(() => {
  'use strict';
  const ROOT = (() => {
    const script = document.currentScript || document.querySelector('script[src*="pages-directory"]');
    if (script && script.src) {
      const url = new URL(script.src, window.location.href);
      const marker = '/Scripts/';
      if (url.pathname.includes(marker)) return new URL(url.pathname.split(marker)[0] + '/', url.origin);
    }
    return new URL('../', window.location.href);
  })();

  async function loadDirectory() {
    const targets = document.querySelectorAll('[data-pages-directory]');
    if (!targets.length) return;
    try {
      const response = await fetch(new URL('Pages/index.json', ROOT), { cache: 'no-cache' });
      if (!response.ok) throw new Error('Pages index returned HTTP ' + response.status);
      const pages = await response.json();
      if (!Array.isArray(pages)) throw new Error('Invalid Pages index format');
      targets.forEach((target) => {
        const current = window.location.pathname.replace(/^\//, '');
        const list = document.createElement('ul');
        list.className = 'footer-page-directory-list';
        pages.filter((page) => page && typeof page.title === 'string' && typeof page.path === 'string')
          .sort((a, b) => a.title.localeCompare(b.title))
          .forEach((page) => {
            const url = new URL(page.path, ROOT);
            const item = document.createElement('li');
            const link = document.createElement('a');
            link.href = url.pathname;
            link.textContent = page.title;
            if (page.description) link.title = page.description;
            if (url.pathname.replace(/^\//, '') === current) link.setAttribute('aria-current', 'page');
            item.appendChild(link);
            list.appendChild(item);
          });
        target.replaceChildren(list);
        target.setAttribute('data-pages-directory-loaded', 'true');
      });
    } catch (error) {
      console.warn('[Pages Directory] Unable to load:', error);
      targets.forEach((target) => {
        target.textContent = 'Page directory is temporarily unavailable.';
        target.setAttribute('data-pages-directory-error', 'true');
      });
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', loadDirectory, { once: true });
  else loadDirectory();
})();
