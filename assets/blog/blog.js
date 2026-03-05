(function () {
  const API = "/api/blog/posts";
  function getContainer() {
    return document.querySelector(".blog-posts");
  }
  function getFiltersEl() {
    return document.querySelector(".blog-main-page .filters");
  }
  function getSentinel() {
    return document.getElementById("blog-posts-sentinel");
  }
  function waitForBlogDom(timeoutMs = 5000) {
    if (document.querySelector(".blog-posts")) return Promise.resolve();
    return new Promise((resolve) => {
      let done = false;
      const onFound = () => {
        if (!done) {
          done = true;
          try {
            obs.disconnect();
          } catch (e) {}
          resolve();
        }
      };
      const obs = new MutationObserver(() => {
        if (document.querySelector(".blog-posts")) onFound();
      });
      try {
        obs.observe(document.body || document.documentElement, {
          childList: true,
          subtree: true,
        });
      } catch (e) {
        resolve();
      }
      setTimeout(() => {
        onFound();
      }, timeoutMs);
    });
  }
  const limit = 10;
  let offset = 0;
  let total = 0;
  let loading = false;
  let activeTags = new Set();
  let loadedIds = new Set();
  let postsCache = [];
  let currentSearch = "";
  try {
    window.__blog_oninput = function (val) {
      try {
        window.dispatchEvent(
          new CustomEvent("blog:search", {
            detail: { query: String(val || "") },
          }),
        );
      } catch (e) {}
    };
    window.__blog_onkeydown = function (e) {
      try {
        if (e && e.key === "Enter") {
          window.__blog_oninput &&
            window.__blog_oninput(e.target && e.target.value);
        }
      } catch (err) {}
    };
  } catch (e) {}
  const getLang = () =>
    window.__lang__ || (navigator.language || "en").split("-")[0] || "en";
  function formatDate(ts) {
    try {
      const d = new Date(Number(ts) * 1000);
      return d.toLocaleDateString();
    } catch (e) {
      return "";
    }
  }
  async function fetchPage(off, lim, tagsArr) {
    const qs = new URLSearchParams();
    qs.set("offset", off);
    qs.set("limit", lim);
    qs.set("sort", "created:desc");
    if (tagsArr && tagsArr.length) qs.set("tags", tagsArr.join(","));
    const res = await fetch(API + "?" + qs.toString());
    if (!res.ok) throw new Error("Failed to fetch posts");
    return await res.json();
  }
  function createPostElement(post) {
    const bento = document.createElement("bento");
    bento.className = "blog-post";
    bento.dataset.postId = post.id;
    const title = document.createElement("div");
    title.className = "title";
    const icon = document.createElement("icon");
    icon.className =
      post.icon || (post.icon === undefined ? "cursor" : post.icon);
    const span = document.createElement("span");
    const subtitle = document.createElement("div");
    subtitle.className = "subtitle";
    const lang = getLang();
    const t =
      (post.translations &&
        post.translations[lang] &&
        post.translations[lang].title) ||
      (post.translations &&
        post.translations["en"] &&
        post.translations["en"].title) ||
      post.title ||
      "";
    const d =
      (post.translations &&
        post.translations[lang] &&
        post.translations[lang].description) ||
      (post.translations &&
        post.translations["en"] &&
        post.translations["en"].description) ||
      post.description ||
      "";
    const titleKey = `posts.${post.id}.title`;
    const descKey = `posts.${post.id}.description`;
    span.setAttribute("data-i18n", titleKey);
    span.textContent = t;
    subtitle.textContent = post.created ? formatDate(post.created) : "";
    title.appendChild(icon);
    title.appendChild(span);
    const views = document.createElement("span");
    views.className = "view-counter";
    views.style.marginLeft = "auto";
    views.style.fontSize = "0.8em";
    views.style.opacity = "0.7";
    views.dataset.viewid = `post-${post.id}`;
    const vIcon = document.createElement("icon");
    vIcon.className = "eye";
    vIcon.style.fontSize = "1.1em";
    vIcon.style.marginRight = "4px";
    views.appendChild(vIcon);
    title.appendChild(subtitle);
    const paragraph = document.createElement("div");
    paragraph.className = "paragraph";
    const p = document.createElement("p");
    p.setAttribute("data-i18n", descKey);
    p.textContent = d;
    paragraph.appendChild(p);
    bento.appendChild(title);
    bento.appendChild(paragraph);
    bento.addEventListener("click", (ev) => {
      ev.preventDefault();
      openPostOverlay(post);
    });
    try {
      if (
        window.Translator &&
        post.translations &&
        typeof post.translations === "object"
      ) {
        Object.keys(post.translations).forEach((locale) => {
          try {
            if (!Translator.translations[locale])
              Translator.translations[locale] = {};
            if (!Translator.translations[locale].posts)
              Translator.translations[locale].posts = {};
            Translator.translations[locale].posts[post.id] =
              Translator.translations[locale].posts[post.id] || {};
            const src = post.translations[locale] || {};
            if (src.title)
              Translator.translations[locale].posts[post.id].title = src.title;
            if (src.description)
              Translator.translations[locale].posts[post.id].description =
                src.description;
          } catch (e) {}
        });
        if (typeof Translator.translateElement === "function") {
          Translator.translateElement(bento);
        }
      }
    } catch (e) {}
    return bento;
  }
  function clearPosts() {
    const c = getContainer();
    if (c) c.innerHTML = "";
  }
  async function renderInitial() {
    offset = 0;
    total = 0;
    loadedIds.clear();
    postsCache = [];
    clearPosts();
    await loadMore(true);
  }
  async function loadMore(isInitial) {
    if (loading) return;
    loading = true;
    try {
      const data = await fetchPage(offset, limit, Array.from(activeTags));
      total = data.post_count || 0;
      const posts = data.posts || [];
      if (isInitial) buildTagsUI(data.tags || {});
      for (const p of posts) {
        if (loadedIds.has(p.id)) continue;
        const el = createPostElement(p);
        const c = getContainer();
        if (c) c.appendChild(el);
        loadedIds.add(p.id);
        postsCache.push(p);
      }
      offset += posts.length;
      if (offset >= total && observer) observer.disconnect();
      computeDisabledTags();
    } catch (e) {
      console.warn("Blog load error", e);
    } finally {
      loading = false;
    }
  }
  function buildTagsUI(tagsAgg) {
    const f = getFiltersEl();
    if (!f) return;
    f.innerHTML = "";
    const entries = Object.entries(tagsAgg || {});
    entries.sort((a, b) => b[1].post_count - a[1].post_count);
    for (const [tag, info] of entries) {
      const btn = document.createElement("button");
      btn.className = "filter-button";
      btn.dataset.tag = tag;
      const ic = document.createElement("icon");
      ic.className = info.icon || "";
      btn.appendChild(ic);
      const translateFn =
        window.Translator && window.Translator.t
          ? (k) => window.Translator.t(k)
          : (s) => s;
      const label = translateFn ? translateFn("tags." + tag) || tag : tag;
      const txt = document.createTextNode(" " + label);
      btn.appendChild(txt);
      btn.addEventListener("click", () => {
        if (btn.classList.contains("disabled")) return;
        if (activeTags.has(tag)) activeTags.delete(tag);
        else activeTags.add(tag);
        applyLocalFilter();
        computeDisabledTagsLocal();
        backgroundFetchAndAppendFiltered();
      });
      f.appendChild(btn);
    }
  }
  function computeDisabledTagsLocal() {
    const counts = {};
    for (const p of postsCache) {
      for (const t of p.tags || []) counts[t] = (counts[t] || 0) + 1;
    }
    const f = getFiltersEl();
    if (!f) return;
    const btns = f.querySelectorAll(".filter-button");
    btns.forEach((btn) => {
      const t = btn.dataset.tag;
      if (activeTags.has(t)) {
        btn.classList.remove("disabled");
        btn.removeAttribute("data-tooltip");
        btn.classList.add("active");
        return;
      }
      btn.classList.remove("active");
      const cnt = counts[t] || 0;
      if (cnt === 0) {
        btn.classList.add("disabled");
        btn.setAttribute(
          "data-tooltip",
          "No posts available with current selected tags",
        );
      } else {
        btn.classList.remove("disabled");
        btn.removeAttribute("data-tooltip");
      }
    });
    computeDisabledTagsServer();
  }
  async function computeDisabledTagsServer() {
    try {
      const cap = 200;
      const data = await fetchPage(0, cap, Array.from(activeTags));
      const allPosts = data.posts || [];
      const counts = {};
      for (const p of allPosts) {
        for (const t of p.tags || []) counts[t] = (counts[t] || 0) + 1;
      }
      const f = getFiltersEl();
      if (!f) return;
      const btns = f.querySelectorAll(".filter-button");
      btns.forEach((btn) => {
        const t = btn.dataset.tag;
        if (activeTags.has(t)) {
          btn.classList.remove("disabled");
          btn.removeAttribute("data-tooltip");
          btn.classList.add("active");
          return;
        }
        btn.classList.remove("active");
        const cnt = counts[t] || 0;
        if (cnt === 0) {
          btn.classList.add("disabled");
          btn.setAttribute(
            "data-tooltip",
            "No posts available with current selected tags",
          );
        } else {
          btn.classList.remove("disabled");
          btn.removeAttribute("data-tooltip");
        }
      });
    } catch (e) {}
  }
  function computeDisabledTags() {
    try {
      computeDisabledTagsLocal();
    } catch (e) {}
    try {
      computeDisabledTagsServer();
    } catch (e) {}
  }
  async function backgroundFetchAndAppendFiltered() {
    try {
      const cap = Math.max(offset, 50);
      const capped = Math.min(cap, 200);
      const data = await fetchPage(0, capped, Array.from(activeTags));
      const posts = data.posts || [];
      for (const p of posts) {
        if (loadedIds.has(p.id)) continue;
        const el = createPostElement(p);
        const c = getContainer();
        if (c) c.appendChild(el);
        loadedIds.add(p.id);
        postsCache.push(p);
      }
      offset = postsCache.length;
      computeDisabledTagsServer();
    } catch (e) {}
  }
  let overlayEl = null;
  let overlayMountRoot = null;
  function disableOverlayMode() {
    try {
      if (overlayMountRoot) {
        overlayMountRoot.style.overflow = "";
      } else {
        document.body.style.overflow = "";
      }
    } catch (e) {
      try {
        document.body.style.overflow = "";
      } catch (_) {}
    }
    overlayMountRoot = null;
    try {
      window.removeEventListener("popstate", onPopState);
    } catch (e) {}
    try {
      window.removeEventListener("popstate", capturePopstate, true);
    } catch (e) {}
    window.removeEventListener("auxclick", onAuxClick, true);
    try {
      const desktopBtn = document.querySelector(
        ".btn.btn-primary.shrinked.mobilehide.clickable",
      );
      const mobileBtn =
        document.querySelector("icon-button.shrinked.mobileshow.clickable") ||
        document.querySelector(".shrinked.mobileshow.clickable");
      if (desktopBtn && desktopBtn.dataset._origInnerHtml) {
        desktopBtn.innerHTML = desktopBtn.dataset._origInnerHtml;
        if (desktopBtn.dataset._origOnclickAttr)
          desktopBtn.setAttribute(
            "onclick",
            desktopBtn.dataset._origOnclickAttr,
          );
        if (desktopBtn._origOnclick)
          desktopBtn.onclick = desktopBtn._origOnclick;
        desktopBtn.removeAttribute("data-tooltip");
        delete desktopBtn._origOnclick;
        delete desktopBtn.dataset._origInnerHtml;
        delete desktopBtn.dataset._origOnclickAttr;
      }
      if (mobileBtn && mobileBtn.dataset._origInnerHtml) {
        mobileBtn.innerHTML = mobileBtn.dataset._origInnerHtml;
        if (mobileBtn.dataset._origOnclickAttr)
          mobileBtn.setAttribute("onclick", mobileBtn.dataset._origOnclickAttr);
        if (mobileBtn._origOnclick) mobileBtn.onclick = mobileBtn._origOnclick;
        delete mobileBtn._origOnclick;
        delete mobileBtn.dataset._origInnerHtml;
        delete mobileBtn.dataset._origOnclickAttr;
      }
    } catch (e) {}
    try {
      setTimeout(() => {
        window.__suppressGlobalRouting = false;
      }, 40);
    } catch (e) {}
  }
  function enableOverlayMode(post) {
    const mountRoot =
      document.getElementById("injected-page") ||
      document.querySelector(".fullpage") ||
      document.body;
    overlayMountRoot = mountRoot;
    try {
      mountRoot.style.overflow = "hidden";
    } catch (e) {
      try {
        document.body.style.overflow = "hidden";
      } catch (_) {}
    }
    try {
      const desktopBtn = document.querySelector(
        ".btn.btn-primary.shrinked.mobilehide.clickable",
      );
      const mobileBtn =
        document.querySelector("icon-button.shrinked.mobileshow.clickable") ||
        document.querySelector(".shrinked.mobileshow.clickable");
      if (desktopBtn && !desktopBtn.dataset._origInnerHtml) {
        desktopBtn.dataset._origInnerHtml = desktopBtn.innerHTML;
        const onclickAttr = desktopBtn.getAttribute("onclick");
        if (onclickAttr) desktopBtn.dataset._origOnclickAttr = onclickAttr;
        desktopBtn._origOnclick = desktopBtn.onclick;
      }
      if (mobileBtn && !mobileBtn.dataset._origInnerHtml) {
        mobileBtn.dataset._origInnerHtml = mobileBtn.innerHTML;
        const onclickAttr = mobileBtn.getAttribute("onclick");
        if (onclickAttr) mobileBtn.dataset._origOnclickAttr = onclickAttr;
        mobileBtn._origOnclick = mobileBtn.onclick;
      }
      if (desktopBtn) {
        desktopBtn.innerHTML =
          '<icon class="undo"></icon> Blog <hotkey data-tooltip="CTRL + B"><icon class="command"></icon>B</hotkey>';
        desktopBtn.onclick = function (ev) {
          ev && ev.preventDefault && ev.preventDefault();
          minimizeOverlay(true);
        };
      }
      if (mobileBtn) {
        try {
          mobileBtn.onclick = function (ev) {
            ev && ev.preventDefault && ev.preventDefault();
            minimizeOverlay(true);
          };
        } catch (e) {}
      }
      try {
        window.__suppressGlobalRouting = true;
      } catch (e) {}
    } catch (e) {}
    try {
      window.addEventListener("popstate", capturePopstate, true);
      window.addEventListener("popstate", onPopState);
    } catch (e) {}
    window.addEventListener("auxclick", onAuxClick, true);
  }
  function destroyOverlay() {
    if (!overlayEl) return;
    const el = overlayEl;
    overlayEl = null;
    disableOverlayMode();
    el.style.webkitTransition = "opacity 0.3s, transform 0.3s";
    el.style.transition = "opacity 0.3s, transform 0.3s";
    el.style.opacity = "0";
    el.style.pointerEvents = "none";
    setTimeout(() => {
      try {
        el.remove();
      } catch (e) {}
    }, 350);
  }
  function restoreOverlay() {
    if (!overlayEl) return;
    overlayEl.classList.remove("minimized");
    enableOverlayMode();
    requestAnimationFrame(() => {
      overlayEl.classList.add("active");
    });
    try {
      const pid = overlayEl.dataset.postId;
      if (pid) history.pushState({ blogPost: pid }, "", "/blog/" + pid);
    } catch (e) {}
  }
  function openPostOverlay(post) {
    if (overlayEl) {
      if (
        overlayEl.dataset.postId === post.id &&
        overlayEl.classList.contains("minimized")
      ) {
        restoreOverlay();
        return;
      }
      destroyOverlay();
    }
    overlayEl = document.createElement("div");
    overlayEl.className = "post-overlay";
    overlayEl.dataset.postId = post.id;
    overlayEl.addEventListener("click", (ev) => {
      if (overlayEl && overlayEl.classList.contains("minimized")) {
        ev.preventDefault();
        restoreOverlay();
      }
    });
    const content = document.createElement("div");
    content.className = "overlay-content";
    function isSameOrigin(u) {
      try {
        if (!u) return false;
        const parsed = new URL(u, location.href);
        return parsed.origin === location.origin;
      } catch (e) {
        return false;
      }
    }
    async function fetchAndInject(u, mountRoot) {
      try {
        let fetchUrl = u;
        if (!fetchUrl.includes("://") && !fetchUrl.endsWith(".html"))
          fetchUrl = fetchUrl.replace(/\/+$/, "") + ".html";
        const res = await fetch(fetchUrl, { cache: "no-store" });
        if (!res.ok) throw new Error("Failed to fetch post");
        const html = await res.text();
        const temp = document.createElement("div");
        temp.innerHTML = html;
        const appEl =
          temp.querySelector(".app") ||
          temp.querySelector(".page") ||
          temp.querySelector("body");
        let pageContent = appEl ? appEl.innerHTML : temp.innerHTML;
        try {
          pageContent = pageContent.replace(
            /<start-meta>[\s\S]*?<end-meta>/gi,
            "",
          );
        } catch (e) {}
        const wrapper = document.createElement("div");
        wrapper.className = "injected-post-content";
        wrapper.innerHTML = pageContent;
        content.appendChild(wrapper);
        try {
          const nodes = wrapper.querySelectorAll("[data-i18n]");
          nodes.forEach((n) => {
            try {
              const key = n.getAttribute("data-i18n") || "";
              if (key.indexOf("post.") === 0) {
                const rest = key.slice(5);
                n.setAttribute("data-i18n", `posts.${post.id}.${rest}`);
              }
            } catch (e) {}
          });
        } catch (e) {}
        try {
          temp.querySelectorAll("script").forEach((s) => {
            const ns = document.createElement("script");
            if (s.src) {
              ns.src = s.src;
              ns.async = false;
            } else {
              ns.textContent = s.textContent;
            }
            wrapper.appendChild(ns);
          });
        } catch (e) {}
        try {
          if (
            window.Translator &&
            post.translations &&
            typeof post.translations === "object"
          ) {
            Object.keys(post.translations).forEach((locale) => {
              try {
                if (!Translator.translations[locale])
                  Translator.translations[locale] = {};
                if (!Translator.translations[locale].posts)
                  Translator.translations[locale].posts = {};
                Translator.translations[locale].posts[post.id] =
                  Translator.translations[locale].posts[post.id] || {};
                const src = post.translations[locale] || {};
                if (src.title)
                  Translator.translations[locale].posts[post.id].title =
                    src.title;
                if (src.description)
                  Translator.translations[locale].posts[post.id].description =
                    src.description;
              } catch (e) {}
            });
            if (typeof Translator.translateElement === "function")
              Translator.translateElement(wrapper);
            if (typeof Translator.translatePage === "function")
              Translator.translatePage();
          }
        } catch (e) {}
        try {
          if (window.Effects && typeof window.Effects.replayAll === "function")
            window.Effects.replayAll(wrapper);
        } catch (e) {}
        return true;
      } catch (err) {
        console.warn("Inline post inject failed, falling back to iframe", err);
        return false;
      }
    }
    (async () => {
      const mountRootCheck =
        document.getElementById("injected-page") ||
        document.querySelector(".fullpage") ||
        document.body;
      if (isSameOrigin(post.url)) {
        const ok = await fetchAndInject(post.url, mountRootCheck);
        if (!ok) {
          const iframe = document.createElement("iframe");
          iframe.src = post.url;
          iframe.setAttribute("loading", "lazy");
          content.appendChild(iframe);
        }
      } else {
        const iframe = document.createElement("iframe");
        iframe.src = post.url;
        iframe.setAttribute("loading", "lazy");
        content.appendChild(iframe);
      }
    })();
    overlayEl.appendChild(content);
    requestAnimationFrame(() => {
      if (window.ViewCounter && window.ViewCounter.init)
        window.ViewCounter.init();
      if (window.CommentsSystem && window.CommentsSystem.init)
        window.CommentsSystem.init();
    });
    enableOverlayMode(post);
    const mountRoot = overlayMountRoot || document.body;
    mountRoot.appendChild(overlayEl);
    requestAnimationFrame(() => {
      if (overlayEl) overlayEl.classList.add("active");
    });
    try {
      history.pushState({ blogPost: post.id }, "", "/blog/" + post.id);
    } catch (e) {}
  }
  function minimizeOverlay(replaceUrl) {
    if (!overlayEl) return;
    overlayEl.classList.remove("active");
    overlayEl.classList.add("minimized");
    disableOverlayMode();
    if (replaceUrl)
      try {
        history.replaceState({}, "", "/blog");
      } catch (e) {}
  }
  function onPopState(e) {
    if (!e.state || !e.state.blogPost) {
      if (overlayEl && !overlayEl.classList.contains("minimized")) {
        minimizeOverlay(false);
        try {
          history.replaceState({}, "", "/blog");
        } catch (e) {}
      }
    }
  }
  function onAuxClick(e) {
    try {
      if (!overlayEl) return;
      if (e.button === 3 || e.button === 4) {
        e.preventDefault();
        e.stopPropagation();
        minimizeOverlay(true);
      }
    } catch (err) {}
  }
  function capturePopstate(e) {
    try {
      if (!overlayEl) return;
      const state = e.state || {};
      if (!state.blogPost) {
        e.stopImmediatePropagation && e.stopImmediatePropagation();
        e.preventDefault && e.preventDefault();
        minimizeOverlay(false);
        try {
          history.replaceState({}, "", "/blog");
        } catch (_) {}
      }
    } catch (err) {}
  }
  let observer = null;
  function observeSentinel() {
    const ob = new IntersectionObserver(
      (entries) => {
        for (const ent of entries) if (ent.isIntersecting) loadMore(false);
      },
      { root: null, rootMargin: "200px", threshold: 0.1 },
    );
    const s = getSentinel();
    if (s) ob.observe(s);
    return ob;
  }
  async function openFromPathIfNeeded() {
    const m = location.pathname.match(/^\/blog\/([^\/]+)\/?$/);
    if (m) {
      const id = m[1];
      try {
        const foundLocal = postsCache.find((p) => p.id === id);
        if (foundLocal) {
          openPostOverlay(foundLocal);
          return;
        }
        const data = await fetchPage(0, 200, []);
        const found = (data.posts || []).find((p) => p.id === id);
        if (found) {
          openPostOverlay(found);
        }
      } catch (e) {}
    }
  }
  function applyLocalFilter() {
    const need = Array.from(activeTags);
    const q = (currentSearch || "").toLowerCase();
    const c = getContainer();
    if (!c) return;
    const elements = c.querySelectorAll(".blog-post");
    elements.forEach((el) => {
      const id = el.dataset.postId;
      const post = postsCache.find((p) => p.id === id);
      if (!post) return;
      const tags = post.tags || [];
      const tagsOk = need.every((t) => tags.includes(t));
      let searchOk = true;
      if (q && q.length) {
        const lang = getLang();
        const parts = [];
        if (post.title) parts.push(String(post.title));
        if (post.description) parts.push(String(post.description));
        if (post.translations && typeof post.translations === "object") {
          Object.keys(post.translations).forEach((locale) => {
            const t = post.translations[locale] || {};
            if (t.title) parts.push(String(t.title));
            if (t.description) parts.push(String(t.description));
          });
        }
        try {
          if (window.Translator && Translator.translations) {
            const tobj =
              Translator.translations[lang] &&
              Translator.translations[lang].posts &&
              Translator.translations[lang].posts[post.id];
            if (tobj) {
              if (tobj.title) parts.push(String(tobj.title));
              if (tobj.description) parts.push(String(tobj.description));
            }
            const enobj =
              Translator.translations["en"] &&
              Translator.translations["en"].posts &&
              Translator.translations["en"].posts[post.id];
            if (enobj) {
              if (enobj.title) parts.push(String(enobj.title));
              if (enobj.description) parts.push(String(enobj.description));
            }
          }
        } catch (e) {}
        const hay = parts.join("\n").toLowerCase();
        searchOk = hay.indexOf(q) !== -1;
      }
      const ok = tagsOk && searchOk;
      el.style.display = ok ? "" : "none";
    });
  }
  try {
    try {
      if (window.__blog_handlers) {
        if (window.__blog_handlers.search)
          try {
            window.removeEventListener(
              "blog:search",
              window.__blog_handlers.search,
            );
          } catch (e) {}
      }
    } catch (e) {}
    const _searchHandler = function (e) {
      try {
        const q =
          e && e.detail && typeof e.detail.query === "string"
            ? e.detail.query
            : "";
        currentSearch = (q || "").trim();
        applyLocalFilter();
      } catch (err) {}
    };
    window.__blog_handlers = window.__blog_handlers || {};
    window.__blog_handlers.search = _searchHandler;
    window.addEventListener("blog:search", _searchHandler);
  } catch (e) {}
  try {
    try {
      if (window.__blog_handlers && window.__blog_handlers.open)
        try {
          window.removeEventListener("blog:open", window.__blog_handlers.open);
        } catch (e) {}
    } catch (e) {}
    async function openPostById(id) {
      if (!id) return;
      try {
        await waitForBlogDom(5000);
      } catch (e) {}
      let found = postsCache.find((p) => p.id === id);
      if (!found) {
        try {
          const data = await fetchPage(0, 200, []);
          found = (data.posts || []).find((p) => p.id === id);
        } catch (e) {}
      }
      if (found)
        try {
          openPostOverlay(found);
        } catch (e) {}
    }
    const _openHandler = (e) => {
      try {
        const id = e && e.detail && e.detail.id;
        if (id) openPostById(id);
      } catch (_) {}
    };
    window.__blog_handlers.open = _openHandler;
    window.addEventListener("blog:open", _openHandler);
  } catch (e) {}
  (async function init() {
    try {
      try {
        await waitForBlogDom(5000);
      } catch (e) {}
      await renderInitial();
      observer = observeSentinel();
      await openFromPathIfNeeded();
      try {
        if (window.__blog_handlers && window.__blog_handlers.pop)
          try {
            window.removeEventListener("popstate", window.__blog_handlers.pop);
          } catch (e) {}
      } catch (e) {}
      try {
        window.__blog_handlers.pop = handlePopForOpen;
        window.addEventListener("popstate", handlePopForOpen);
      } catch (e) {}
    } catch (e) {
      console.warn("Blog init error", e);
    }
  })();
  async function handlePopForOpen() {
    try {
      await openFromPathIfNeeded();
    } catch (e) {}
  }
})();
