// 「数字光谷」可点击原型：单个 IIFE，原生 JS + DOM。五个板块：首页 / 数字绘本 / 光谷漫游 / 产业星图 / 我的光谷，光谷 AI 是全局入口
// 状态存 localStorage 的 dgg-proto-v1（仅原型）；光谷 AI 在 Artifact 里走 window.claude.use("sample")，拿不到时用本地检索拼答案
(function () {
  const D = window.DGG;
  const $ = (s, r = document) => r.querySelector(s);

  // ---------- 小工具 ----------
  function add(n, kids) {
    if (kids == null || kids === false) return;
    if (Array.isArray(kids)) kids.forEach((k) => add(n, k));
    else n.append(kids instanceof Node ? kids : document.createTextNode(String(kids)));
  }
  // replaceChildren 会把 null 变成文字「null」，统一走 add
  function fill(n, ...kids) { n.replaceChildren(); add(n, kids); }
  function el(tag, a, kids) {
    const n = document.createElement(tag);
    if (a) for (const k in a) {
      const v = a[k];
      if (v == null || v === false) continue;
      if (k === "class") n.className = v;
      else if (k === "text") n.textContent = v;
      else if (k === "html") n.innerHTML = v;
      else if (k === "style") n.style.cssText = v;
      else if (k.startsWith("on")) n.addEventListener(k.slice(2), v);
      else n.setAttribute(k, v === true ? "" : v);
    }
    add(n, kids);
    return n;
  }
  const P = {
    home: "M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z",
    book: "M4 4h6a2 2 0 0 1 2 2v14a2 2 0 0 0-2-2H4zM20 4h-6a2 2 0 0 0-2 2v14a2 2 0 0 1 2-2h6z",
    compass: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM15.5 8.5l-2 5-5 2 2-5z",
    stars: "M12 3l1.8 4.2L18 9l-4.2 1.8L12 15l-1.8-4.2L6 9l4.2-1.8zM18 15l.9 2.1L21 18l-2.1.9L18 21l-.9-2.1L15 18l2.1-.9z",
    user: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21a8 8 0 0 1 16 0",
    right: "M9 6l6 6-6 6", left: "M15 6l-6 6 6 6", x: "M6 6l12 12M18 6L6 18",
    plus: "M12 5v14M5 12h14", minus: "M5 12h14",
    search: "M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM20 20l-4-4",
    send: "M4 12l16-8-6 16-2-7z",
    sound: "M4 9h4l5-4v14l-5-4H4zM16 9a4 4 0 0 1 0 6M19 6a8 8 0 0 1 0 12",
    stop: "M7 7h10v10H7z",
    heart: "M12 20s-7-4.5-7-10a4 4 0 0 1 7-2.5A4 4 0 0 1 19 10c0 5.5-7 10-7 10z",
    pin: "M12 21s-6-5.5-6-11a6 6 0 0 1 12 0c0 5.5-6 11-6 11zM12 12a2 2 0 1 0 0-4 2 2 0 0 0 0 4z",
    locate: "M12 2v3M12 19v3M2 12h3M19 12h3M12 17a5 5 0 1 0 0-10 5 5 0 0 0 0 10z",
    nav: "M3 11l18-8-8 18-2-8z",
    check: "M5 12l5 5 9-10",
    share: "M12 3v12M7 8l5-5 5 5M5 14v5a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-5",
    trash: "M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13",
    chat: "M4 5h16v11H9l-5 4z",
    eye: "M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z",
    building: "M4 21V5l8-2v18M12 8h8v13M8 8h.01M8 12h.01M8 16h.01M16 12h.01M16 16h.01",
    briefcase: "M3 8h18v12H3zM8 8V5h8v3",
    calendar: "M4 6h16v15H4zM4 10h16M8 3v4M16 3v4",
    edit: "M4 20h4L19 9l-4-4L4 16zM14 6l4 4",
    copy: "M8 8h12v12H8zM4 16V4h12",
  };
  function ico(name) {
    return el("span", { class: "ico", "aria-hidden": "true", html: `<svg viewBox="0 0 24 24"><path d="${P[name] || ""}"/></svg>` });
  }
  let toastT;
  function toast(msg) {
    const t = $("#toast");
    t.textContent = msg;
    t.hidden = false;
    clearTimeout(toastT);
    toastT = setTimeout(() => { t.hidden = true; }, 2600);
  }
  const km1 = (n) => (Math.round(n * 10) / 10).toFixed(1);
  const today = () => { const d = new Date(); return String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); };

  // ---------- 状态 ----------
  const KEY = "dgg-proto-v1";
  const fresh = () => ({
    read: {}, checked: {}, favs: [], identity: "跑者", interests: [], memOn: true, memory: [],
    trail: D.sampleTrail.map((x) => ({ ...x, sample: true })), located: false, lastNode: null, name: "光谷探索者",
  });
  let S = fresh();
  try { const raw = localStorage.getItem(KEY); if (raw) S = Object.assign(fresh(), JSON.parse(raw)); } catch (e) { /* 无痕模式等 */ }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* 忽略 */ } }
  function addTrail(kind, text) { S.trail.unshift({ kind, text, date: today() }); S.trail = S.trail.slice(0, 40); save(); }

  // ---------- 数据索引 ----------
  const NODE = Object.fromEntries(D.nodes.map((n) => [n.y, n]));
  const CAT = Object.fromEntries(D.cats.map((c) => [c.id, c]));
  const CO = Object.fromEntries(D.companies.map((c) => [c.id, c]));
  const POI = Object.fromEntries(D.pois.map((p) => [p.id, p]));
  const KIND = Object.fromEntries(D.kinds.map((k) => [k.id, k]));
  const COLOR = { opto: "#e47f24", ic: "#7a5cd6", display: "#2f6fb3", terminal: "#1f8a8a", health: "#c2477a", future: "#58a84e" };
  const BADGE_C = ["#e47f24", "#e9a23b", "#d6b43a", "#9fb840", "#6fae4a", "#3f9a5c", "#2f8a74", "#1f6b45"];
  const SPOT = Object.fromEntries(D.stops.map((s) => [s.id, s]));
  const chOf = (id) => D.chapters.findIndex((c) => c.stops.includes(id));
  const stopsOf = (i) => D.chapters[i].stops.map((id) => SPOT[id]);
  const chDone = (i) => stopsOf(i).every((s) => S.read[s.id]);
  // 2026-12-15 长卷换图后「已读」改按地标记，丢掉旧版按年份记的进度
  S.read = Object.fromEntries(Object.entries(S.read).filter(([k]) => SPOT[k]));
  if (!SPOT[S.lastNode]) S.lastNode = null;
  const chGlyph = (c) => (c.no === "序章" ? "序" : c.no === "终章" ? "终" : c.no.replace(/[第章]/g, ""));
  const coInText = (t) => D.companies.filter((c) => c.keys.some((k) => t.includes(k)));
  const raceStops = D.pois.filter((p) => p.km != null).sort((a, b) => a.km - b.km);
  const distOf = (p) => Math.hypot(p.xy[0] - D.map.me[0], p.xy[1] - D.map.me[1]) / D.map.kmPx;
  const isFav = (t, id) => S.favs.some((f) => f.t === t && f.id == id);
  function toggleFav(t, id, label, btn) {
    if (isFav(t, id)) S.favs = S.favs.filter((f) => !(f.t === t && f.id == id));
    else S.favs.unshift({ t, id, label });
    save();
    if (btn) btn.setAttribute("aria-pressed", String(isFav(t, id)));
    toast(isFav(t, id) ? "已收藏，在「我的光谷」里看" : "已取消收藏");
  }
  function favBtn(t, id, label) {
    const b = el("button", { type: "button", class: "btn ghost small", "aria-pressed": String(isFav(t, id)) }, [ico("heart"), "收藏"]);
    b.onclick = () => toggleFav(t, id, label, b);
    return b;
  }

  // ---------- 语音讲述（浏览器合成语音；正式版换真人旁白或云端合成） ----------
  let speakingBtn = null;
  function speak(text, btn) {
    const ss = window.speechSynthesis;
    if (!ss || typeof SpeechSynthesisUtterance === "undefined") { toast("这个浏览器放不了语音，正式版用真人旁白或合成语音"); return; }
    const was = speakingBtn === btn && ss.speaking;
    ss.cancel();
    if (speakingBtn) speakingBtn.setAttribute("aria-pressed", "false");
    speakingBtn = null;
    if (was) return;
    const u = new SpeechSynthesisUtterance(text);
    u.lang = "zh-CN";
    u.rate = 1.02;
    u.onend = u.onerror = () => { if (btn) btn.setAttribute("aria-pressed", "false"); if (speakingBtn === btn) speakingBtn = null; };
    if (btn) { btn.setAttribute("aria-pressed", "true"); speakingBtn = btn; }
    ss.speak(u);
  }
  function stopSpeak() { if (window.speechSynthesis) window.speechSynthesis.cancel(); if (speakingBtn) speakingBtn.setAttribute("aria-pressed", "false"); speakingBtn = null; }
  const speakBtn = (text, label = "听讲述") => { const b = el("button", { type: "button", class: "btn ghost small", "aria-pressed": "false" }, [ico("sound"), label]); b.onclick = () => speak(text, b); return b; };

  // ---------- 弹层、子页 ----------
  function openSheet(kids, tall) {
    const body = $("#sheetBody");
    body.replaceChildren();
    add(body, kids);
    $("#sheet").classList.toggle("is-tall", !!tall);
    $("#sheet").hidden = $("#sheetMask").hidden = false;
    body.scrollTop = 0;
  }
  function closeSheet() { $("#sheet").hidden = $("#sheetMask").hidden = true; stopSpeak(); }
  $("#sheetMask").onclick = closeSheet;
  const closeX = () => el("button", { type: "button", class: "icon-btn sheet-close", "aria-label": "关闭", onclick: closeSheet }, ico("x"));

  let pageClose = null;
  function openPage(title, sub, body, opt = {}) {
    closeSheet();
    const pg = $("#page");
    const back = el("button", { type: "button", class: "icon-btn", "aria-label": "返回" }, ico("left"));
    back.onclick = closePage;
    fill(pg, 
      el("header", { class: "page-h" }, [back, opt.face || null, el("div", { class: "t" }, [el("b", { text: title }), sub ? el("small", { text: sub }) : null]), opt.tools || null]),
      opt.before || null,
      el("div", { class: "page-body" }, body),
      opt.after || null
    );
    pg.hidden = false;
    pageClose = opt.onClose || null;
  }
  function closePage() { $("#page").hidden = true; stopSpeak(); if (pageClose) pageClose(); pageClose = null; }

  // ---------- Tab ----------
  const ICO_OF = { home: "home", book: "book", compass: "compass", stars: "stars", user: "user" };
  document.querySelectorAll(".tab-ico").forEach((s) => s.replaceWith(ico(ICO_OF[s.dataset.ico])));
  let cur = "home";
  const views = { home: renderHome, book: showBook, roam: showRoam, star: renderStar, me: renderMe };
  function go(v) {
    if (!$("#page").hidden) closePage();
    closeSheet();
    cur = v;
    document.querySelectorAll(".view").forEach((s) => { s.hidden = s.dataset.view !== v; });
    document.querySelectorAll(".tab").forEach((t) => t.classList.toggle("is-active", t.dataset.tab === v));
    views[v]();
  }
  document.querySelectorAll(".tab").forEach((t) => { t.onclick = () => go(t.dataset.tab); });
  const vh = (title, sub, tools) => el("header", { class: "vh" }, [el("div", null, [el("h1", { text: title }), sub ? el("div", { class: "vh-sub", text: sub }) : null]), tools ? el("div", { class: "vh-tools" }, tools) : null]);
  const secH = (title, more, onMore) => el("div", { class: "sec-h" }, [el("h2", { text: title }), more ? el("button", { type: "button", class: "more", onclick: onMore }, [more, ico("right")]) : null]);

  // 拖拽平移（电脑上用鼠标拖长卷、地图；手机靠原生滚动）。返回「刚才是不是拖动」
  function dragPan(box) {
    let sx, sy, sl, st, down = false, moved = false;
    box.addEventListener("pointerdown", (e) => { if (e.pointerType !== "mouse") return; down = true; moved = false; sx = e.clientX; sy = e.clientY; sl = box.scrollLeft; st = box.scrollTop; });
    window.addEventListener("pointermove", (e) => {
      if (!down) return;
      const dx = e.clientX - sx, dy = e.clientY - sy;
      if (Math.abs(dx) + Math.abs(dy) > 5) moved = true;
      box.scrollLeft = sl - dx; box.scrollTop = st - dy;
    });
    window.addEventListener("pointerup", () => { down = false; setTimeout(() => { moved = false; }, 0); });
    return () => moved;
  }

  // ======================================================================
  // 首页
  // ======================================================================
  function renderHome() {
    const v = $("#v-home");
    const readN = Object.keys(S.read).length;
    const ci = S.lastNode ? chOf(S.lastNode) : 0;
    const ch = D.chapters[ci];
    const checkedN = D.checkins.filter((id) => S.checked[id]).length;
    const chDoneN = D.chapters.filter((c, i) => chDone(i)).length;

    fill(v, 
      el("div", { class: "hero" }, [
        el("div", { class: "hero-top" }, [el("span", { class: "eyebrow", text: "一路向东 · Run East" }), el("span", { class: "tag is-demo", text: "可点击原型" })]),
        el("h1", { class: "wordmark", text: D.meta.name }),
        el("div", { class: "km" }, [el("b", { text: "42.195" }), el("span", { text: "KM" })]),
        el("p", { class: "slogan", text: D.meta.slogan }),
        el("p", { class: "slogan-sub", text: D.meta.sub }),
      ]),
      el("button", { type: "button", class: "scroll-band", "aria-label": "打开手绘长卷", onclick: () => go("book") }, [
        el("img", { class: "scroll-band-img", src: D.scroll.thumb, alt: "" }),
        el("span", { class: "scroll-band-cta" }, ["打开光谷手绘长卷", ico("right")]),
      ]),
      el("div", { class: "view-pad", style: "padding-top:22px" }, [
        el("section", { class: "sec" }, [
          secH("读长卷 · 问 AI · 去探索"),
          el("div", { class: "paths" }, [
            el("button", { type: "button", class: "path", onclick: () => { go("book"); setChapter(ci, true); } }, [
              el("span", { class: "path-no n1", text: "读" }),
              el("div", { style: "min-width:0" }, [
                el("b", { text: readN ? "继续阅读" : "从序章读起" }),
                el("small", { text: `${ch.no}「${ch.title}」 · 已读 ${readN}/${D.stops.length} 个地标` }),
                el("div", { class: "path-prog" }, el("i", { style: `width:${(readN / D.stops.length) * 100}%` })),
              ]),
              ico("right"),
            ]),
            el("button", { type: "button", class: "path", onclick: () => openAI() }, [
              el("span", { class: "path-no n2", text: "问" }),
              el("div", { style: "min-width:0" }, [el("b", { text: "问光谷 AI" }), el("div", { class: "ask-box" }, ["光谷为什么叫光谷？", ico("send")])]),
              ico("right"),
            ]),
            el("button", { type: "button", class: "path", onclick: () => { roamSeg = "near"; go("roam"); } }, [
              el("span", { class: "path-no n3", text: "游" }),
              el("div", { style: "min-width:0" }, [el("b", { text: "去附近探索" }), el("small", { text: `附近的光谷 · 光芯屏端网打卡 ${checkedN}/5` })]),
              ico("right"),
            ]),
          ]),
        ]),
        el("section", { class: "sec" }, [
          secH("精选产业故事", "产业星图", () => go("star")),
          el("div", { class: "row-scroll" }, D.stories.map((s) => el("button", { type: "button", class: "story-card", onclick: () => openStory(s.year) }, [
            el("img", { src: `assets/history/${s.img}.jpg`, alt: "", loading: "lazy" }),
            el("div", null, [el("span", { class: "glyph", text: `${CAT[s.cat].glyph} · ${CAT[s.cat].name}` }), el("b", { text: s.title }), el("small", { text: s.sub })]),
          ]))),
        ]),
        el("section", { class: "sec" }, [
          secH("推荐地标", "光谷漫游", () => go("roam")),
          el("div", { class: "row-scroll" }, raceStops.filter((p) => p.img).map((p) => el("button", { type: "button", class: "lm-card", onclick: () => openPoi(p.id) }, [
            el("div", { class: "lm-img" }, el("img", { src: `assets/landmark/${p.img}.png`, alt: "", loading: "lazy" })),
            el("b", { text: p.name }), el("small", { text: `赛道 ${p.km} km · ${p.tag}` }),
          ]))),
        ]),
        el("button", { type: "button", class: "cocreate", onclick: () => { go("star"); setTimeout(() => { const j = $("#join"); if (j) j.scrollIntoView({ behavior: "smooth" }); }, 60); } }, [
          el("span", { class: "tag", text: "企业共创专题 · 示意" }),
          el("b", { text: "把你的企业故事，画进这条 42.195 公里" }),
          el("p", { text: "光谷企业可以和长卷共创专属故事节点、开通企业数字展厅和企业 AI 问答。了解合作方式 →" }),
        ]),
        el("section", { class: "sec" }, [
          secH("探索活动"),
          el("div", { class: "act-list" }, [
            el("button", { type: "button", class: "act", onclick: () => { roamSeg = "check"; go("roam"); } }, [el("b", { text: "点亮「光芯屏端网」" }), el("small", { text: "到五个产业地标打卡，集齐五枚徽章" }), el("span", { class: "act-meter", text: `${checkedN}/5` })]),
            el("button", { type: "button", class: "act", onclick: () => go("book") }, [el("b", { text: "读完长卷八章" }), el("small", { text: "每读完一章得一枚章节徽章" }), el("span", { class: "act-meter", text: `${chDoneN}/8` })]),
            el("button", { type: "button", class: "act", onclick: () => toast("示例活动，具体安排待运营方确认") }, [el("b", { text: "跑者故事征集" }), el("small", { text: "示例 · 晒出你的 42.195 公里，入选故事进长卷终章" }), el("span", { class: "act-meter", text: "示例" })]),
          ]),
        ]),
        el("p", { class: "note", text: `赛事信息：${D.race.name} · ${D.race.date} · ${D.race.route}（${D.race.source}）。章节划分、推荐路线、活动和共创专题为示意，待甲方确认。` }),
      ])
    );
  }

  // ======================================================================
  // 01 数字绘本
  // ======================================================================
  const ZOOMS = [1, 1.6, 2.4, 3.4];
  const B = { built: false, z: 0, ch: 0, lock: 0 };
  const chStart = D.chapters.map((c, i) => (i === 0 ? 0 : Math.min(...stopsOf(i).map((s) => s.r[0])) - 0.012));

  function buildBook() {
    const v = $("#v-book");
    B.viewer = el("div", { class: "viewer", tabindex: "0", "aria-label": "长卷，可横向滚动" });
    B.strip = el("div", { class: "strip" });
    D.scroll.tiles.forEach((t) => B.strip.append(el("img", { src: t.src, alt: "", "data-w": t.w, draggable: "false" })));
    const W = D.scroll.w, H = D.scroll.h;
    D.stops.forEach((p) => {
      const b = el("button", { type: "button", class: "hs", "data-id": p.id, "aria-label": `${p.name}：${p.t}`, style: `left:${p.r[0] * 100}%;top:${p.r[1] * 100}%;width:${p.r[2] * 100}%;height:${p.r[3] * 100}%` });
      b.onclick = () => { if (!B.dragged()) openStop(p.id); };
      B.strip.append(b);
    });
    B.viewer.append(B.strip);
    B.dragged = dragPan(B.viewer);
    B.level = el("span", { class: "zoom-level" });
    B.zin = el("button", { type: "button", "aria-label": "放大", onclick: () => zoom(1) }, ico("plus"));
    B.zout = el("button", { type: "button", "aria-label": "缩小", onclick: () => zoom(-1) }, ico("minus"));
    B.win = el("div", { class: "mini-win" });
    B.mini = el("div", { class: "mini", role: "slider", "aria-label": "长卷位置" }, [el("div", { class: "mini-bar" }), B.win,
      ...D.scroll.kms.filter(([k]) => [0, 8, 16, 22, 30, 40].includes(k)).map(([k, x]) => el("span", { class: "mini-tick", style: `left:${Math.min(94, Math.max(4, x * 100))}%`, text: k + " KM" }))]);
    const seek = (e) => { const r = B.mini.getBoundingClientRect(); const f = (e.clientX - r.left) / r.width; B.viewer.scrollLeft = f * B.viewer.scrollWidth - B.viewer.clientWidth / 2; };
    let md = false;
    B.mini.addEventListener("pointerdown", (e) => { md = true; B.mini.setPointerCapture(e.pointerId); seek(e); });
    B.mini.addEventListener("pointermove", (e) => { if (md) seek(e); });
    B.mini.addEventListener("pointerup", () => { md = false; });
    B.chips = el("div", { class: "chips chapters", role: "tablist" }, D.chapters.map((c, i) => el("button", { type: "button", class: "chapter-chip", "data-i": i, onclick: () => setChapter(i, true) }, [el("small", { text: c.no }), el("b", { text: c.title })])));
    B.panel = el("div", { class: "chapter-panel" });
    const listen = el("button", { type: "button", class: "icon-btn", "aria-label": "听本章导读", "aria-pressed": "false" }, ico("sound"));
    listen.onclick = () => { const c = D.chapters[B.ch]; speak(`${c.no}，${c.title}。${c.intro}`, listen); };
    fill(v, 
      vh("数字绘本", "光谷手绘长卷 · 一路向东 42.195 公里", [listen]),
      B.chips,
      el("div", { class: "viewer-wrap" }, [B.viewer, B.level, el("div", { class: "zoom" }, [B.zin, B.zout])]),
      B.mini,
      B.panel,
      el("div", { style: "height:96px" })
    );
    B.viewer.addEventListener("scroll", onBookScroll, { passive: true });
    window.addEventListener("resize", () => { if (cur === "book") layoutBook(); });
    B.built = true;
  }
  function layoutBook(keepFrac) {
    const vw = B.viewer;
    const f = keepFrac != null ? keepFrac : (vw.scrollLeft + vw.clientWidth / 2) / (vw.scrollWidth || 1);
    const h = vw.clientHeight * ZOOMS[B.z];
    const s = h / D.scroll.h;
    B.strip.style.height = h + "px";
    B.strip.style.width = D.scroll.w * s + "px";
    B.strip.querySelectorAll("img").forEach((im) => { im.style.width = im.dataset.w * s + "px"; });
    vw.scrollLeft = f * D.scroll.w * s - vw.clientWidth / 2;
    B.level.textContent = ZOOMS[B.z] + "×";
    B.zin.disabled = B.z === ZOOMS.length - 1;
    B.zout.disabled = B.z === 0;
    updateMini();
  }
  function zoom(d, center) {
    const nz = Math.max(0, Math.min(ZOOMS.length - 1, B.z + d));
    if (nz === B.z) return;
    const vw = B.viewer;
    const fy = (vw.scrollTop + vw.clientHeight / 2) / (vw.scrollHeight || 1);
    B.z = nz;
    layoutBook(center);
    vw.scrollTop = fy * vw.scrollHeight - vw.clientHeight / 2;
  }
  function updateMini() {
    const vw = B.viewer;
    const w = vw.scrollWidth || 1;
    B.win.style.left = (vw.scrollLeft / w) * 100 + "%";
    B.win.style.width = Math.max(2, (vw.clientWidth / w) * 100) + "%";
  }
  let bookT;
  function onBookScroll() {
    updateMini();
    clearTimeout(bookT);
    bookT = setTimeout(() => {
      if (Date.now() < B.lock) return;
      const vw = B.viewer;
      const f = (vw.scrollLeft + vw.clientWidth / 2) / vw.scrollWidth;
      let i = 0;
      chStart.forEach((s, k) => { if (f >= s) i = k; });
      if (i !== B.ch) setChapter(i, false);
    }, 140);
  }
  function setChapter(i, scroll) {
    if (!B.built) buildBook();
    B.ch = i;
    B.chips.querySelectorAll(".chapter-chip").forEach((c, k) => {
      c.setAttribute("aria-pressed", String(k === i));
      c.classList.toggle("is-done", chDone(k));
    });
    const chip = B.chips.children[i];
    B.chips.scrollTo({ left: chip.offsetLeft - 16, behavior: "smooth" });
    renderChapterPanel();
    if (scroll && B.viewer.clientWidth) {
      B.lock = Date.now() + 900;
      B.viewer.scrollTo({ left: chStart[i] * B.viewer.scrollWidth - 8, behavior: "smooth" });
    }
  }
  function renderChapterPanel() {
    const c = D.chapters[B.ch];
    const ns = stopsOf(B.ch);
    const readN = ns.filter((n) => S.read[n.id]).length;
    fill(B.panel, 
      el("div", { class: "chapter-no", text: `${c.no} · 已读 ${readN}/${ns.length}` }),
      el("h2", { class: "chapter-title", text: c.title }),
      el("p", { class: "chapter-theme", text: c.theme }),
      el("p", { class: "chapter-intro", text: c.intro }),
      el("div", { class: "chapter-actions" }, [
        el("button", { type: "button", class: "btn small", onclick: () => showStop((ns.find((n) => !S.read[n.id]) || ns[0]).id) }, [ico("book"), readN ? "接着读" : "从这一章读起"]),
        speakBtn(`${c.no}，${c.title}。${c.intro}`, "听导读"),
        el("button", { type: "button", class: "btn ghost small", onclick: () => openAI(`讲讲长卷${c.no}「${c.title}」`) }, [ico("chat"), "问 AI"]),
      ]),
      B.ch === D.chapters.length - 1 ? el("div", { class: "race-card" }, [
        el("span", { class: "eyebrow", text: "2026 光谷马拉松" }),
        el("b", { text: `${D.race.date} · ${D.race.runners}` }),
        el("p", { class: "note", text: `${D.race.route}。${D.race.story}` }),
        el("span", { class: "note", text: `来源：${D.race.source}` }),
      ]) : null,
      el("div", { class: "node-list" }, ns.map((n) => el("button", { type: "button", class: "node-item" + (S.read[n.id] ? " is-read" : ""), onclick: () => showStop(n.id) }, [
        el("span", { class: "yr", text: String(D.stops.indexOf(n) + 1).padStart(2, "0") }), el("p", null, [el("b", { text: n.name }), ` · ${n.seg}　${n.t}`]), ico("right"),
      ])))
    );
  }
  function showBook() {
    if (!B.built) buildBook();
    requestAnimationFrame(() => {
      if (!B.strip.style.height || B.strip.offsetHeight !== Math.round(B.viewer.clientHeight * ZOOMS[B.z])) layoutBook(B.strip.style.height ? null : chStart[B.ch] + 0.03);
      setChapter(B.ch, false);
      markHotspots();
    });
  }
  function markHotspots(on) {
    B.strip.querySelectorAll(".hs").forEach((h) => { h.classList.toggle("is-read", !!S.read[h.dataset.id]); h.classList.toggle("is-on", h.dataset.id === on); });
  }
  // 「点击长卷上的节点，画面定位并放大该区域，打开故事卡片」
  function showStop(id) {
    const p = SPOT[id];
    if (cur !== "book") go("book");
    else if (!$("#page").hidden) closePage();
    requestAnimationFrame(() => requestAnimationFrame(() => {
      if (B.z < 2) { B.z = 2; layoutBook(p.r[0]); }
      const vw = B.viewer;
      B.lock = Date.now() + 900;
      vw.scrollTo({ left: (p.r[0] + p.r[2] / 2) * vw.scrollWidth - vw.clientWidth / 2, top: (p.r[1] + p.r[3] / 2) * vw.scrollHeight - vw.clientHeight / 2, behavior: "smooth" });
      const ci = chOf(id);
      if (ci !== B.ch) setChapter(ci, false);
      openStop(id);
    }));
  }
  function openStop(id) {
    const p = SPOT[id];
    const ci = chOf(id);
    const c = D.chapters[ci];
    const wasDone = chDone(ci);
    S.read[id] = true; S.lastNode = id; save();
    if (!wasDone && chDone(ci)) { addTrail("badge", `读完${c.no}「${c.title}」，获得章节徽章`); setTimeout(() => toast(`读完${c.no}，点亮「${chGlyph(c)}」章节徽章`), 400); }
    if (B.built) { markHotspots(id); setChapter(ci, false); }
    const idx = D.stops.indexOf(p);
    const prev = D.stops[idx - 1], next = D.stops[idx + 1];
    const cos = coInText(p.name + p.t);
    const pois = cos.map((co) => co.poi && POI[co.poi]).filter(Boolean);
    const go2 = (n) => (cur === "book" ? showStop(n.id) : openStop(n.id));
    openSheet([
      closeX(),
      el("div", { class: "story-head" }, [el("span", { class: "story-seg", text: p.seg }), el("span", { class: "story-ch", text: `${c.no}「${c.title}」` })]),
      el("h2", { class: "story-name", text: p.name }),
      el("p", { class: "story-text", text: p.t }),
      el("div", { class: "actions" }, [
        speakBtn(`${p.name}。${p.t}`),
        favBtn("stop", id, p.name),
        el("button", { type: "button", class: "btn ghost small", onclick: () => openAI(`讲讲${p.name}`) }, [ico("chat"), "问 AI"]),
        cur !== "book" ? el("button", { type: "button", class: "btn ghost small", onclick: () => showStop(id) }, [ico("eye"), "在长卷上看"]) : null,
      ]),
      cos.length || pois.length ? el("div", { class: "sec" }, [
        el("div", { class: "cites-h", text: "延伸阅读" }),
        el("div", { class: "co-list" }, [
          ...cos.map((co) => coItem(co)),
          ...pois.map((x) => el("button", { type: "button", class: "co-item", onclick: () => openPoi(x.id) }, [
            el("span", { class: "badge small is-on", style: "--b:#2f6fb3", text: x.tag }), el("div", null, [el("b", { text: `地图上的${x.name}` }), el("small", { text: `赛道 ${x.km} km · 光谷漫游` })]), ico("right"),
          ])),
        ]),
      ]) : null,
      el("div", { class: "pager" }, [
        el("button", { type: "button", class: "btn ghost", disabled: !prev, onclick: () => go2(prev) }, [ico("left"), prev ? prev.name.split(" · ")[0] : "已是开头"]),
        el("button", { type: "button", class: "btn", disabled: !next, onclick: () => go2(next) }, [next ? next.name.split(" · ")[0] : "已是终点", ico("right")]),
      ]),
      el("div", { class: "src" }, [el("span", { text: `来源：${D.scroll.source}原文` }), el("span", { text: "长卷文字 · 逐字抄录" })]),
    ]);
  }
  // 光谷大事记（年份）：新长卷不按年份排，只出故事卡
  function openStory(y) {
    const n = NODE[y];
    const idx = D.nodes.indexOf(n);
    const prev = D.nodes[idx - 1], next = D.nodes[idx + 1];
    const cos = coInText(n.t);
    const pois = cos.map((co) => co.poi && POI[co.poi]).filter(Boolean);
    openSheet([
      closeX(),
      el("div", { class: "story-head" }, [el("span", { class: "story-year", text: y }), el("span", { class: "story-ch", text: "光谷大事记" })]),
      n.img ? el("img", { class: "story-photo", src: `assets/history/${n.img}.jpg`, alt: `${y} 年的照片` }) : null,
      el("p", { class: "story-text", text: n.t }),
      el("div", { class: "actions" }, [
        speakBtn(`${y} 年。${n.t}`),
        favBtn("node", y, `${y} · ${n.t.slice(0, 18)}…`),
        el("button", { type: "button", class: "btn ghost small", onclick: () => openAI(`${y} 年发生了什么？`) }, [ico("chat"), "问 AI"]),
      ]),
      cos.length || pois.length ? el("div", { class: "sec" }, [
        el("div", { class: "cites-h", text: "延伸阅读" }),
        el("div", { class: "co-list" }, [
          ...cos.map((co) => coItem(co)),
          ...pois.map((p) => el("button", { type: "button", class: "co-item", onclick: () => openPoi(p.id) }, [
            el("span", { class: "badge small is-on", style: "--b:#2f6fb3", text: p.tag }), el("div", null, [el("b", { text: `地图上的${p.name}` }), el("small", { text: `赛道 ${p.km} km · 光谷漫游` })]), ico("right"),
          ])),
        ]),
      ]) : null,
      el("div", { class: "pager" }, [
        el("button", { type: "button", class: "btn ghost", disabled: !prev, onclick: () => openStory(prev.y) }, [ico("left"), prev ? prev.y : "已是开头"]),
        el("button", { type: "button", class: "btn", disabled: !next, onclick: () => openStory(next.y) }, [next ? next.y : "已是结尾", ico("right")]),
      ]),
      el("div", { class: "src" }, [el("span", { text: "来源：甲方《追光 50 年》长卷原文" }), el("span", { text: "历史事实 · 已核对原文" })]),
    ]);
  }
  function coItem(co) {
    return el("button", { type: "button", class: "co-item", onclick: () => openHall(co.id) }, [
      el("span", { class: "badge small is-on", style: `--b:${COLOR[co.cat]}`, text: CAT[co.cat].glyph }),
      el("div", { style: "min-width:0" }, [el("b", { text: co.name }), el("small", { text: `${co.type} · ${co.role}` })]),
      ico("right"),
    ]);
  }

  // ======================================================================
  // 02 光谷漫游
  // ======================================================================
  let roamSeg = "near";
  const R = { built: false, kind: "", route: null, along: "online", voice: false };
  function buildRoam() {
    const v = $("#v-roam");
    R.map = el("div", { class: "map", "aria-label": "光谷地图，可横向滚动" });
    R.inner = el("div", { class: "map-inner" });
    R.inner.append(el("img", { src: D.map.src, alt: "2026 光谷马拉松城市休闲指南图", draggable: "false" }));
    R.svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    R.svg.setAttribute("class", "map-route");
    R.svg.setAttribute("viewBox", `0 0 ${D.map.w} ${D.map.h}`);
    R.svg.setAttribute("preserveAspectRatio", "none");
    R.inner.append(R.svg);
    R.pins = {};
    D.pois.forEach((p) => {
      const label = p.km != null ? (p.tag.length === 1 ? p.tag : p.tag[0]) : p.id;
      const pin = el("button", { type: "button", class: `pin k-${p.kind}`, "aria-label": p.name, style: `left:${(p.xy[0] / D.map.w) * 100}%;top:${(p.xy[1] / D.map.h) * 100}%` },
        el("span", { class: "pin-head" + (p.km == null ? " small" : ""), text: p.km == null ? "" : label }));
      pin.onclick = () => { if (!R.dragged()) openPoi(p.id); };
      R.pins[p.id] = pin;
      R.inner.append(pin);
    });
    R.me = el("span", { class: "me-dot", "aria-label": D.map.meName, style: `left:${(D.map.me[0] / D.map.w) * 100}%;top:${(D.map.me[1] / D.map.h) * 100}%` });
    R.inner.append(R.me);
    R.map.append(R.inner);
    R.dragged = dragPan(R.map);
    R.loc = el("button", { type: "button", "aria-label": "我的位置", onclick: () => { if (S.located) centerMap(D.map.me); else { roamSeg = "near"; renderRoamPanel(); } } }, ico("locate"));
    R.voiceBtn = el("button", { type: "button", "aria-label": "语音导览", "aria-pressed": "false" }, ico("sound"));
    R.voiceBtn.onclick = () => { R.voice = !R.voice; R.voiceBtn.setAttribute("aria-pressed", String(R.voice)); if (!R.voice) stopSpeak(); toast(R.voice ? "语音导览已开：点地标会自动讲解" : "语音导览已关"); };
    R.seg = el("div", { class: "seg", role: "tablist" }, [["near", "附近"], ["along", "沿线"], ["route", "路线"], ["check", "打卡"]].map(([k, t]) =>
      el("button", { type: "button", "data-k": k, onclick: () => { roamSeg = k; renderRoamPanel(); } }, t)));
    R.panel = el("div", { class: "roam-panel" });
    fill(v, 
      vh("光谷漫游", "从线上阅读走向线下探索"),
      el("div", { class: "map-wrap" }, [R.map, el("div", { class: "map-tools" }, [R.loc, R.voiceBtn]),
        el("div", { class: "map-legend" }, [["产业地标", "var(--dawn)"], ["城市与文化", "#2f6fb3"], ["运动休闲", "var(--leaf)"]].map(([t, c]) => el("span", null, [el("i", { style: `background:${c}` }), t])))]),
      R.seg, R.panel, el("div", { style: "height:96px" })
    );
    window.addEventListener("resize", () => { if (cur === "roam") layoutMap(); });
    R.built = true;
  }
  function layoutMap() { const h = R.map.clientHeight; if (h) R.inner.style.width = (h * 2095) / 609 + "px"; }
  function centerMap(xy, smooth = true) { R.map.scrollTo({ left: (xy[0] / D.map.w) * R.inner.offsetWidth - R.map.clientWidth / 2, behavior: smooth ? "smooth" : "auto" }); }
  function showRoam() {
    if (!R.built) buildRoam();
    requestAnimationFrame(() => { const first = !R.inner.style.width; layoutMap(); if (first) centerMap(S.located ? D.map.me : POI.valley.xy, false); renderRoamPanel(); });
  }
  function paintPins() {
    const rt = R.route && D.routes.find((r) => r.id === R.route);
    D.pois.forEach((p) => {
      const pin = R.pins[p.id];
      pin.classList.toggle("is-checked", !!S.checked[p.id]);
      const dim = (R.kind && p.kind !== R.kind) || (rt && !rt.stops.includes(p.id)) || (roamSeg === "check" && !D.checkins.includes(p.id)) || (roamSeg === "along" && p.km == null);
      pin.classList.toggle("is-dim", !!dim);
    });
    R.me.hidden = !S.located;
    R.loc.setAttribute("aria-pressed", String(S.located));
    R.svg.innerHTML = rt ? `<polyline points="${rt.stops.map((id) => POI[id].xy.join(",")).join(" ")}" fill="none" stroke="#1c2620" stroke-width="4" stroke-dasharray="10 8" stroke-linecap="round" stroke-linejoin="round" vector-effect="non-scaling-stroke"/>` : "";
  }
  function renderRoamPanel() {
    if (!R.built) return;
    R.seg.querySelectorAll("button").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.k === roamSeg)));
    if (roamSeg !== "route") R.route = null;
    const p = R.panel;
    p.replaceChildren();
    if (roamSeg === "near") {
      if (!S.located) {
        p.append(el("div", { class: "perm" }, [
          el("b", { text: "用你的位置，找附近的光谷" }),
          el("p", { class: "note", text: "只在你使用「附近」时定位一次，不在后台记录。原型用模拟位置：" + D.map.meName + "。" }),
          el("div", { class: "actions" }, [
            el("button", { type: "button", class: "btn", onclick: () => { S.located = true; save(); centerMap(D.map.me); renderRoamPanel(); } }, [ico("locate"), "允许定位（模拟）"]),
            el("button", { type: "button", class: "btn ghost", onclick: () => { roamSeg = "along"; renderRoamPanel(); } }, "先不用，手动浏览"),
          ]),
        ]));
      } else {
        const list = D.pois.filter((x) => !R.kind || x.kind === R.kind).map((x) => [x, distOf(x)]).sort((a, b) => a[1] - b[1]).slice(0, 8);
        p.append(
          el("div", { class: "chips" }, [["", "全部"], ...D.kinds.map((k) => [k.id, k.name])].map(([id, t]) => el("button", { type: "button", class: "chip", "aria-pressed": String(R.kind === id), onclick: () => { R.kind = id; renderRoamPanel(); } }, t))),
          el("div", { class: "poi-list" }, list.map(([x, d]) => poiItem(x, el("span", { class: "dist" }, [km1(d), el("small", { text: "km" })])))),
          el("p", { class: "note", text: "距离按地图直线估算，仅作示意；开放时间等信息需有可靠来源后再展示。" })
        );
      }
    } else if (roamSeg === "along") {
      p.append(
        el("div", { class: "chips" }, [["online", "线上浏览"], ["offline", "线下导航"]].map(([k, t]) => el("button", { type: "button", class: "chip", "aria-pressed": String(R.along === k), onclick: () => { R.along = k; renderRoamPanel(); } }, t))),
        el("div", { class: "km-line" }, raceStops.map((x) => el("button", { type: "button", class: "km-item", onclick: () => {
          if (R.along === "offline") toast(`正式版会调起地图导航到「${x.name}」`);
          else { centerMap(x.xy); openPoi(x.id); }
        } }, [
          el("span", { class: "k" }, [x.km === 42.195 ? "42.195" : x.km, el("small", { class: "note", text: " km" })]),
          el("div", { style: "min-width:0" }, [el("b", { text: x.name }), el("div", { class: "note", text: x.tag + (x.demo ? " · 位置示意" : "") })]),
          S.checked[x.id] ? el("span", { class: "tag is-ok", text: "已打卡" }) : ico(R.along === "offline" ? "nav" : "right"),
        ]))),
        el("p", { class: "note", text: "按马拉松赛道里程排列。起终点、光谷广场、大悦城取自官方赛道图，其余位置为示意，待确认。" })
      );
    } else if (roamSeg === "route") {
      p.append(
        ...D.routes.map((r) => el("button", { type: "button", class: "route-card" + (R.route === r.id ? " is-on" : ""), onclick: () => {
          R.route = R.route === r.id ? null : r.id;
          if (R.route) centerMap(POI[r.stops[0]].xy);
          renderRoamPanel();
        } }, [
          el("header", null, [el("span", { class: "t", text: r.time }), el("b", { text: r.name }), el("span", { class: "tag", text: r.mode })]),
          el("p", { text: r.text }),
          el("div", { class: "route-stops" }, r.stops.map((id) => el("span", { text: POI[id].name }))),
        ])),
        el("p", { class: "note", text: "推荐路线为示意，步行距离与可达性待实地核实。点一条路线，地图上会画出经过的点。" })
      );
    } else {
      const n = D.checkins.filter((id) => S.checked[id]).length;
      p.append(
        el("div", { class: "sec-h" }, [el("h2", { text: "点亮「光芯屏端网」" }), el("span", { class: "more", text: `${n}/5` })]),
        el("div", { class: "badge-row" }, D.checkins.map((id, i) => el("button", { type: "button", class: "ck", onclick: () => { centerMap(POI[id].xy); openPoi(id); } }, [
          el("span", { class: "badge" + (S.checked[id] ? " is-on" : ""), style: `--b:${BADGE_C[i * 2]}`, text: POI[id].tag }),
          el("small", { text: POI[id].name }),
        ]))),
        el("div", { class: "ways" }, [
          el("b", { text: "三种点亮方式（定位不是唯一方式）" }),
          el("ul", null, [
            el("li", { text: "到达地标附近，用定位确认（需你授权，只用一次）" }),
            el("li", { text: "在地标现场碰一下 NFC 卡或扫码" }),
            el("li", { text: "到不了现场？读完长卷里对应的章节，点亮「线上版」徽章" }),
          ]),
        ])
      );
    }
    paintPins();
  }
  function poiItem(x, right) {
    return el("button", { type: "button", class: "poi-item", onclick: () => { centerMap(x.xy); openPoi(x.id); } }, [
      el("span", { class: `pin-head k-${x.kind}`, text: x.km != null ? (x.tag.length === 1 ? x.tag : x.tag[0]) : x.id }),
      el("div", { style: "min-width:0" }, [el("b", { text: x.name }), el("small", { text: `${KIND[x.kind].name} · ${x.tag}` + (x.km != null ? ` · 赛道 ${x.km} km` : "") })]),
      right,
    ]);
  }
  function poiStory(p) { return p.story || `${p.tag}好去处，编号 ${p.id}，取自《2026 光谷马拉松城市休闲指南图》。`; }
  function openPoi(id) {
    const p = POI[id];
    if (R.built) Object.values(R.pins).forEach((pin) => pin.classList.toggle("is-on", pin === R.pins[id]));
    const co = p.co && CO[p.co];
    const canCheck = D.checkins.includes(id);
    const ck = el("button", { type: "button", class: "btn", disabled: !!S.checked[id] }, [ico("check"), S.checked[id] ? "已打卡" : "我已到达，打卡（模拟）"]);
    ck.onclick = () => {
      S.checked[id] = true;
      addTrail("visit", `在${p.name}打卡，点亮「${p.tag}」徽章`);
      ck.disabled = true;
      fill(ck, ico("check"), "已打卡");
      toast(`点亮「${p.tag}」徽章！`);
      if (cur === "roam") renderRoamPanel();
    };
    const listen = speakBtn(`${p.name}。${poiStory(p)}`, "听导览");
    openSheet([
      closeX(),
      el("div", { class: "actions" }, [el("span", { class: "tag", text: KIND[p.kind].name }), el("span", { class: "tag", text: p.tag }), p.demo ? el("span", { class: "tag is-demo", text: "位置示意" }) : null]),
      el("h2", { class: "chapter-title", text: p.name }),
      p.img ? el("img", { class: "story-photo", style: "object-fit:contain;padding:8px", src: `assets/landmark/${p.img}.png`, alt: "" }) : null,
      el("p", { class: "story-text", style: "font-size:16px", text: poiStory(p) }),
      el("dl", { class: "kv" }, [
        p.km != null ? [el("dt", { text: "赛道里程" }), el("dd", { text: `${p.km} km` })] : null,
        S.located ? [el("dt", { text: "离你" }), el("dd", { text: `约 ${km1(distOf(p))} km（模拟定位）` })] : null,
        [el("dt", { text: "开放信息" }), el("dd", { text: "待核实，核实前不展示" })],
      ]),
      canCheck ? ck : null,
      el("div", { class: "actions" }, [
        listen,
        el("button", { type: "button", class: "btn ghost small", onclick: () => toast(`正式版会调起地图导航到「${p.name}」`) }, [ico("nav"), "导航"]),
        favBtn("poi", id, p.name),
        el("button", { type: "button", class: "btn ghost small", onclick: () => openAI(`介绍一下${p.name}`) }, [ico("chat"), "问 AI"]),
      ]),
      co ? coItem(co) : null,
      el("div", { class: "src" }, [el("span", { text: "底图：《2026 光谷马拉松城市休闲指南图》" })]),
    ]);
    if (R.voice) speak(`${p.name}。${poiStory(p)}`, listen);
  }

  // ======================================================================
  // 04 产业星图 + 企业数字展厅
  // ======================================================================
  const ST = { cat: "", q: "" };
  function renderStar() {
    const v = $("#v-star");
    const cx = 200, cy = 172, Rr = 88;
    let svg = "";
    D.cats.forEach((c, i) => {
      const a = -Math.PI / 2 + (i * Math.PI * 2) / D.cats.length;
      c._x = cx + Rr * Math.cos(a); c._y = cy + Rr * Math.sin(a); c._a = a;
    });
    const on = (c) => !ST.cat || ST.cat === c;
    D.cats.forEach((c) => { svg += `<line x1="${cx}" y1="${cy}" x2="${c._x}" y2="${c._y}" stroke="${COLOR[c.id]}" stroke-opacity="${on(c.id) ? 0.55 : 0.15}" stroke-width="1.5"/>`; });
    D.cats.forEach((c) => {
      const cos = D.companies.filter((x) => x.cat === c.id);
      cos.forEach((x, j) => {
        const a = c._a + (j - (cos.length - 1) / 2) * 0.5;
        x._x = c._x + 52 * Math.cos(a); x._y = c._y + 52 * Math.sin(a); x._cos = Math.cos(a);
      });
    });
    D.links.forEach((l) => {
      const a = CO[l.from], b = CO[l.to];
      svg += `<path d="M${a._x} ${a._y} Q${(a._x + b._x) / 2 + 20} ${(a._y + b._y) / 2 - 20} ${b._x} ${b._y}" fill="none" stroke="#eec443" stroke-width="1.2" stroke-dasharray="3 3" opacity="${on(a.cat) ? 0.9 : 0.25}"/>`;
    });
    D.cats.forEach((c) => {
      D.companies.filter((x) => x.cat === c.id).forEach((x) => {
        svg += `<line x1="${c._x}" y1="${c._y}" x2="${x._x}" y2="${x._y}" stroke="#9fb3a6" stroke-opacity="${on(c.id) ? 0.35 : 0.1}"/>`;
        const short = x.name.replace("（武汉）", "").replace("武汉总部", "").replace(/^武汉|^湖北/, "");
        svg += `<g class="sm-node" data-co="${x.id}" opacity="${on(c.id) ? 1 : 0.25}"><circle cx="${x._x}" cy="${x._y}" r="9" fill="transparent"/><circle cx="${x._x}" cy="${x._y}" r="${x.type === "企业" ? 3.2 : 4}" fill="#f3efd6"${x.type === "企业" ? "" : ` stroke="${COLOR[c.id]}" stroke-width="2"`}/>` +
          (ST.cat ? `<text x="${x._x + (x._cos > 0.3 ? 7 : x._cos < -0.3 ? -7 : 0)}" y="${x._y + (Math.abs(x._cos) > 0.3 ? 3 : 14)}" text-anchor="${x._cos > 0.3 ? "start" : x._cos < -0.3 ? "end" : "middle"}" font-size="8.5" fill="#f3efd6">${short}</text>` : "") + `</g>`;
      });
    });
    D.cats.forEach((c) => {
      svg += `<g class="sm-node" data-cat="${c.id}" opacity="${on(c.id) ? 1 : 0.4}"><circle cx="${c._x}" cy="${c._y}" r="${ST.cat === c.id ? 22 : 18}" fill="${COLOR[c.id]}"/>` +
        `<text x="${c._x}" y="${c._y + 5.5}" text-anchor="middle" font-size="15" font-weight="900" fill="#fff" style="font-family:var(--f-display)">${c.glyph}</text>` +
        `<text x="${c._x}" y="${c._y + (c._y > cy + 5 ? -27 : 35)}" text-anchor="middle" font-size="10" fill="#f3efd6">${c.name}</text></g>`;
    });
    svg += `<circle cx="${cx}" cy="${cy}" r="26" fill="url(#smg)"/><text x="${cx}" y="${cy + 6}" text-anchor="middle" font-size="16" font-weight="900" fill="#12201a" style="font-family:var(--f-display)">光谷</text>`;
    const box = el("div", { class: "starmap" }, [
      el("div", { class: "sm-cap" }, [el("b", { text: ST.cat ? CAT[ST.cat].name : "光谷产业结构" }), ST.cat ? "点星星看企业展厅" : "点产业看专题 · 实线为分类，虚线为长卷写明的关系"]),
    ]);
    box.insertAdjacentHTML("beforeend", `<svg viewBox="0 0 400 372" role="img" aria-label="产业星图"><defs><radialGradient id="smg"><stop offset="0" stop-color="#f3efd6"/><stop offset="1" stop-color="#eec443"/></radialGradient></defs><g transform="translate(0 28)">${svg}</g></svg>`);
    box.querySelectorAll(".sm-node").forEach((g) => {
      g.addEventListener("click", () => { if (g.dataset.cat) { ST.cat = ST.cat === g.dataset.cat ? "" : g.dataset.cat; renderStar(); } else openHall(g.dataset.co); });
    });

    const c = ST.cat && CAT[ST.cat];
    const search = el("input", { type: "search", placeholder: "搜企业、技术、产业", value: ST.q, "aria-label": "搜索企业" });
    search.addEventListener("input", () => { ST.q = search.value.trim(); renderList(); });
    const coList = el("div", { class: "co-list" });
    function renderList() {
      const l = D.companies.filter((x) => (!ST.cat || x.cat === ST.cat) && (!ST.q || (x.name + x.role + x.intro + CAT[x.cat].name).includes(ST.q)));
      fill(coList, ...(l.length ? l.map(coItem) : [el("p", { class: "note", text: "没有找到。完整企业名录接入内容管理后台后补齐。" })]));
    }
    const top = v.scrollTop;
    fill(v, 
      vh("产业星图", "光谷产业结构 · 企业档案 · 数字展厅"),
      el("div", { class: "chips", style: "padding:0 var(--gut) 12px" }, [["", "全部"], ...D.cats.map((x) => [x.id, x.name])].map(([id, t]) =>
        el("button", { type: "button", class: "chip", "aria-pressed": String(ST.cat === id), onclick: () => { ST.cat = id; renderStar(); } }, t))),
      box,
      el("div", { class: "view-pad", style: "padding-top:18px" }, [
        c ? el("div", { class: "cat-card" }, [
          el("header", null, [el("span", { class: "badge is-on", style: `--b:${COLOR[c.id]}`, text: c.glyph }), el("b", { text: c.name + " 专题" })]),
          el("dl", null, [
            el("dt", { text: "展示内容" }), el("dd", { text: c.show }),
            el("dt", { text: "发展脉络" }), el("dd", { text: c.story }),
            el("dt", { text: "长卷节点" }), el("dd", null, el("div", { class: "actions" }, c.years.map((y) => el("button", { type: "button", class: "btn soft small", onclick: () => openStory(y) }, String(y))))),
          ]),
          el("p", { class: "note", text: "产业分类按甲方方案的 6 个方向组织，正式版以官方产业规划和企业资料为准。" }),
        ]) : el("p", { class: "note", text: "产业星图不只是企业名录：中心是光谷，6 颗大星是产业方向，小星是代表企业和科研平台（空心为平台）。点一颗看专题。" }),
        el("section", { class: "sec" }, [secH(c ? `${c.name} · 企业与平台` : "企业档案"), el("label", { class: "search" }, [ico("search"), search]), coList]),
        el("section", { class: "sec", id: "join" }, [
          el("div", { class: "join" }, [
            el("span", { class: "eyebrow", style: "color:#1c2620", text: "FOR ENTERPRISES" }),
            el("b", { text: "光谷企业，来长卷里讲你的故事" }),
            el("p", { text: "公众基础体验免费；企业侧提供明确、可交付、可衡量的服务。" }),
            el("button", { type: "button", class: "btn", style: "justify-self:start;background:#1c2620;color:#fff", onclick: openJoin }, "提交合作意向"),
          ]),
          el("div", { class: "svc" }, [
            ["企业数字展厅", "档案、故事、多媒体，以及招聘、活动、咨询、参观预约入口"],
            ["长卷故事共创", "把企业故事画进长卷，做成绘本里的专题节点"],
            ["企业 AI 问答", "只用企业审核过的资料，回答产品、技术、招聘和参观问题"],
            ["产业专题与数据", "专题曝光、阅读和到访数据，按月给企业报告"],
          ].map(([t, d], i) => el("div", { class: "svc-item" }, [el("span", { class: "n", text: "0" + (i + 1) }), el("div", null, [el("b", { text: t }), el("p", { text: d })])]))),
          el("p", { class: "note", text: "服务内容为方案建议，价格和权益待定。" }),
        ]),
      ])
    );
    renderList();
    v.scrollTop = top;
  }
  function openJoin() {
    const picked = new Set();
    const name = el("input", { class: "search", style: "width:100%;padding:0 12px", placeholder: "企业名称", required: true });
    const who = el("input", { class: "search", style: "width:100%;padding:0 12px", placeholder: "联系人和电话" });
    const f = el("form", { class: "sec" }, [
      el("h2", { class: "chapter-title", style: "font-size:22px", text: "提交合作意向" }),
      name, who,
      el("div", { class: "note", text: "感兴趣的服务（可多选）" }),
      el("div", { class: "actions" }, ["企业数字展厅", "长卷故事共创", "企业 AI 问答", "产业专题与数据"].map((t) => {
        const b = el("button", { type: "button", class: "chip", "aria-pressed": "false", text: t });
        b.onclick = () => { picked.has(t) ? picked.delete(t) : picked.add(t); b.setAttribute("aria-pressed", String(picked.has(t))); };
        return b;
      })),
      el("button", { type: "submit", class: "btn" }, "提交"),
      el("p", { class: "note", text: "原型不会真的发送。正式版提交给运营方，审核后联系企业。" }),
    ]);
    f.addEventListener("submit", (e) => { e.preventDefault(); if (!name.value.trim()) { name.focus(); return; } closeSheet(); toast(`已记下「${name.value.trim()}」的意向（原型，未发送）`); });
    openSheet([closeX(), f]);
  }
  function openHall(id) {
    const co = CO[id];
    const c = CAT[co.cat];
    const ys = D.nodes.filter((n) => co.keys.some((k) => n.t.includes(k)));
    const poi = co.poi && POI[co.poi];
    const body = [
      el("div", { class: "hall-hero", style: `--hall:${COLOR[co.cat]}`, "data-glyph": c.glyph }, [
        el("div", { class: "actions" }, [el("span", { class: "tag", text: co.type }), el("span", { class: "tag", text: c.name }), el("span", { class: "tag", text: "示例展厅" })]),
        el("h1", { text: co.name }),
        el("p", { text: co.role }),
      ]),
      el("div", { class: "hall-body" }, [
        el("section", { class: "sec" }, [secH("企业档案"), el("dl", { class: "kv" }, [
          el("dt", { text: "简介" }), el("dd", { text: co.intro }),
          el("dt", { text: "产业分类" }), el("dd", { text: `${c.name} · ${co.role}` }),
          el("dt", { text: "地理位置" }), el("dd", null, poi ? el("button", { type: "button", class: "more", style: "color:var(--pine)", onclick: () => { closePage(); go("roam"); setTimeout(() => { centerMap(poi.xy); openPoi(poi.id); }, 80); } }, [`${poi.name}（地图上看）`]) : "待企业提供"),
          el("dt", { text: "官方链接" }), el("dd", { text: "待企业提供" }),
        ])]),
        el("section", { class: "sec" }, [secH("企业故事 · 长卷里的它"), ys.length
          ? el("div", { class: "tl" }, ys.map((n) => el("button", { type: "button", onclick: () => openStory(n.y) }, [el("span", { class: "yr", text: n.y }), el("span", { text: n.t })])))
          : el("p", { class: "note", text: "长卷原文里还没有这家企业的节点，可通过「长卷故事共创」补充。" })]),
        el("section", { class: "sec" }, [secH("多媒体"), el("div", { class: "media-row" }, ["宣传片", "产品图片", "技术动画"].map((t) => el("div", { class: "media", text: `${t} · 待企业提供` })))]),
        el("section", { class: "sec" }, [secH("和企业连接"), el("div", { class: "connect" }, [["briefcase", "招聘"], ["calendar", "活动报名"], ["chat", "产品咨询"], ["building", "参观预约"]].map(([i, t]) =>
          el("button", { type: "button", onclick: () => toast(`「${t}」入口由企业开通后可用（示例）`) }, [ico(i), t])))]),
        el("section", { class: "sec" }, [secH("企业 AI 问答"), el("div", { class: "sugs" }, [`${co.name}是做什么的？`, `${co.name}能参观吗？`, `${co.name}在招聘吗？`].map((q) =>
          el("button", { type: "button", text: q, onclick: () => openAI(q) })))]),
        el("div", { class: "audit" }, [
          el("b", { text: "内容管理" }),
          el("span", { text: "资料来源：《追光 50 年》长卷原文 + 公开信息摘要" }),
          el("span", { text: `更新时间：${D.meta.kbDate}` }),
          el("span", { text: "审核状态：待企业确认。企业或运营方提交更新，平台审核后发布。" }),
        ]),
        el("div", { class: "actions" }, [favBtn("co", id, co.name)]),
      ]),
    ];
    openPage(co.name, "企业数字展厅 · 示例", body);
  }

  // ======================================================================
  // 03 光谷 AI
  // ======================================================================
  let sample = null, llmOff = false;
  (async () => { try { if (window.claude && typeof window.claude.use === "function") sample = await window.claude.use("sample"); } catch (e) { sample = null; } })();
  const AI = { chat: null, turns: [], busy: false };

  // 知识库条目：长卷原文、企业档案、地图地标、产业专题、赛事资料。正式版换成 RAG 检索审核过的知识库
  const KB = [
    ...D.stops.map((p) => ({ kind: "长卷原文", tag: "卷", label: p.name, text: `${p.name}（长卷 ${p.seg}）：${p.t}`, keys: [p.name.split(" · ")[0]], open: () => showStop(p.id) })),
    ...D.nodes.map((n) => ({ kind: "光谷大事记", tag: String(n.y), label: `${n.y} 年`, text: n.t, open: () => openStory(n.y) })),
    ...D.companies.map((c) => ({ kind: "企业档案", tag: CAT[c.cat].glyph, label: c.name, text: `${c.name}（${c.type}，${CAT[c.cat].name}，${c.role}）：${c.intro}`, keys: c.keys.concat(c.name), open: () => openHall(c.id) })),
    ...D.pois.map((p) => ({ kind: "地图地标", tag: p.km != null ? p.km + "km" : p.id, label: p.name, text: `${p.name}（${KIND[p.kind].name}${p.km != null ? `，赛道 ${p.km} km` : ""}）：${poiStory(p)}`, keys: [p.name], poi: p, open: () => { go("roam"); setTimeout(() => { centerMap(p.xy); openPoi(p.id); }, 80); } })),
    ...D.cats.map((c) => ({ kind: "产业专题", tag: c.glyph, label: c.name, text: `${c.name}：${c.show}。${c.story}`, keys: [c.name], open: () => { closePage(); ST.cat = c.id; go("star"); } })),
    ...D.chapters.map((c) => ({ kind: "绘本章节", tag: chGlyph(c), label: `${c.no}「${c.title}」`, text: `${c.no}「${c.title}」（${c.theme}）：${c.intro}`, keys: [c.title, c.no], open: () => { go("book"); setChapter(D.chapters.indexOf(c), true); } })),
    { kind: "赛事资料", tag: "赛", label: D.race.name, text: `${D.race.name}，主题「${D.race.theme}」，${D.race.date}开跑，${D.race.runners}，路线：${D.race.route}。${D.race.story}`, keys: ["马拉松", "开跑", "赛事", "起点", "终点"], open: () => { go("book"); setChapter(D.chapters.length - 1, true); } },
  ];
  const grams = (s) => { const t = s.replace(/[\s，。？！、,.?!「」“”]/g, ""); const g = new Set(); for (let i = 0; i < t.length - 1; i++) g.add(t.slice(i, i + 2)); return g; };
  KB.forEach((k) => { k.g = grams(k.label + k.text); });
  const DF = {};
  KB.forEach((k) => k.g.forEach((g) => { DF[g] = (DF[g] || 0) + 1; }));
  const STOP = new Set(["什么", "哪些", "一下", "介绍", "怎么", "为什", "么叫", "哪里", "可以", "有哪", "光谷"]);
  function retrieve(q, n = 4) {
    const qg = [...grams(q)].filter((g) => !STOP.has(g));
    const yrs = (q.match(/(19|20)\d\d/g) || []).map(Number);
    return KB.map((k) => {
      let s = 0;
      qg.forEach((g) => { if (k.g.has(g)) s += 1 / Math.log(1.6 + DF[g]); });
      if (k.keys) k.keys.forEach((key) => { if (q.includes(key)) s += 3; });
      if (k.kind === "光谷大事记" && yrs.includes(+k.tag)) s += 5;
      return [k, s];
    }).filter((x) => x[1] > 0.45).sort((a, b) => b[1] - a[1]).slice(0, n).map((x) => x[0]);
  }
  const FAQ = [
    { re: /为什么叫光谷|光谷.*(由来|名字|怎么来)/, ys: [1998, 2000, 2001] },
    { re: /第一根光纤/, ys: [1976, 1979] },
    { re: /光芯屏端网/, cats: ["opto", "ic", "display", "terminal"] },
  ];
  const INTEREST_CAT = [[/光电子|激光|光纤|光通信/, "opto"], [/芯片|集成电路|半导体|存储/, "ic"], [/显示|面板|屏/, "display"], [/终端|手机|网络|小米/, "terminal"], [/生命健康|医药|生物|医疗/, "health"], [/人工智能|AI|机器人|算力/i, "future"]];
  const INTEREST_WORD = { opto: "光电子", ic: "芯片", display: "显示", terminal: "智能终端", health: "生命健康", future: "人工智能" };
  const catsIn = (t) => INTEREST_CAT.filter(([re]) => re.test(t)).map(([, c]) => c);
  const RT_Q = /开放|门票|营业|几点|电话|招聘|工资|薪|价格|多少钱|明天|今天|现在|参观|预约|地址/;

  function profileText() {
    const mem = S.memOn && S.memory.length ? `用户让 AI 记住的偏好：${S.memory.map((m) => m.text).join("；")}。` : "";
    return `用户身份：${S.identity}；兴趣：${S.interests.join("、") || "未选"}。${mem}`;
  }

  async function answer(q) {
    // 懂你：记忆
    if (/以后|记住|优先|别再/.test(q) && /推荐|内容|感兴趣|喜欢|关注/.test(q)) {
      const cs = catsIn(q);
      if (!cs.length) return { text: "你想让我以后优先推荐哪方面的内容？比如芯片、显示、人工智能、生命健康。", cites: [] };
      if (!S.memOn) return { text: "你在「我的光谷」里关掉了 AI 记忆，所以这次我不保存。打开后再告诉我就行。", cites: [], extra: [actBtn("去打开 AI 记忆", () => { closePage(); go("me"); })] };
      const words = cs.map((c) => INTEREST_WORD[c]);
      S.memory.unshift({ text: `优先推荐${words.join("、")}相关内容`, date: today() });
      words.forEach((w) => { if (!S.interests.includes(w)) S.interests.push(w); });
      save();
      return { text: `好，记住了：以后优先给你推荐${words.join("和")}相关的内容。`, cites: [], mem: "已写入「我的 AI 记忆」，可以随时查看、修改或删除" };
    }
    // 懂位置
    if (/附近|周边|离我|身边|旁边/.test(q)) {
      if (!S.located) return { text: "要找附近的地方，需要用一次你的位置。只在这次问答里用，不在后台记录。", cites: [], extra: [actBtn("允许定位（模拟）并重新回答", () => { S.located = true; save(); ask(q); })] };
      const kind = /吃|玩|运动|球|骑行|露营|休闲/.test(q) ? "fun" : /科技|产业|企业|地标/.test(q) ? "ind" : "";
      const near = D.pois.filter((p) => !kind || p.kind === kind).map((p) => [p, distOf(p)]).sort((a, b) => a[1] - b[1]).slice(0, 3);
      return {
        text: `按你现在的位置（${D.map.meName}），最近的${kind === "ind" ? "科技地标" : kind === "fun" ? "运动休闲去处" : "地方"}是：` + near.map(([p, d]) => `${p.name}（约 ${km1(d)} km）`).join("、") + "。距离是地图直线估算。",
        cites: near.map(([p]) => KB.find((k) => k.poi === p)),
      };
    }
    // 懂需求
    if (/感兴趣|适合|从哪|怎么逛|路线|入门|推荐/.test(q)) {
      let cs = catsIn(q);
      if (!cs.length) cs = catsIn(S.interests.join(" ") + " " + S.memory.map((m) => m.text).join(" "));
      if (/跑步|散步|休闲|运动|半天|一小时|30 ?分钟/.test(q) || !cs.length) {
        const r = /半天|半日|产业/.test(q) ? D.routes[2] : /一小时|1 ?小时|骑/.test(q) ? D.routes[1] : D.routes[0];
        return { text: `推荐「${r.name}」路线（${r.time}，${r.mode}）：${r.stops.map((id) => POI[id].name).join(" → ")}。${r.text}路线为示意，步行距离待核实。`, cites: r.stops.slice(0, 2).map((id) => KB.find((k) => k.poi === POI[id])), extra: [actBtn("在地图上看这条路线", () => { closePage(); roamSeg = "route"; R.route = r.id; go("roam"); })] };
      }
      const c = CAT[cs[0]];
      const co = D.companies.find((x) => x.cat === c.id && x.poi);
      const y = c.years[0];
      return {
        text: `从「${c.name}」开始：先看 ${y} 年的大事记——${NODE[y].t.slice(0, 30)}……；再看产业星图里的${c.name}专题${co ? `；想去现场，可以到赛道 ${POI[co.poi].km} km 的${POI[co.poi].name}打卡` : ""}。`,
        cites: [KB.find((k) => k.kind === "产业专题" && k.label === c.name), KB.find((k) => k.tag === String(y))],
        extra: [actBtn(`看 ${y} 年`, () => openStory(y)), co ? actBtn(`去${POI[co.poi].name}`, () => { closePage(); go("roam"); setTimeout(() => openPoi(co.poi), 80); }) : null],
      };
    }
    // 懂光谷：检索 + 大模型（或本地拼答案）
    const faq = FAQ.find((f) => f.re.test(q));
    let src = faq ? [...(faq.ys || []).map((y) => KB.find((k) => k.tag === String(y))), ...(faq.cats || []).map((c) => KB.find((k) => k.kind === "产业专题" && k.label === CAT[c].name))] : retrieve(q);
    if (sample && !llmOff) {
      try {
        const prompt = `你是「数字光谷」小程序里的「光谷 AI」，帮公众了解武汉东湖高新区（光谷）的历史、产业、企业和城市。\n` +
          `规则：只根据下面编号的资料回答，用中文，口语化，120 字以内；资料里没有的内容（尤其开放时间、门票、招聘、价格、企业之间的合作关系、技术指标）不要编，直接说知识库里还没有；不确定就设 unsure 为 true。\n` +
          `${profileText()}\n` +
          (AI.turns.length ? `最近的对话：${AI.turns.slice(-4).map((t) => (t.role === "user" ? "用户：" : "AI：") + t.content).join(" / ")}\n` : "") +
          `资料：\n${src.map((k, i) => `[${i + 1}] ${k.kind} · ${k.label}：${k.text}`).join("\n") || "（没有检索到相关资料）"}\n\n` +
          `用户问题：${q}\n\n只回一个 JSON 对象，例如 {"answer":"……","use":[1,2],"unsure":false}。use 是你用到的资料编号。`;
        const r = await sample.json(prompt, { modelTier: "quick" });
        if (r && typeof r.answer === "string" && r.answer.trim()) {
          const used = Array.isArray(r.use) ? r.use.map((i) => src[i - 1]).filter(Boolean) : [];
          return { text: r.answer.trim(), cites: used.length ? used : r.unsure ? [] : src.slice(0, 2), unsure: !!r.unsure, llm: true };
        }
      } catch (e) {
        if (["not_granted", "sampling_disabled", "not_declared", "capability_disabled", "capability_removed"].includes(e && e.code)) llmOff = true;
        if (e && e.code === "rate_limited") toast("问得有点快，稍后再试；这次先用本地资料回答");
      }
    }
    // 本地回答
    if (RT_Q.test(q)) {
      const rel = src.filter((k) => k.kind !== "光谷大事记").slice(0, 2);
      return { text: "这个问题要用实时或企业确认过的信息，知识库里还没有，我不编。" + (rel.length ? `能确定的是：${rel[0].text}` : ""), cites: rel, unsure: true };
    }
    if (!src.length) return { text: "知识库里没找到和这个问题直接相关的资料，我不乱说。可以换个问法，或者问光谷的历史、产业、企业和附近去处。", cites: [], unsure: true };
    const [a, b] = src;
    const say = (k) => (k.kind === "光谷大事记" ? `${k.label}，${k.text}` : k.text).replace(/。$/, "");
    return { text: say(a) + "。" + (b && b !== a ? `另外，${say(b)}。` : ""), cites: src.slice(0, 3) };
  }
  function actBtn(t, fn) { return el("button", { type: "button", text: t, onclick: fn }); }

  function botMsg(kids) {
    return el("div", { class: "msg bot" }, [el("span", { class: "face" }, window.GGM_MASCOT.html("idle", 34, "光谷 AI")), el("div", { class: "stack" }, kids)]);
  }
  function scrollChat() { const b = $(".page-body", $("#page")); if (b) b.scrollTop = b.scrollHeight; }
  async function ask(q) {
    if (AI.busy || !q.trim()) return;
    AI.busy = true;
    q = q.trim();
    AI.chat.append(el("div", { class: "msg me" }, el("div", { class: "bubble", text: q })));
    const th = botMsg(el("div", { class: "bubble thinking", "aria-label": "正在想" }, [el("span"), el("span"), el("span")]));
    AI.chat.append(th);
    scrollChat();
    let r;
    try { r = await answer(q); } catch (e) { r = { text: "出了点问题，请再问一次。", cites: [], unsure: true }; }
    AI.turns.push({ role: "user", content: q }, { role: "assistant", content: r.text });
    const cites = (r.cites || []).filter(Boolean);
    th.replaceWith(botMsg([
      el("div", { class: "bubble" + (r.unsure ? " unsure" : "") }, [r.unsure ? el("span", { class: "unsure-tag", text: "不确定 · 知识库里没有确切资料" }) : null, r.unsure ? el("br") : null, r.text]),
      r.mem ? el("div", { class: "mem-note" }, [ico("check"), r.mem]) : null,
      cites.length ? el("div", { class: "cites" }, [
        el("div", { class: "cites-h", text: `资料来源 · 知识库更新于 ${D.meta.kbDate}` }),
        ...cites.map((k) => el("button", { type: "button", class: "cite", onclick: k.open }, [el("i", { text: k.tag }), el("span", { text: `${k.kind} · ${k.label}：${k.text}` })])),
      ]) : null,
      r.extra && r.extra.filter(Boolean).length ? el("div", { class: "sugs" }, r.extra.filter(Boolean)) : null,
    ]));
    if (!S.trail.some((t) => t.kind === "ask" && t.text.includes(q))) addTrail("ask", `问光谷 AI：${q}`);
    AI.busy = false;
    scrollChat();
  }
  function openAI(q) {
    if (!AI.chat) {
      AI.chat = el("div", { class: "chat" });
      AI.chat.append(botMsg([
        el("div", { class: "bubble", text: "你好，我是光谷 AI。光谷的历史、产业、企业和附近去处都可以问我；回答会标出资料来源，没把握的会直说。" }),
        el("div", { class: "sugs" }, ["光谷为什么叫光谷？", "第一根光纤是哪一年拉出来的？", "我附近有哪些值得了解的科技地标？", "我对芯片感兴趣，适合从哪里开始探索？", "以后优先给我推荐人工智能和芯片相关内容", "华工科技明天开放参观吗？"].map((s) => actBtn(s, () => ask(s)))),
      ]));
    }
    const input = el("input", { type: "text", placeholder: "问问光谷…", "aria-label": "输入问题", enterkeyhint: "send" });
    const form = el("form", { class: "ai-input" }, [input, el("button", { type: "submit", class: "btn", "aria-label": "发送" }, ico("send"))]);
    form.addEventListener("submit", (e) => { e.preventDefault(); const v = input.value; input.value = ""; ask(v); });
    const caps = el("div", { class: "ai-caps" }, [["懂光谷", "历史、产业、企业"], ["懂位置", "附近的地标"], ["懂需求", "按兴趣推荐"], ["懂你", "记住偏好"]].map(([a, b]) => el("span", null, [el("b", { text: a }), b])));
    openPage("光谷 AI", `知识库更新于 ${D.meta.kbDate} · 回答附资料来源`, AI.chat, { face: window.GGM_MASCOT.html("wave", 36, "光谷 AI"), before: caps, after: form });
    requestAnimationFrame(scrollChat);
    if (q) ask(q);
  }
  $("#aiFabFace").append(window.GGM_MASCOT.html("wave", 62, "光谷 AI"));
  $("#aiFab").onclick = () => openAI();

  // ======================================================================
  // 05 我的光谷
  // ======================================================================
  function badges() {
    return [
      ...D.chapters.map((c, i) => ({ g: chGlyph(c), name: c.title, on: chDone(i), color: BADGE_C[i] })),
      ...D.checkins.map((id, i) => ({ g: POI[id].tag, name: `${POI[id].tag} · 打卡`, on: !!S.checked[id], color: BADGE_C[i * 2] })),
    ];
  }
  const TRAIL_ICO = { read: "book", visit: "pin", ask: "chat", badge: "stars" };
  function renderMe() {
    const v = $("#v-me");
    const bs = badges();
    const readN = Object.keys(S.read).length, ckN = D.checkins.filter((id) => S.checked[id]).length, bN = bs.filter((b) => b.on).length;
    const memList = el("div");
    const memSwitch = el("button", { type: "button", class: "switch", role: "switch", "aria-checked": String(S.memOn), "aria-label": "允许 AI 记住我的偏好" });
    memSwitch.onclick = () => { S.memOn = !S.memOn; save(); renderMe(); };
    function renderMem() {
      fill(memList, ...(S.memory.length ? S.memory.map((m, i) => {
        const row = el("div", { class: "mem-item" }, [
          el("div", null, [m.text, el("small", { text: `${m.date} · 你告诉 AI 的` })]),
          el("div", { class: "actions" }, [
            el("button", { type: "button", class: "icon-btn", "aria-label": "修改", onclick: () => {
              const inp = el("input", { class: "search", style: "width:100%;padding:0 10px", value: m.text });
              const ok = el("button", { type: "button", class: "btn small", onclick: () => { if (inp.value.trim()) { m.text = inp.value.trim(); save(); } renderMem(); } }, "保存");
              fill(row, inp, ok);
              inp.focus();
            } }, ico("edit")),
            el("button", { type: "button", class: "icon-btn", "aria-label": "删除", onclick: () => { S.memory.splice(i, 1); save(); renderMem(); toast("已删除这条记忆"); } }, ico("trash")),
          ]),
        ]);
        return row;
      }) : [el("p", { class: "note", style: "padding-top:8px;border-top:1px solid var(--line)", text: "还没有记忆。在光谷 AI 里说「以后优先给我推荐芯片相关内容」试试。" })]));
    }
    renderMem();
    const nameIn = el("input", { value: S.name, "aria-label": "昵称", style: "border:0;background:none;padding:0;font:600 20px/1.3 var(--f-display);width:100%;outline:none" });
    nameIn.addEventListener("change", () => { S.name = nameIn.value.trim() || "光谷探索者"; save(); });
    const favIcon = { node: "book", poi: "pin", co: "building" };
    fill(v, 
      vh("我的光谷", "个人数字记忆 · 只存在你的设备上"),
      el("div", { class: "view-pad", style: "padding-top:6px" }, [
        el("div", { class: "me-card" }, [
          el("div", { class: "me-top" }, [el("span", { class: "avatar", text: S.identity[0] }), el("div", { style: "min-width:0" }, [nameIn, el("small", { text: `我的光谷身份：${S.identity}${S.interests.length ? " · 关注 " + S.interests.join("、") : ""}` })])]),
          el("div", { class: "chips" }, D.identities.map((t) => el("button", { type: "button", class: "chip", "aria-pressed": String(S.identity === t), onclick: () => { S.identity = t; save(); renderMe(); } }, t))),
          el("div", { class: "stats" }, [[readN, "读过地标"], [ckN, "地标打卡"], [bN, "徽章"], [S.favs.length, "收藏"]].map(([n, t]) => el("div", { class: "stat" }, [el("b", { text: n }), el("small", { text: t })]))),
          el("button", { type: "button", class: "btn", onclick: openShare }, [ico("share"), "生成我的光谷故事卡"]),
        ]),
        el("section", { class: "sec" }, [secH("我感兴趣的"), el("div", { class: "actions" }, D.interests.map((t) => el("button", { type: "button", class: "chip", "aria-pressed": String(S.interests.includes(t)), onclick: () => {
          S.interests = S.interests.includes(t) ? S.interests.filter((x) => x !== t) : S.interests.concat(t); save(); renderMe();
        } }, t))), el("p", { class: "note", text: "你主动选的兴趣，光谷 AI 推荐内容和路线时会参考。" })]),
        el("section", { class: "sec" }, [secH(`数字徽章 ${bN}/${bs.length}`), el("div", { class: "badge-grid" }, bs.map((b) => el("div", { class: "badge-cell" }, [el("span", { class: "badge" + (b.on ? " is-on" : ""), style: `--b:${b.color}`, text: b.g }), el("small", { text: b.name })]))),
          el("p", { class: "note", text: "前 8 枚读完长卷章节获得，后 5 枚在「光芯屏端网」地标打卡获得。" })]),
        el("section", { class: "sec" }, [secH("探索足迹"), el("div", { class: "trail" }, S.trail.slice(0, 12).map((t) => el("div", { class: "trail-item" }, [
          ico(TRAIL_ICO[t.kind] || "pin"), el("span", { style: "min-width:0" }, [t.text, t.sample ? el("span", { class: "tag is-demo", style: "margin-left:6px", text: "示例" }) : null]), el("small", { text: t.date }),
        ])))]),
        el("section", { class: "sec" }, [secH("我的收藏"), S.favs.length ? el("div", { class: "fav-list" }, S.favs.map((f) => el("button", { type: "button", class: "fav", onclick: () => (f.t === "node" ? openStory(f.id) : f.t === "stop" ? showStop(f.id) : f.t === "poi" ? openPoi(f.id) : openHall(f.id)) }, [
          el("span", { style: "display:flex;gap:8px;align-items:center;min-width:0" }, [ico(favIcon[f.t]), f.label]), el("small", { text: { node: "故事", poi: "地标", co: "企业" }[f.t] }),
        ]))) : el("p", { class: "note", text: "在故事卡、地标和企业展厅里点「收藏」。" })]),
        el("section", { class: "sec" }, [secH("我的 AI 记忆"), el("div", { class: "mem" }, [
          el("div", { class: "line-row" }, [el("span", { style: "flex:1" }, "允许光谷 AI 记住我主动说的偏好"), memSwitch]),
          memList,
          el("p", { class: "note", text: "只保存你主动告诉 AI 的内容，可以随时查看、修改或删除；关掉后 AI 不再读取这些记忆。" }),
        ])]),
        el("div", { class: "demo-bar" }, ["原型数据只存在这台设备的浏览器里。", el("button", { type: "button", class: "btn ghost small", onclick: () => { S = fresh(); save(); AI.chat = null; AI.turns = []; if (B.built) { markHotspots(); renderChapterPanel(); } renderMe(); toast("已重置原型数据"); } }, "重置")]),
      ])
    );
  }
  function openShare() {
    const readN = Object.keys(S.read).length, ckN = D.checkins.filter((id) => S.checked[id]).length, bN = badges().filter((b) => b.on).length;
    const far = D.stops.filter((p) => S.read[p.id]).pop();
    const line = far ? `我在光谷手绘长卷里跑到了${far.name}（${far.seg}）` : "我从华中科技大学南大门出发";
    const sx = Math.min(0, 150 - (far ? far.r[0] : 0.09) * D.scroll.w * (150 / D.scroll.h)) + "px";
    const text = `${S.name}的光谷故事：${line}，读过 ${readN} 个地标，打卡 ${ckN} 个地标，收集 ${bN} 枚徽章。数字光谷 · ${D.meta.slogan}`;
    const copy = el("button", { type: "button", class: "btn ghost" }, [ico("copy"), "复制分享文案"]);
    copy.onclick = () => {
      const done = () => toast("分享文案已复制");
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done, () => toast(text));
      else toast(text);
    };
    openPage("我的光谷故事", "可分享的个人探索纪念卡", el("div", { class: "share-wrap" }, [
      el("div", { class: "share-card" }, [
        el("div", { class: "share-art", style: `--sx:${sx}` }, [el("img", { src: D.scroll.thumb, alt: "" }), el("div", { class: "ribbon" })]),
        el("div", { class: "share-in" }, [
          el("span", { class: "wm", text: "数字光谷 · 42.195 KM" }),
          el("h2", { text: `${S.name}的光谷故事` }),
          el("p", { text: `${line}。身份：${S.identity}${S.interests.length ? "，关注" + S.interests.slice(0, 3).join("、") : ""}。` }),
          el("div", { class: "share-stats" }, [[readN, "读过地标"], [ckN, "地标打卡"], [bN, "徽章"]].map(([n, t]) => el("div", null, [el("b", { text: n }), el("small", { text: t })]))),
          el("div", { class: "share-foot" }, [el("div", null, [el("b", { text: D.meta.slogan }), el("small", { text: "扫码打开数字光谷小程序" })]), el("span", { class: "qr", "aria-label": "小程序码占位" })]),
        ]),
      ]),
      el("div", { class: "actions" }, [copy, el("button", { type: "button", class: "btn", onclick: () => toast("正式版生成图片，保存到相册或分享给好友") }, [ico("share"), "保存图片"])]),
      el("p", { class: "note", text: "小程序码为占位图案。" }),
    ]));
  }

  // ---------- 启动 ----------
  const start = (location.hash || "").slice(1);
  go(views[start] ? start : "home");
})();
