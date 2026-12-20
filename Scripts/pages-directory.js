/* Traditional JavaScript page discovery for the static GitHub Pages website.
   Reads the Pages/ directory from GitHub's public Contents API, then extracts
   each HTML page's title and description. No build workflow or generated index
   file is required when a new .html page is added to Pages/.
*/
(function () {
  'use strict';

  var REPOSITORY = 'tenstudiosbc/ssiavanguardchronicles';
  var BRANCH = 'main';
  var DIRECTORY_API = 'https://api.github.com/repos/' + REPOSITORY +
    '/contents/Pages?ref=' + encodeURIComponent(BRANCH);

  function getSiteRoot() {
    if (window.ComponentsLoader &&
        typeof window.ComponentsLoader.getSiteRootURL === 'function') {
      return window.ComponentsLoader.getSiteRootURL();
    }

    var script = document.querySelector('script[src*="pages-directory.js"]');
    if (script && script.src) {
      var scriptUrl = new URL(script.src, window.location.href);
      var marker = '/Scripts/';
      var markerIndex = scriptUrl.pathname.indexOf(marker);
      if (markerIndex !== -1) {
        return new URL(scriptUrl.pathname.slice(0, markerIndex + 1), scriptUrl.origin);
      }
    }

    return new URL('../', window.location.href);
  }

  function getPageMetadata(file) {
    return fetch(file.download_url, { cache: 'no-cache' })
      .then(function (response) {
        if (!response.ok) throw new Error('Unable to read ' + file.name);
        return response.text();
      })
      .then(function (html) {
        var parser = new DOMParser();
        var pageDocument = parser.parseFromString(html, 'text/html');
        var title = pageDocument.querySelector('title');
        var description = pageDocument.querySelector('meta[name="description"]');

        return {
          name: file.name,
          title: title && title.textContent.trim()
            ? title.textContent.trim()
            : file.name.replace(/\.html$/i, '').replace(/[-_]/g, ' '),
          description: description ? description.getAttribute('content') || '' : '',
          path: new URL('Pages/' + encodeURIComponent(file.name), getSiteRoot()).pathname
        };
      });
  }

  function renderDirectory(target, pages) {
    var currentPath = window.location.pathname.replace(/\/$/, '');
    var list = document.createElement('ul');
    list.className = 'footer-page-directory-list';

    pages.sort(function (a, b) {
      return a.title.localeCompare(b.title);
    });

    pages.forEach(function (page) {
      var item = document.createElement('li');
      var link = document.createElement('a');
      link.href = page.path;
      link.textContent = page.title;
      if (page.description) link.title = page.description;

      if (new URL(page.path, window.location.origin).pathname.replace(/\/$/, '') === currentPath) {
        link.setAttribute('aria-current', 'page');
      }

      item.appendChild(link);
      list.appendChild(item);
    });

    target.replaceChildren(list);
    target.setAttribute('data-pages-directory-loaded', 'true');
    target.removeAttribute('data-pages-directory-error');
  }

  function loadDirectory() {
    var targets = document.querySelectorAll('[data-pages-directory]');
    if (!targets.length) return;

    fetch(DIRECTORY_API, {
      headers: { Accept: 'application/vnd.github+json' },
      cache: 'no-cache'
    })
      .then(function (response) {
        if (!response.ok) throw new Error('GitHub Pages directory API returned HTTP ' + response.status);
        return response.json();
      })
      .then(function (files) {
        var htmlFiles = files.filter(function (file) {
          return file.type === 'file' &&
            /\.html$/i.test(file.name) &&
            file.name.toLowerCase() !== 'index.html' &&
            file.name.charAt(0) !== '_';
        });

        return Promise.all(htmlFiles.map(getPageMetadata));
      })
      .then(function (pages) {
        targets.forEach(function (target) {
          renderDirectory(target, pages.slice());
        });
      })
      .catch(function (error) {
        console.warn('[Pages Directory] Automatic discovery failed:', error);
        targets.forEach(function (target) {
          target.textContent = 'The full page directory is temporarily unavailable. Use the links above to navigate.';
          target.setAttribute('data-pages-directory-error', 'true');
        });
      });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', loadDirectory, { once: true });
  } else {
    loadDirectory();
  }
})();
