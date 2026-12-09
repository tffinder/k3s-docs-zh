(() => {
  "use strict";

  const $ = (id) => document.getElementById(id);
  const article = $("article");
  const navigation = $("doc-navigation");
  const toc = $("toc");
  const searchInput = $("search-input");
  const searchResults = $("search-results");
  const searchList = $("search-result-list");
  const sidebar = $("sidebar");
  const menuButton = $("menu-toggle");
  const smallScreen = window.matchMedia("(max-width: 800px)");
  const DATA = window.K3S_DOCS;

  function element(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  if (!DATA || !Array.isArray(DATA.docs) || DATA.docs.length === 0) {
    article.replaceChildren(
      element("h1", "", "文档数据尚未就绪"),
      element("p", "", "请确认data.js与index.html位于同一目录，并且data.js提供window.K3S_DOCS数据。将完整离线站点解压到本地后，再打开index.html。")
    );
    $("document-footer").hidden = true;
    searchInput.disabled = true;
    $("language-toggle").disabled = true;
    $("collapse-groups").disabled = true;
    return;
  }

  const docs = DATA.docs.filter((doc) => doc && typeof doc.id === "string");
  const byId = new Map(docs.map((doc) => [doc.id, doc]));
  const groups = Array.isArray(DATA.groups) ? DATA.groups : [];
  const groupNames = new Map(groups.map((group) => [group.id, group.title]));
  const orderedIds = [];
  const navLinks = new Map();
  const meta = DATA.meta || {};
  const defaultId = byId.has("introduction") ? "introduction" : docs[0].id;
  const storageKey = "k3s-offline-language";
  const index = docs.map((doc) => {
    const text = String(doc.text || "").replace(/\s+/g, " ").trim();
    return { doc, text, titleKey: String(doc.title || doc.id).toLowerCase(), bodyKey: text.toLowerCase() };
  });
  let currentId = null;
  let language = readPreference() === "en" ? "en" : "zh";
  let tocObserver = null;
  let searchTimer = 0;
  let composing = false;
  let progressQueued = false;

  function readPreference() {
    try { return window.localStorage.getItem(storageKey); } catch (_) { return null; }
  }

  function savePreference(value) {
    try { window.localStorage.setItem(storageKey, value); } catch (_) { /* file:// may disallow local storage. */ }
  }

  function docHref(id, hash = "") {
    return `?doc=${encodeURIComponent(id)}${hash ? `#${encodeURIComponent(hash)}` : ""}`;
  }

  function appendGroup(group, ids, open) {
    const details = element("details", "nav-group");
    details.open = open;
    details.dataset.group = group.id;
    const summary = element("summary");
    summary.append(element("span", "", group.title || "文档"), element("span", "group-count", String(ids.length)));
    const list = element("ul");
    ids.forEach((id) => {
      const doc = byId.get(id);
      const link = element("a", "nav-link", doc.title || id);
      link.href = docHref(id);
      link.dataset.doc = id;
      const item = element("li");
      item.append(link);
      list.append(item);
      if (!navLinks.has(id)) navLinks.set(id, []);
      navLinks.get(id).push(link);
      if (!orderedIds.includes(id)) orderedIds.push(id);
    });
    details.append(summary, list);
    details.addEventListener("toggle", updateCollapseLabel);
    navigation.append(details);
  }

  function buildNavigation() {
    const seen = new Set();
    groups.forEach((group, position) => {
      const ids = (Array.isArray(group.items) ? group.items : []).filter((id) => byId.has(id));
      if (!ids.length) return;
      ids.forEach((id) => seen.add(id));
      appendGroup(group, ids, position === 0);
    });
    const remaining = docs.filter((doc) => !seen.has(doc.id)).map((doc) => doc.id);
    if (remaining.length) appendGroup({ id: "other", title: groups.length ? "其他文档" : "全部文档" }, remaining, true);
    updateCollapseLabel();
  }

  function updateCollapseLabel() {
    const anyOpen = Array.from(navigation.querySelectorAll("details")).some((group) => group.open);
    $("collapse-groups").textContent = anyOpen ? "折叠全部" : "展开全部";
    $("collapse-groups").setAttribute("aria-label", anyOpen ? "折叠全部目录分组" : "展开全部目录分组");
  }

  function markCurrentNavigation() {
    navLinks.forEach((links, id) => links.forEach((link) => {
      if (id === currentId) {
        link.setAttribute("aria-current", "page");
        const group = link.closest("details");
        if (group) group.open = true;
      } else {
        link.removeAttribute("aria-current");
      }
    }));
  }

  function setMenuOpen(open, restoreFocus = false) {
    const visible = smallScreen.matches && open;
    document.body.classList.toggle("nav-open", visible);
    $("sidebar-scrim").hidden = !visible;
    menuButton.setAttribute("aria-expanded", String(visible));
    menuButton.setAttribute("aria-label", visible ? "关闭文档目录" : "打开文档目录");
    sidebar.setAttribute("aria-hidden", String(smallScreen.matches && !visible));
    if ("inert" in sidebar) sidebar.inert = smallScreen.matches && !visible;
    if (visible) $("sidebar-close").focus();
    else if (restoreFocus) menuButton.focus();
  }

  function remoteLink(url, label) {
    const link = element("a", "remote-image external-link", label);
    link.href = url;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.title = "外部资源，需联网访问";
    return link;
  }

  function prepareMarkup(html) {
    const template = document.createElement("template");
    template.innerHTML = html;
    // Documentation is content. Embedded executable elements are not activated.
    template.content.querySelectorAll("script, link[rel='stylesheet']").forEach((node) => node.remove());
    template.content.querySelectorAll("*").forEach((node) => {
      Array.from(node.attributes).forEach((attribute) => {
        if (/^on/i.test(attribute.name)) node.removeAttribute(attribute.name);
      });
      ["href", "src", "xlink:href"].forEach((name) => {
        if (/^\s*javascript:/i.test(node.getAttribute(name) || "")) node.removeAttribute(name);
      });
    });
    // Remote illustrations stay opt-in, so opening the offline site makes no image requests.
    template.content.querySelectorAll("img").forEach((image) => {
      const src = image.getAttribute("src") || "";
      if (/^(https?:)?\/\//i.test(src)) {
        image.replaceWith(remoteLink(src, `联网查看图片${image.alt ? `：${image.alt}` : ""} ↗`));
      } else {
        image.loading = "lazy";
        if (/(?:https?:)?\/\//i.test(image.getAttribute("srcset") || "")) image.removeAttribute("srcset");
      }
    });
    template.content.querySelectorAll("source[srcset]").forEach((source) => {
      if (/(?:https?:)?\/\//i.test(source.getAttribute("srcset") || "")) source.removeAttribute("srcset");
    });
    template.content.querySelectorAll("video, audio").forEach((media) => {
      const src = media.getAttribute("src") || "";
      if (/^(https?:)?\/\//i.test(src)) media.replaceWith(remoteLink(src, "联网查看媒体内容 ↗"));
      else if (/^(https?:)?\/\//i.test(media.getAttribute("poster") || "")) media.removeAttribute("poster");
    });
    template.content.querySelectorAll("source[src]").forEach((source) => {
      if (/^(https?:)?\/\//i.test(source.getAttribute("src") || "")) source.removeAttribute("src");
    });
    template.content.querySelectorAll("iframe, object, embed").forEach((media) => {
      const src = media.getAttribute("src") || media.getAttribute("data") || "";
      if (/^(https?:)?\/\//i.test(src)) media.replaceWith(remoteLink(src, "联网查看嵌入内容 ↗"));
      else media.remove();
    });
    return template.content;
  }

  function enhanceContent() {
    article.querySelectorAll("a[href]").forEach((link) => {
      try {
        const url = new URL(link.getAttribute("href"), window.location.href);
        const samePage = url.protocol === window.location.protocol && url.host === window.location.host && url.pathname === window.location.pathname;
        if (/^https?:$/.test(url.protocol) && !samePage) {
          link.classList.add("external-link");
          link.target = "_blank";
          link.rel = "noopener noreferrer";
          link.title = link.title ? `${link.title}（外部链接，需联网）` : "外部链接，需联网访问";
        }
      } catch (_) { /* Preserve unusual but inert source links. */ }
    });
    article.querySelectorAll("pre").forEach((pre, position) => {
      if (pre.parentElement.classList.contains("code-frame")) return;
      const code = pre.querySelector("code") || pre;
      const match = `${code.className} ${pre.className}`.match(/(?:language|lang)-([\w-]+)/);
      const frame = element("div", "code-frame");
      const toolbar = element("div", "code-toolbar");
      const button = element("button", "copy-button", "复制代码");
      button.type = "button";
      button.dataset.copyCode = String(position);
      button.setAttribute("aria-label", `复制第${position + 1}个代码块`);
      toolbar.append(element("span", "", match ? match[1].toUpperCase() : "CODE"), button);
      pre.before(frame);
      frame.append(toolbar, pre);
      pre.tabIndex = 0;
      pre.setAttribute("aria-label", "代码块，可横向滚动");
    });
    article.querySelectorAll("table").forEach((table) => {
      if (table.parentElement.classList.contains("table-scroll")) return;
      const wrapper = element("div", "table-scroll");
      wrapper.tabIndex = 0;
      wrapper.setAttribute("role", "region");
      wrapper.setAttribute("aria-label", "表格，可横向滚动");
      table.before(wrapper);
      wrapper.append(table);
    });
  }

  function buildToc() {
    if (tocObserver) tocObserver.disconnect();
    toc.replaceChildren();
    const headings = Array.from(article.querySelectorAll("h1:not(.page-title), h2, h3, h4"));
    const links = new Map();
    headings.forEach((heading, position) => {
      if (!heading.id) heading.id = `section-${position + 1}`;
      const link = element("a", `toc-link level-${heading.tagName.slice(1)}`, heading.textContent.trim());
      link.href = docHref(currentId, heading.id);
      link.dataset.heading = heading.id;
      links.set(heading.id, link);
      toc.append(link);
    });
    if (!headings.length) {
      toc.append(element("p", "toc-empty", "本页没有小节标题"));
      return;
    }
    const activate = (id) => {
      links.forEach((link, key) => {
        if (key === id) link.setAttribute("aria-current", "location");
        else link.removeAttribute("aria-current");
      });
    };
    activate(headings[0].id);
    if ("IntersectionObserver" in window) {
      tocObserver = new IntersectionObserver((entries) => {
        const visible = entries.filter((entry) => entry.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible.length) activate(visible[0].target.id);
      }, { rootMargin: "-90px 0px -60% 0px", threshold: 0 });
      headings.forEach((heading) => tocObserver.observe(heading));
    }
  }

  function updateLanguageControls() {
    const english = language === "en";
    $("language-toggle").setAttribute("aria-pressed", String(english));
    $("language-toggle").setAttribute("aria-label", english ? "切换到简体中文译文" : "切换到英文原文");
    $("language-toggle-label").textContent = english ? "简体中文" : "英文原文";
    $("language-badge").textContent = english ? "English · 英文原文" : "简体中文译文";
    article.lang = english ? "en" : "zh-CN";
  }

  function adjacentPage(id, direction) {
    const doc = byId.get(id);
    const link = element("a", direction === "next" ? "next" : "previous");
    link.href = docHref(id);
    link.append(element("span", "", direction === "next" ? "下一篇 →" : "← 上一篇"), document.createTextNode(doc.title || id));
    return link;
  }

  function renderPageNavigation() {
    const target = $("page-navigation");
    target.replaceChildren();
    const position = orderedIds.indexOf(currentId);
    if (position > 0) target.append(adjacentPage(orderedIds[position - 1], "previous"));
    if (position >= 0 && position < orderedIds.length - 1) target.append(adjacentPage(orderedIds[position + 1], "next"));
  }

  function showUnknownDocument(id) {
    const link = element("a", "", "返回文档概览");
    link.href = docHref(defaultId);
    article.replaceChildren(element("h1", "", "未找到这篇文档"), element("p", "", `当前离线快照中没有文档“${id}”。请从左侧目录选择文档，或检查链接。`), link);
    $("document-footer").hidden = true;
    $("document-notice").hidden = true;
    $("page-navigation").replaceChildren();
    $("document-group").textContent = "文档未找到";
    toc.replaceChildren();
    if (tocObserver) tocObserver.disconnect();
    document.title = "未找到文档 · K3s离线文档";
  }

  function renderDocument(id) {
    currentId = id;
    markCurrentNavigation();
    updateLanguageControls();
    const doc = byId.get(id);
    if (!doc) { showUnknownDocument(id); return; }
    const displayTitle = (language === "en" ? doc.englishTitle : doc.title) || doc.title || doc.id;
    document.title = `${displayTitle} · K3s离线文档`;
    $("document-group").textContent = groupNames.get(doc.group) || "K3s文档";
    const preferred = language === "en" ? doc.englishHtml : doc.html;
    const alternate = language === "en" ? doc.html : doc.englishHtml;
    const markup = typeof preferred === "string" && preferred.trim() ? preferred : alternate;
    const notice = $("document-notice");
    notice.hidden = !!(typeof preferred === "string" && preferred.trim());
    notice.textContent = language === "en" ? "此页没有单独的英文内容，当前显示可用的中文内容。" : "此页暂无中文译文，当前显示英文原文。";
    const fragment = prepareMarkup(typeof markup === "string" ? markup : "");
    const first = fragment.firstElementChild;
    if (first?.tagName === "H1" && first.textContent.trim() === displayTitle) first.classList.add("page-title");
    else fragment.prepend(element("h1", "page-title", displayTitle));
    article.replaceChildren(fragment);
    enhanceContent();
    buildToc();
    $("document-footer").hidden = false;
    $("source-path").textContent = doc.sourcePath || `${doc.id}.md`;
    const source = $("source-link");
    source.hidden = true;
    source.removeAttribute("href");
    if (typeof doc.sourceUrl === "string" && /^https?:\/\//i.test(doc.sourceUrl)) {
      source.href = doc.sourceUrl;
      source.hidden = false;
    }
    renderPageNavigation();
  }

  function scrollToLocation(focusArticle = false) {
    requestAnimationFrame(() => {
      let anchor = window.location.hash.slice(1);
      try { anchor = decodeURIComponent(anchor); } catch (_) { /* Keep a malformed source anchor literal. */ }
      const target = anchor === "article" ? article : Array.from(article.querySelectorAll("[id]")).find((node) => node.id === anchor);
      if (anchor && target) target.scrollIntoView({ block: "start", behavior: "auto" });
      else window.scrollTo({ top: 0, behavior: "auto" });
      if (focusArticle) article.focus({ preventScroll: true });
      updateProgress();
    });
  }

  function renderRoute(focusArticle = false, force = false) {
    const id = new URLSearchParams(window.location.search).get("doc") || defaultId;
    if (id !== currentId || force) renderDocument(id);
    scrollToLocation(focusArticle);
  }

  function navigate(url) {
    closeSearch();
    setMenuOpen(false);
    if (url.href !== window.location.href) {
      try { window.history.pushState({ doc: url.searchParams.get("doc") || defaultId }, "", url.href); }
      catch (_) { window.location.href = url.href; return; }
    }
    renderRoute(true);
  }

  function closeSearch() {
    searchResults.hidden = true;
    searchInput.setAttribute("aria-expanded", "false");
  }

  function highlightedText(text, terms) {
    const fragment = document.createDocumentFragment();
    const lower = text.toLowerCase();
    let position = 0;
    while (position < text.length) {
      let start = -1;
      let word = "";
      terms.forEach((term) => {
        const found = lower.indexOf(term, position);
        if (found !== -1 && (start === -1 || found < start || (found === start && term.length > word.length))) {
          start = found;
          word = term;
        }
      });
      if (start === -1) { fragment.append(document.createTextNode(text.slice(position))); break; }
      if (start > position) fragment.append(document.createTextNode(text.slice(position, start)));
      fragment.append(element("mark", "", text.slice(start, start + word.length)));
      position = start + word.length;
    }
    return fragment;
  }

  function runSearch() {
    clearTimeout(searchTimer);
    const query = searchInput.value.trim().toLowerCase();
    if (!query) { closeSearch(); return; }
    const terms = Array.from(new Set(query.split(/\s+/).filter(Boolean)));
    const matches = [];
    index.forEach((item) => {
      if (!terms.every((term) => item.titleKey.includes(term) || item.bodyKey.includes(term))) return;
      let score = item.titleKey === query ? 1000 : 0;
      terms.forEach((term) => {
        if (item.titleKey.includes(term)) score += 100;
        if (item.titleKey.startsWith(term)) score += 25;
        if (item.bodyKey.includes(term)) score += 5;
      });
      matches.push({ item, score });
    });
    matches.sort((a, b) => b.score - a.score || orderedIds.indexOf(a.item.doc.id) - orderedIds.indexOf(b.item.doc.id));
    searchList.replaceChildren();
    $("search-status").textContent = `找到${matches.length}篇文档${matches.length > 40 ? " · 显示前40项，请输入更多关键词缩小范围" : " · 标题与全文搜索"}`;
    if (!matches.length) searchList.append(element("div", "search-empty", "没有匹配的文档。试试较短的关键词或命令名称。"));
    matches.slice(0, 40).forEach(({ item }) => {
      const doc = item.doc;
      const link = element("a", "search-result");
      link.href = docHref(doc.id);
      const title = element("span", "search-result-title");
      title.append(highlightedText(doc.title || doc.id, terms));
      const group = groupNames.get(doc.group);
      if (group) title.append(element("span", "search-result-group", group));
      let matchPosition = item.bodyKey.length;
      terms.forEach((term) => { const found = item.bodyKey.indexOf(term); if (found !== -1) matchPosition = Math.min(matchPosition, found); });
      const start = Math.max(0, matchPosition < item.text.length ? matchPosition - 40 : 0);
      const snippet = `${start ? "…" : ""}${item.text.slice(start, start + 145)}${start + 145 < item.text.length ? "…" : ""}`;
      const excerpt = element("span", "search-result-excerpt");
      excerpt.append(highlightedText(snippet, terms));
      link.append(title, excerpt);
      searchList.append(link);
    });
    searchResults.hidden = false;
    searchInput.setAttribute("aria-expanded", "true");
  }

  async function copyText(text) {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
        return;
      }
    } catch (_) { /* Try the local-file compatible selection fallback. */ }
    const previous = document.activeElement;
    const selection = window.getSelection();
    const savedRanges = [];
    if (selection) for (let n = 0; n < selection.rangeCount; n += 1) savedRanges.push(selection.getRangeAt(n).cloneRange());
    const field = element("textarea");
    field.value = text;
    field.setAttribute("readonly", "");
    field.style.cssText = "position:fixed;left:-9999px;top:0;opacity:0";
    document.body.append(field);
    field.select();
    let copied = false;
    try { copied = document.execCommand("copy"); }
    finally {
      field.remove();
      if (previous && previous.focus) previous.focus({ preventScroll: true });
      if (selection) {
        selection.removeAllRanges();
        savedRanges.forEach((range) => selection.addRange(range));
      }
    }
    if (!copied) throw new Error("Clipboard unavailable");
  }

  function updateProgress() {
    const total = document.documentElement.scrollHeight - window.innerHeight;
    $("reading-progress").style.width = `${total > 0 ? Math.min(100, Math.max(0, window.scrollY / total * 100)) : 100}%`;
    progressQueued = false;
  }

  function queueProgress() {
    if (!progressQueued) { progressQueued = true; requestAnimationFrame(updateProgress); }
  }

  $("snapshot-label").textContent = `源快照：${meta.snapshot || "2026-12-01"}`;
  const pageCount = Number(meta.pages) || docs.length;
  const segmentCount = Number(meta.segments) || 0;
  const translatedCount = Number(meta.translated) || 0;
  $("translation-count").textContent = segmentCount ? `${pageCount}篇文档 · 已译${translatedCount.toLocaleString("zh-CN")}/${segmentCount.toLocaleString("zh-CN")}条` : `${pageCount}篇文档`;
  if (/Mac|iPhone|iPad/.test(navigator.platform || "")) $("search-shortcut").textContent = "⌘ K";

  buildNavigation();
  setMenuOpen(false);
  renderRoute();

  menuButton.addEventListener("click", () => setMenuOpen(!document.body.classList.contains("nav-open")));
  $("sidebar-close").addEventListener("click", () => setMenuOpen(false, true));
  $("sidebar-scrim").addEventListener("click", () => setMenuOpen(false, true));
  if (smallScreen.addEventListener) smallScreen.addEventListener("change", () => setMenuOpen(false));
  else smallScreen.addListener(() => setMenuOpen(false));
  $("collapse-groups").addEventListener("click", () => {
    const groupsToChange = Array.from(navigation.querySelectorAll("details"));
    const expand = !groupsToChange.some((group) => group.open);
    groupsToChange.forEach((group) => { group.open = expand; });
    updateCollapseLabel();
  });
  $("language-toggle").addEventListener("click", () => {
    language = language === "zh" ? "en" : "zh";
    savePreference(language);
    renderRoute(false, true);
  });

  searchInput.addEventListener("compositionstart", () => { composing = true; });
  searchInput.addEventListener("compositionend", () => { composing = false; runSearch(); });
  searchInput.addEventListener("input", () => {
    if (composing) return;
    clearTimeout(searchTimer);
    searchTimer = window.setTimeout(runSearch, 100);
  });
  searchInput.addEventListener("focus", () => { if (searchInput.value.trim()) runSearch(); });
  searchInput.addEventListener("keydown", (event) => {
    if (event.key === "ArrowDown" && !searchResults.hidden) {
      const first = searchList.querySelector("a");
      if (first) { event.preventDefault(); first.focus(); }
    }
    if (event.key === "Escape") { searchInput.value = ""; closeSearch(); }
  });
  searchList.addEventListener("keydown", (event) => {
    const links = Array.from(searchList.querySelectorAll("a"));
    const position = links.indexOf(document.activeElement);
    if (position === -1) return;
    if (event.key === "ArrowDown") { event.preventDefault(); links[Math.min(position + 1, links.length - 1)].focus(); }
    else if (event.key === "ArrowUp") { event.preventDefault(); if (position === 0) searchInput.focus(); else links[position - 1].focus(); }
    else if (event.key === "Escape") { event.preventDefault(); closeSearch(); searchInput.focus(); }
  });

  document.addEventListener("click", (event) => {
    if (!$("search-shell").contains(event.target)) closeSearch();
    if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    const link = event.target.closest ? event.target.closest("a[href]") : null;
    if (!link || link.target === "_blank" || link.hasAttribute("download")) return;
    const href = link.getAttribute("href");
    let url;
    try { url = new URL(href, window.location.href); } catch (_) { return; }
    const localPage = url.protocol === window.location.protocol && url.host === window.location.host && url.pathname === window.location.pathname;
    if (!localPage || (!url.searchParams.has("doc") && !href.startsWith("#"))) return;
    event.preventDefault();
    navigate(url);
  });
  document.addEventListener("keydown", (event) => {
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
      event.preventDefault();
      setMenuOpen(false);
      searchInput.focus();
      searchInput.select();
    }
    if (event.key === "Escape") {
      closeSearch();
      if (document.body.classList.contains("nav-open")) setMenuOpen(false, true);
    }
    if (event.key === "Tab" && document.body.classList.contains("nav-open")) {
      const focusable = Array.from(sidebar.querySelectorAll("a[href],button:not([disabled]),summary")).filter((node) => node.getClientRects().length);
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    }
  });
  article.addEventListener("click", async (event) => {
    const button = event.target.closest ? event.target.closest("button[data-copy-code]") : null;
    if (!button) return;
    const code = button.closest(".code-frame").querySelector("pre code, pre");
    if (!code) return;
    button.disabled = true;
    try {
      await copyText(code.textContent);
      button.textContent = "已复制 ✓";
      button.dataset.state = "success";
    } catch (_) {
      button.textContent = "请手动选择复制";
      button.dataset.state = "error";
    }
    button.setAttribute("aria-live", "polite");
    button.setAttribute("aria-label", button.textContent);
    window.setTimeout(() => {
      button.disabled = false;
      button.textContent = "复制代码";
      delete button.dataset.state;
      button.setAttribute("aria-label", "复制代码块");
    }, 1800);
  });
  window.addEventListener("popstate", () => { closeSearch(); setMenuOpen(false); renderRoute(); });
  window.addEventListener("hashchange", () => scrollToLocation());
  window.addEventListener("scroll", queueProgress, { passive: true });
  window.addEventListener("resize", queueProgress, { passive: true });
  window.addEventListener("load", () => scrollToLocation());
})();
