/* SSIAVC News: local articles + itch.io devlog feed, rendered with site CSS. */
(async function loadVanguardNews() {
  "use strict";
  const container = document.getElementById("news-container");
  if (!container) return;

  const safeSlug = value => String(value || "devlog")
    .toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 64) || "devlog";

  function addActions(article) {
    if (!article.id && article.dataset.newsSlug) article.id = article.dataset.newsSlug;
    if (article.querySelector(".news-article-actions")) return;

    const actions = document.createElement("div");
    actions.className = "news-article-actions";

    const open = document.createElement("a");
    open.className = "news-open-link";
    open.href = article.dataset.externalUrl || ("#" + encodeURIComponent(article.id));
    open.textContent = article.dataset.externalUrl ? "Read on itch.io" : "Open update";
    if (article.dataset.externalUrl) {
      open.target = "_blank";
      open.rel = "noopener noreferrer";
    }

    const share = document.createElement("button");
    share.className = "news-share-button";
    share.type = "button";
    share.textContent = "Share";
    share.addEventListener("click", async () => {
      const url = new URL("#" + encodeURIComponent(article.id), window.location.href.split("#")[0]).href;
      const title = article.dataset.newsTitle || article.querySelector("h3")?.textContent || "SSIA: Vanguard Chronicles";
      try {
        if (typeof navigator.share === "function") await navigator.share({ title, url });
        else if (navigator.clipboard?.writeText) {
          await navigator.clipboard.writeText(url);
          share.textContent = "Link copied";
          window.setTimeout(() => { share.textContent = "Share"; }, 1800);
        } else window.prompt("Copy this news link:", url);
      } catch (error) {
        if (!error || error.name !== "AbortError") window.prompt("Copy this news link:", url);
      }
    });
    actions.append(open, share);
    article.appendChild(actions);
  }

  function makeDevlogCard(item) {
    const article = document.createElement("article");
    const slug = safeSlug(item.id || item.link || item.title);
    article.className = "news-article news-article--itch";
    article.id = "itch-devlog-" + slug;
    article.dataset.newsSlug = article.id;
    article.dataset.newsTitle = item.title || "SSIA Development Log";
    article.dataset.externalUrl = item.link || "";

    const tag = document.createElement("div");
    tag.className = "news-article-tag";
    tag.textContent = "ITCH.IO DEVLOG";

    const heading = document.createElement("h3");
    heading.textContent = item.title || "SSIA Development Log";

    const excerpt = document.createElement("p");
    excerpt.textContent = item.excerpt || "Open the original development log on itch.io for details.";

    const meta = document.createElement("div");
    meta.className = "news-article-meta";
    const date = item.date ? new Date(item.date) : null;
    meta.textContent = (date && !Number.isNaN(date.getTime())
      ? date.toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" })
      : "Recent update") + " • SSIA Development";

    article.append(tag, heading, excerpt, meta);
    addActions(article);
    return article;
  }

  function scrollToHash() {
    let hash = window.location.hash.slice(1);
    try { hash = decodeURIComponent(hash); } catch (_) {}
    if (!hash) return;
    const target = document.getElementById(hash);
    if (target && container.contains(target)) target.scrollIntoView({ behavior: "auto", block: "start" });
  }

  container.setAttribute("aria-busy", "true");
  container.innerHTML = '<p class="news-loading">Retrieving Vanguard dispatches...</p>';

  try {
    const base = document.baseURI;
    const [manifestResult, devlogResult] = await Promise.allSettled([
      fetch(new URL("News/index.json", base).href, { cache: "no-cache" }).then(r => {
        if (!r.ok) throw new Error("News manifest HTTP " + r.status);
        return r.json();
      }),
      fetch(new URL("News/devlog.json", base).href, { cache: "no-cache" }).then(r => {
        if (!r.ok) throw new Error("Devlog feed HTTP " + r.status);
        return r.json();
      })
    ]);

    const cards = [];
    if (manifestResult.status === "fulfilled" && Array.isArray(manifestResult.value)) {
      const files = [...new Set(manifestResult.value.filter(name =>
        typeof name === "string" && /^[a-z0-9][a-z0-9_-]*\.html$/i.test(name) && name.toLowerCase() !== "index.html"
      ))];
      const articles = await Promise.all(files.map(async file => {
        try {
          const response = await fetch(new URL("News/" + encodeURIComponent(file), base).href, { cache: "no-cache" });
          if (!response.ok) throw new Error("HTTP " + response.status);
          const source = await response.text();
          const parsed = new DOMParser().parseFromString(source, "text/html");
          return Array.from(parsed.body.children).map(node => node.cloneNode(true));
        } catch (error) {
          console.warn("News article skipped: " + file, error);
          return [];
        }
      }));
      articles.flat().forEach(article => {
        if (article.matches?.(".news-article")) {
          addActions(article);
          cards.push(article);
        }
      });
    } else {
      console.warn("Local news manifest unavailable:", manifestResult.reason);
    }

    if (devlogResult.status === "fulfilled" && Array.isArray(devlogResult.value.items)) {
      devlogResult.value.items.forEach(item => cards.push(makeDevlogCard(item)));
    } else {
      console.warn("itch.io devlog cache unavailable:", devlogResult.reason);
    }

    container.replaceChildren();
    if (cards.length) {
      cards.forEach(card => container.appendChild(card));
      scrollToHash();
    } else {
      container.innerHTML = '<p class="news-loading">News is temporarily unavailable. Please check back soon.</p>';
    }
  } catch (error) {
    console.error("Vanguard News:", error);
    container.innerHTML = '<p class="news-loading">News could not be loaded. Please try again later.</p>';
  } finally {
    container.removeAttribute("aria-busy");
  }
})();
