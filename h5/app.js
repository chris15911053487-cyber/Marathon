(function () {
  "use strict";

  const D = window.GGM_DATA;
  const STORE_KEY = "ggm-proto-v0";
  const $ = (id) => document.getElementById(id);

  // ---------- 闯关地图几何：世界 360×1240，自下而上；相邻两站用 S 形曲线连接 ----------
  const points = D.points.map((p, i) => ({ ...p, idx: i }));
  const GLYPHS = ["光", "芯", "屏", "端", "网"];
  const MAP_W = 360, MAP_H = 1240;
  const segD = points.slice(1).map((b, i) => {
    const a = points[i];
    const dy = (a.xy[1] - b.xy[1]) * 0.55;
    return `M${a.xy[0]} ${a.xy[1]} C${a.xy[0]} ${a.xy[1] - dy} ${b.xy[0]} ${b.xy[1] + dy} ${b.xy[0]} ${b.xy[1]}`;
  });
  const routeD = (upto) => segD.slice(0, upto).map((d, i) => (i ? d.slice(d.indexOf("C")) : d)).join(" ");
  let segEls = []; // 用来量曲线长度的隐藏路径，initMap 时建好

  function pointAtKm(km) {
    km = Math.max(0, Math.min(D.race.distanceKm, km));
    for (let i = 1; i < points.length; i++) {
      const a = points[i - 1], b = points[i];
      if (km <= b.km && segEls[i - 1]) {
        const seg = segEls[i - 1];
        const pt = seg.getPointAtLength(seg.getTotalLength() * (km - a.km) / (b.km - a.km));
        return [pt.x, pt.y];
      }
    }
    return points[points.length - 1].xy;
  }
  const fmtKm = (km) => (Math.round(km * 10) / 10).toFixed(1);

  // ---------- 状态（原型阶段存在本机浏览器里） ----------
  const sampleRecords = () => D.records.map((r, i) => ({ ...r, id: "sample" + i, sample: true }));
  const freshState = () => ({ card: null, nickname: "跑者", avatar: null, checked: {}, records: sampleRecords() });
  let state = load();
  function load() {
    let s = freshState();
    try {
      const raw = localStorage.getItem(STORE_KEY);
      if (raw) s = { ...s, ...JSON.parse(raw) };
    } catch (e) { /* 读不到就用初始状态 */ }
    if (!Array.isArray(s.records)) s.records = sampleRecords();
    return s;
  }
  function save() {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(state)); } catch (e) { /* 存不了就只在本次会话有效 */ }
  }
  const checkedCount = () => points.filter((p) => state.checked[p.id]).length;

  // ---------- 通用 ----------
  function el(tag, attrs, children) {
    const n = document.createElement(tag);
    if (attrs) for (const k in attrs) {
      if (k === "text") n.textContent = attrs[k];
      else if (k === "class") n.className = attrs[k];
      else if (k.startsWith("on")) n.addEventListener(k.slice(2), attrs[k]);
      else n.setAttribute(k, attrs[k]);
    }
    (children || []).forEach((c) => c != null && n.append(c));
    return n;
  }
  const SVGNS = "http://www.w3.org/2000/svg";
  function svg(tag, attrs) {
    const n = document.createElementNS(SVGNS, tag);
    for (const k in attrs) n.setAttribute(k, attrs[k]);
    return n;
  }
  let toastTimer;
  function toast(msg) {
    const t = $("toast");
    t.textContent = msg;
    t.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => (t.hidden = true), 2000);
  }
  function renderAvatar(node) {
    node.replaceChildren();
    if (state.avatar) node.append(el("img", { src: state.avatar, alt: "我的形象" }));
    else node.textContent = (state.nickname || "跑").slice(0, 1);
  }
  function renderAvatars() {
    renderAvatar($("chatAvatar"));
    renderAvatar($("meAvatar"));
    document.querySelectorAll(".msg-bot .avatar").forEach(renderAvatar);
  }

  // ---------- 碰卡激活 ----------
  function initSplash() {
    $("splash").hidden = !!state.card;
    $("activateBtn").addEventListener("click", () => {
      const card = $("nfcCard");
      card.classList.add("is-tapped");
      $("activateBtn").disabled = true;
      setTimeout(() => {
        state.card = "GGM-2026-" + String(Math.floor(1000 + Math.random() * 9000));
        save();
        $("splash").hidden = true;
        $("activateBtn").disabled = false;
        card.classList.remove("is-tapped");
        renderMe();
        toast("跑者卡已激活");
      }, 700);
    });
  }

  // ---------- Tab ----------
  function switchTab(name) {
    document.querySelectorAll(".view").forEach((v) => (v.hidden = v.dataset.view !== name));
    document.querySelectorAll(".tab").forEach((t) => t.classList.toggle("is-active", t.dataset.tab === name));
    if (!$("sheet").hidden) closeSheet();
    if (name === "me") renderMe();
    if (name === "route") requestAnimationFrame(() => { fitMapOnce(); if (bubbleG) renderBubble(); });
  }
  $("tabbar").addEventListener("click", (e) => {
    const b = e.target.closest(".tab");
    if (b) switchTab(b.dataset.tab);
  });

  // ---------- 闯关地图 ----------
  let selectedId = null;
  // 地图配色：默认是「夜色追光」版；其他版本的页面可在 app.js 之前设置 window.GGM_THEME.map 覆盖
  const C = Object.assign({
    ground: "#0b1838", water: "#12285a", road: "#132550", park: "#0f3140",
    gold: "#ffc65a",                          // 地标图标、里程标、暗赛道
    spark: "#fff3c9", screen: "#2f5bff",      // 图标里的高光点、屏幕色
    lit: ["#ff6a3d", "#ff9a3d", "#ffc65a"],   // 已点亮赛道的渐变
    pinDone: ["#fff3c9", "#ffc65a", "#ff7a3d"], // 已打卡站点的填充渐变
    pinFill: "#0b1838", pinText: "#ffc65a", pinDoneText: "#0b1838", selRing: "#ffffff",
    glow: true,      // 发光滤镜、远近光晕、城市灯光
    comet: true,     // 沿赛道流动的光
    route: "glow",   // "glow" 光纤式 | "course" 官方赛道图式：实线赛道 + 深色里程圆标
    casing: "#ffffff", kmBadge: "#0f1b3d", kmText: "#ffffff",
    stampPins: false, // 已打卡站点画成歪一点的印章
  }, window.GGM_THEME && window.GGM_THEME.map);
  const glowF = C.glow ? "url(#glowF)" : "";
  const reduceMotion = () => window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  let litLayer, pinLayer, mascotG, mascotBob, bubbleG;

  // 每个章节的地标小图标（以 0,0 为中心，约 40 见方）
  const LANDMARKS = {
    start: '<path d="M-17 14 V-5 M17 14 V-5 M-22 -5 H22 M-13 -5 Q0 -22 13 -5 M-7 14 V3 H7 V14"/>',
    valley: '<circle r="15"/><circle r="6"/><path d="M0 -15 V-6 M0 6 V15 M-15 0 H-6 M6 0 H15"/>',
    light: '<path d="M-18 15 C-10 4 -4 -6 -14 -16 M-18 15 C-6 6 4 -4 0 -18 M-18 15 C-2 8 10 0 14 -14 M-18 15 C2 12 12 8 20 -2"/><g fill="{S}" stroke="none"><circle cx="-14" cy="-16" r="2.4"/><circle cx="0" cy="-18" r="2.4"/><circle cx="14" cy="-14" r="2.4"/><circle cx="20" cy="-2" r="2.4"/></g>',
    chip: '<rect x="-11" y="-11" width="22" height="22" rx="3"/><rect x="-5" y="-5" width="10" height="10" rx="1.5" fill="{L}" fill-opacity="0.35"/><path d="M-6 -11 V-17 M0 -11 V-17 M6 -11 V-17 M-6 11 V17 M0 11 V17 M6 11 V17 M-11 -6 H-17 M-11 0 H-17 M-11 6 H-17 M11 -6 H17 M11 0 H17 M11 6 H17"/>',
    screen: '<rect x="-19" y="-14" width="38" height="24" rx="3"/><rect x="-15" y="-10" width="30" height="16" rx="1.5" fill="{B}" fill-opacity="0.45" stroke="none"/><path d="M-7 16 H7 M0 10 V16"/>',
    bio: '<path d="M-8 -18 Q12 -9 -8 0 Q-28 9 -8 18 M8 -18 Q-12 -9 8 0 Q28 9 8 18"/><path d="M-4 -12 H4 M-4 12 H4 M-6 -5 H6 M-6 5 H6" stroke-opacity="0.6"/>',
    device: '<rect x="-10" y="-18" width="20" height="34" rx="4"/><path d="M-3 11 H3"/><path d="M-5 -6 l4 4 7 -8" stroke="{S}"/>',
    net: '<path d="M0 -16 L-15 -4 L-9 14 L9 14 L15 -4 Z M0 -16 L0 0 M-15 -4 L0 0 M15 -4 L0 0 M-9 14 L0 0 M9 14 L0 0" stroke-opacity="0.8"/><g fill="{L}" stroke="none"><circle cx="0" cy="-16" r="3"/><circle cx="-15" cy="-4" r="3"/><circle cx="15" cy="-4" r="3"/><circle cx="-9" cy="14" r="3"/><circle cx="9" cy="14" r="3"/><circle r="3.6" fill="{S}"/></g>',
    finish: '<path d="M0 -26 C18 -24 22 2 2 10 C-6 4 -13 -15 0 -26 Z" fill="{L}" fill-opacity="0.25"/><path d="M2 10 V28 M2 20 q-9 -2 -11 -9"/><path d="M-1 -12 q2 6 3 14" stroke-opacity="0.7"/>',
  };

  function initMap() {
    const m = $("map");
    const add = (parent, tag, attrs, txt) => { const n = svg(tag, attrs); if (txt != null) n.textContent = txt; parent.append(n); return n; };

    const defs = svg("defs", {});
    defs.innerHTML =
      `<linearGradient id="lightGrad" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="${C.lit[0]}"/><stop offset="0.6" stop-color="${C.lit[1]}"/><stop offset="1" stop-color="${C.lit[2]}"/></linearGradient>` +
      `<radialGradient id="pinGrad" cx="0.35" cy="0.3" r="0.8"><stop offset="0" stop-color="${C.pinDone[0]}"/><stop offset="0.45" stop-color="${C.pinDone[1]}"/><stop offset="1" stop-color="${C.pinDone[2]}"/></radialGradient>` +
      '<radialGradient id="futureGlow"><stop offset="0" stop-color="#ffc65a" stop-opacity="0.35"/><stop offset="1" stop-color="#ffc65a" stop-opacity="0"/></radialGradient>' +
      '<radialGradient id="startGlow"><stop offset="0" stop-color="#2f5bff" stop-opacity="0.35"/><stop offset="1" stop-color="#2f5bff" stop-opacity="0"/></radialGradient>' +
      '<filter id="glowF" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="3" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>';
    m.append(defs);

    // 底图（示意，不代表真实地理）：夜色城市、湖、山林、路网、灯光
    add(m, "rect", { x: -1200, y: -1200, width: 2760, height: 3640, fill: C.ground });
    if (C.glow) {
      add(m, "circle", { cx: 180, cy: 150, r: 220, fill: "url(#futureGlow)" });
      add(m, "circle", { cx: 240, cy: 1160, r: 200, fill: "url(#startGlow)" });
    }
    for (let y = -40; y < MAP_H + 80; y += 110) add(m, "line", { x1: -40, y1: y, x2: 400, y2: y - 70, stroke: C.road, "stroke-width": 5 });
    for (let x = -20; x < MAP_W + 40; x += 95) add(m, "line", { x1: x, y1: -40, x2: x + 60, y2: MAP_H + 40, stroke: C.road, "stroke-width": 3 });
    for (let i = 0; C.glow && i < 180; i++) {
      add(m, "circle", { cx: (i * 97) % 380 - 10, cy: (i * 131 + 29) % 1280 - 20, r: i % 7 === 0 ? 1.4 : 0.9, fill: C.gold, opacity: 0.18 + (i % 4) * 0.1 });
    }
    add(m, "path", { d: "M-60 1060 C10 1040 78 1090 66 1158 C56 1214 8 1260 -60 1260 Z", fill: C.water });
    add(m, "text", { x: 8, y: 1180, class: "map-label" }, "东湖");
    add(m, "path", { d: "M298 468 C342 452 390 494 390 544 C390 598 336 618 302 596 C276 578 276 488 298 468 Z", fill: C.water });
    add(m, "text", { x: 312, y: 548, class: "map-label" }, "豹澥湖");
    const forest = add(m, "g", { fill: C.park });
    [[308, 736], [330, 760], [300, 790], [338, 806], [318, 826]].forEach(([x, y]) =>
      add(forest, "path", { d: `M${x} ${y - 22} L${x + 13} ${y} L${x - 13} ${y} Z` }));
    add(m, "text", { x: 300, y: 852, class: "map-label" }, "九峰山");
    add(m, "text", { x: 54, y: 660, class: "map-label road-label", transform: "rotate(-90 54 660)" }, "高 新 大 道");

    // 章节地标：左侧站点放左边，右侧站点放右边，终点在上方
    points.forEach((p) => {
      const [x, y] = p.xy;
      const big = p.id === "finish";
      const cx = big ? x : x < MAP_W / 2 ? 48 : 312;
      const cy = big ? y - 92 : y - 6;
      const g = add(m, "g", { transform: `translate(${cx} ${cy})` });
      add(g, "circle", { r: big ? 38 : 30, fill: C.gold, "fill-opacity": 0.07, stroke: C.gold, "stroke-opacity": 0.25 });
      const icon = add(g, "g", { fill: "none", stroke: C.gold, "stroke-width": 2, "stroke-linecap": "round", "stroke-linejoin": "round", transform: big ? "scale(1.3)" : "" });
      icon.innerHTML = (LANDMARKS[p.id] || "").replace(/{S}/g, C.spark).replace(/{L}/g, C.gold).replace(/{B}/g, C.screen);
      add(g, "text", { y: big ? 56 : 46, "text-anchor": "middle", class: "map-label" }, p.chapter);
    });

    // 赛道：一根暗光的光纤 + 隐藏的分段曲线（量长度用）
    const full = routeD(segD.length);
    if (C.route === "course") {
      // 官方赛道图式：白色描边 + 浅色赛道，跑过的路段在 litLayer 里画成实线
      add(m, "path", { d: full, fill: "none", stroke: C.casing, "stroke-width": 13, "stroke-linecap": "round" });
      add(m, "path", { d: full, fill: "none", stroke: C.lit[0], "stroke-opacity": 0.35, "stroke-width": 7, "stroke-linecap": "round" });
    } else {
      add(m, "path", { d: full, fill: "none", stroke: C.gold, "stroke-opacity": 0.1, "stroke-width": 22, "stroke-linecap": "round" });
      add(m, "path", { d: full, fill: "none", stroke: C.gold, "stroke-opacity": 0.45, "stroke-width": 3, "stroke-linecap": "round", "stroke-dasharray": "1 7" });
    }
    const measure = add(m, "g", { visibility: "hidden" });
    segEls = segD.map((d) => add(measure, "path", { d }));

    litLayer = add(m, "g", {});
    if (C.comet && !reduceMotion()) {
      const comet = add(m, "path", { d: full, fill: "none", stroke: "#fff", "stroke-width": 3.5, "stroke-linecap": "round", filter: "url(#glowF)" });
      const L = comet.getTotalLength();
      comet.setAttribute("stroke-dasharray", `40 ${L}`);
      add(comet, "animate", { attributeName: "stroke-dashoffset", from: "40", to: String(-L), dur: "9s", repeatCount: "indefinite" });
    }

    // 里程标
    if (C.route === "course") {
      // 每 5 公里一个深色圆标（和站点重合的跳过），半程单独标
      const marks = [5, 10, 15, 20, 25, 30, 35, 40].filter((k) => !points.some((p) => Math.abs(p.km - k) < 1.2)).map((k) => [k, String(k)]);
      marks.push([D.race.halfKm, "半"]);
      marks.forEach(([k, label]) => {
        const [x, y] = pointAtKm(k);
        add(m, "circle", { cx: x, cy: y, r: 10, fill: C.kmBadge, stroke: C.casing, "stroke-width": 2 });
        add(m, "text", { x, y: y + 4, "text-anchor": "middle", class: "km-badge", fill: C.kmText }, label);
      });
    } else {
      [[5, "5K"], [15, "15K"], [D.race.halfKm, "半程"], [27, "27K"], [39, "39K"]].forEach(([k, label]) => {
        const [x, y] = pointAtKm(k);
        add(m, "circle", { cx: x, cy: y, r: label === "半程" ? 4.5 : 3, fill: C.gold });
        add(m, "text", { x: x + 9, y: y + 4, class: "km-label" }, label);
      });
    }

    pinLayer = add(m, "g", {});

    // 吉祥物：站在当前站点上方，头顶气泡提示下一站
    mascotG = add(m, "g", { class: "mascot-marker" });
    mascotBob = add(mascotG, "g", { class: "mascot-bob" });
    mascotBob.append(window.GGM_MASCOT.svgGroup("wave", 58));
    bubbleG = add(mascotG, "g", { class: "mascot-bubble" });
    mascotKm = currentStation().km;
    placeMascot(mascotKm);

    initMapGestures();
    window.addEventListener("resize", () => { if (!$("view-route").hidden) measureStage(); });
  }

  function renderMap() {
    if (!pinLayer) return;
    litLayer.replaceChildren();
    pinLayer.replaceChildren();
    const lastDone = points.reduce((n, p) => (state.checked[p.id] ? p.idx : n), -1);
    if (lastDone > 0) {
      litLayer.append(svg("path", { d: routeD(lastDone), fill: "none", stroke: C.route === "course" ? C.lit[0] : "url(#lightGrad)", "stroke-width": C.route === "course" ? 7 : 6, "stroke-linecap": "round", filter: glowF }));
    }
    points.forEach((p) => {
      const [x, y] = p.xy;
      const done = !!state.checked[p.id];
      const sel = p.id === selectedId;
      const r = p.role ? 20 : 17;
      const g = svg("g", { class: "pin", tabindex: 0, role: "button", "aria-label": `第${p.idx + 1}站 ${p.name}${done ? "，已打卡" : ""}` });
      if (sel) g.append(svg("circle", { cx: x, cy: y, r: r + 7, fill: "none", stroke: C.selRing, "stroke-opacity": 0.8, "stroke-width": 2 }));
      g.append(svg("circle", done
        ? { cx: x, cy: y, r, fill: "url(#pinGrad)", filter: glowF }
        : { cx: x, cy: y, r, fill: C.pinFill, stroke: C.gold, "stroke-width": 2.2 }));
      if (done && C.stampPins) g.append(svg("circle", { cx: x, cy: y, r: r + 4, fill: "none", stroke: C.pinDone[1], "stroke-width": 1.5, "stroke-dasharray": "3 2" }));
      const glyph = svg("text", { x, y: y + 5.5, "text-anchor": "middle", class: "pin-glyph", fill: done ? C.pinDoneText : C.pinText });
      if (done && C.stampPins) glyph.setAttribute("transform", `rotate(-12 ${x} ${y})`);
      glyph.textContent = p.glyph;
      g.append(glyph);
      const name = svg("text", { x, y: y + r + 17, "text-anchor": "middle", class: "station-label" });
      name.textContent = p.name;
      g.append(name);
      g.addEventListener("click", () => { if (!dragMoved) openPoint(p.id); });
      g.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); openPoint(p.id); } });
      pinLayer.append(g);
    });
    walkMascotTo(currentStation().km);
  }

  // 吉祥物所在站：选中的站 > 最后打卡的站 > 起点
  function currentStation() {
    if (selectedId) return points.find((p) => p.id === selectedId);
    const lastDone = points.reduce((n, p) => (state.checked[p.id] ? p.idx : n), 0);
    return points[lastDone];
  }
  function bubbleText() {
    const cur = currentStation();
    if (selectedId) return `第 ${cur.idx + 1} 站 · ${cur.chapter}`;
    const next = points.find((p) => p.idx > cur.idx && !state.checked[p.id]) || points.find((p) => !state.checked[p.id]);
    if (!next) return "全程点亮，你太强了！";
    if (!checkedCount()) return "出发！先在起点打卡";
    return `下一站 ${next.name} · ${fmtKm(Math.abs(next.km - cur.km))} km`;
  }
  let mascotKm = 0, walkId = 0;
  function placeMascot(km) {
    const [x, y] = pointAtKm(km);
    mascotG.setAttribute("transform", `translate(${x} ${y - 20})`);
  }
  function renderBubble() {
    bubbleG.replaceChildren();
    const rect = svg("rect", { y: -96, height: 28, rx: 14, fill: "#ffffff" });
    const t = svg("text", { x: 0, y: -77.5, "text-anchor": "middle", class: "bubble-text" });
    t.textContent = bubbleText();
    bubbleG.append(rect, svg("path", { d: "M-6 -68.5 L0 -62 L6 -68.5 Z", fill: "#ffffff" }), t);
    // 按文字实际宽度定气泡宽度（量不到时按字数估）
    let tw = 0;
    try { tw = t.getComputedTextLength(); } catch (e) { /* 未渲染时量不到 */ }
    const w = (tw || t.textContent.length * 12.5) + 24;
    rect.setAttribute("x", -w / 2);
    rect.setAttribute("width", w);
  }
  function walkMascotTo(km) {
    renderBubble();
    cancelAnimationFrame(walkId);
    const from = mascotKm, dist = Math.abs(km - from);
    if (dist < 0.01 || reduceMotion()) { mascotKm = km; placeMascot(km); return; }
    const dur = Math.min(1400, 300 + dist * 45), t0 = performance.now();
    mascotG.classList.add("is-walking");
    const step = (now) => {
      const t = Math.min(1, (now - t0) / dur), e = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
      mascotKm = from + (km - from) * e;
      placeMascot(mascotKm);
      if (t < 1) walkId = requestAnimationFrame(step);
      else mascotG.classList.remove("is-walking");
    };
    walkId = requestAnimationFrame(step);
  }

  // ---------- 地图缩放与拖动：通过改 viewBox 实现，视口比例跟随屏幕 ----------
  const MAX_ZOOM = 3;
  let aspect = 1.8; // 视口 高/宽
  let view = { x: 0, y: 0, w: MAP_W, h: MAP_W * aspect };
  let dragMoved = false, animId = 0, inertiaId = 0, mapFitted = false;

  const maxW = () => Math.max(MAP_W, MAP_H / aspect); // 最小缩放：整张图都放得下
  function clampView(v) {
    const w = Math.min(maxW(), Math.max(MAP_W / MAX_ZOOM, v.w));
    const h = w * aspect;
    // 允许拖出边缘一些：上方留给标题栏，下方留给站点卡片条，保证起点、终点都能拖到可见区域
    const padX = 40, padTop = 120, padBottom = 240;
    const x = w >= MAP_W ? (MAP_W - w) / 2 : Math.min(MAP_W - w + padX, Math.max(-padX, v.x));
    const y = h >= MAP_H ? (MAP_H - h) / 2 : Math.min(MAP_H - h + padBottom, Math.max(-padTop, v.y));
    return { x, y, w, h };
  }
  function setView(v) {
    view = clampView(v);
    $("map").setAttribute("viewBox", `${view.x} ${view.y} ${view.w} ${view.h}`);
    $("zoomReset").disabled = view.w >= maxW() - 0.5;
  }
  function measureStage() {
    const r = $("map").getBoundingClientRect();
    if (!r.width || !r.height) return false;
    const cx = view.x + view.w / 2, cy = view.y + view.h / 2;
    aspect = r.height / r.width;
    const w = view.w, h = w * aspect;
    setView({ x: cx - w / 2, y: cy - h / 2, w });
    return true;
  }
  // 线路页第一次显示时：宽度铺满，吉祥物位于视口偏下
  function fitMapOnce() {
    if (mapFitted || !measureStage()) return;
    mapFitted = true;
    const [x, y] = pointAtKm(mascotKm);
    const w = MAP_W, h = w * aspect;
    setView({ x: x - w / 2, y: y - h * 0.48, w });
  }
  function toMap(clientX, clientY) {
    const r = $("map").getBoundingClientRect();
    return [view.x + (clientX - r.left) / r.width * view.w, view.y + (clientY - r.top) / r.height * view.h];
  }
  function zoomAt(factor, sx, sy) {
    const w = Math.min(maxW(), Math.max(MAP_W / MAX_ZOOM, view.w / factor));
    const k = w / view.w;
    setView({ x: sx - (sx - view.x) * k, y: sy - (sy - view.y) * k, w });
  }
  function animateView(target) {
    cancelAnimationFrame(animId);
    cancelAnimationFrame(inertiaId);
    target = clampView(target);
    if (reduceMotion()) return setView(target);
    const from = { ...view }, t0 = performance.now(), dur = 420;
    const step = (now) => {
      const t = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - t, 3);
      setView({ x: from.x + (target.x - from.x) * e, y: from.y + (target.y - from.y) * e, w: from.w + (target.w - from.w) * e });
      if (t < 1) animId = requestAnimationFrame(step);
    };
    animId = requestAnimationFrame(step);
  }
  // 把某个点放到视口里：有详情弹层时放在上部 30% 处
  function focusOnXY(x, y, withSheet) {
    const w = Math.min(view.w, MAP_W), h = w * aspect;
    animateView({ x: x - w / 2, y: y - h * (withSheet ? 0.3 : 0.5), w });
  }

  function initMapGestures() {
    const m = $("map");
    const ptrs = new Map();
    let last = null, startX = 0, startY = 0, vel = { x: 0, y: 0, t: 0 };
    const snapshot = () => {
      const ps = [...ptrs.values()];
      if (ps.length === 1) return { x: ps[0].x, y: ps[0].y };
      const [a, b] = ps;
      return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, d: Math.hypot(a.x - b.x, a.y - b.y) };
    };
    const hideHint = () => { $("mapHint").hidden = true; };

    m.addEventListener("pointerdown", (e) => {
      cancelAnimationFrame(animId);
      cancelAnimationFrame(inertiaId);
      ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (ptrs.size === 1) { dragMoved = false; startX = e.clientX; startY = e.clientY; vel = { x: 0, y: 0, t: performance.now() }; }
      last = ptrs.size <= 2 ? snapshot() : last;
    });
    window.addEventListener("pointermove", (e) => {
      if (!ptrs.has(e.pointerId)) return;
      ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (ptrs.size > 2 || !last) return;
      const now = snapshot();
      if (Math.hypot(e.clientX - startX, e.clientY - startY) > 6 || ptrs.size === 2) dragMoved = true;
      if (!dragMoved) return;
      hideHint();
      const unit = view.w / m.getBoundingClientRect().width;
      if (now.d && last.d) {
        const [sx, sy] = toMap(now.x, now.y);
        zoomAt(now.d / last.d, sx, sy);
      }
      const dx = now.x - last.x, dy = now.y - last.y;
      setView({ x: view.x - dx * unit, y: view.y - dy * unit, w: view.w });
      const t = performance.now(), dt = Math.max(1, t - vel.t);
      vel = { x: 0.7 * vel.x + 0.3 * (dx / dt), y: 0.7 * vel.y + 0.3 * (dy / dt), t };
      last = now;
    });
    const end = (e) => {
      if (!ptrs.delete(e.pointerId)) return;
      last = ptrs.size ? snapshot() : null;
      if (ptrs.size) return;
      // 松手后的惯性滑动
      if (dragMoved && !reduceMotion() && performance.now() - vel.t < 80 && Math.hypot(vel.x, vel.y) > 0.15) {
        let vx = vel.x, vy = vel.y, prev = performance.now();
        const glide = (now) => {
          const dt = now - prev; prev = now;
          const unit = view.w / m.getBoundingClientRect().width;
          setView({ x: view.x - vx * dt * unit, y: view.y - vy * dt * unit, w: view.w });
          vx *= Math.pow(0.94, dt / 16); vy *= Math.pow(0.94, dt / 16);
          if (Math.hypot(vx, vy) > 0.02) inertiaId = requestAnimationFrame(glide);
        };
        inertiaId = requestAnimationFrame(glide);
      }
      // dragMoved 保留到本次 click 之后再清
      if (dragMoved) setTimeout(() => (dragMoved = false), 0);
    };
    window.addEventListener("pointerup", end);
    window.addEventListener("pointercancel", end);

    m.addEventListener("wheel", (e) => {
      e.preventDefault();
      hideHint();
      const [sx, sy] = toMap(e.clientX, e.clientY);
      // 触控板双指捏合会带 ctrlKey：缩放
      if (e.ctrlKey) zoomAt(Math.exp(-e.deltaY * 0.01), sx, sy);
      else {
        // 普通滚轮/触控板：上下滑动地图，像在地图里往前走
        const unit = view.w / m.getBoundingClientRect().width;
        setView({ x: view.x + e.deltaX * unit, y: view.y + e.deltaY * unit, w: view.w });
      }
    }, { passive: false });
    m.addEventListener("dblclick", (e) => {
      const [sx, sy] = toMap(e.clientX, e.clientY);
      cancelAnimationFrame(animId);
      zoomAt(1.8, sx, sy);
    });

    const center = () => [view.x + view.w / 2, view.y + view.h / 2];
    $("zoomIn").addEventListener("click", () => zoomAt(1.5, ...center()));
    $("zoomOut").addEventListener("click", () => zoomAt(1 / 1.5, ...center()));
    $("zoomReset").addEventListener("click", () => animateView({ x: 0, y: 0, w: maxW() }));
    $("locateBtn").addEventListener("click", () => { const [x, y] = pointAtKm(mascotKm); focusOnXY(x, y, !$("sheet").hidden); });
    setView(view);
  }

  function renderHero() {
    const done = points.filter((p) => state.checked[p.id]);
    const furthest = done.reduce((m, p) => Math.max(m, p.km), 0);
    const glyphs = GLYPHS.filter((g) => points.some((p) => p.glyph === g && state.checked[p.id])).length;
    const cell = (v, label) => el("div", { class: "hero-stat" }, [el("b", { text: v }), el("span", { text: label })]);
    $("heroStats").replaceChildren(
      cell(`${done.length}/${points.length}`, "已打卡点位"),
      cell(fmtKm(furthest), "点亮赛道 km"),
      cell(`${glyphs}/5`, "光芯屏端网"),
    );
  }

  // 底部站点卡片条：像关卡选择
  function renderRail() {
    const cur = currentStation();
    $("rail").replaceChildren(...points.map((p) => {
      const done = !!state.checked[p.id];
      return el("button", {
        type: "button", "data-id": p.id,
        class: "rail-card" + (done ? " is-done" : "") + (p.id === cur.id ? " is-current" : ""),
        onclick: () => openPoint(p.id),
      }, [
        el("span", { class: "rail-glyph", text: p.glyph }),
        el("span", { class: "rail-main" }, [
          el("span", { class: "rail-name", text: p.name }),
          el("span", { class: "rail-sub", text: `${p.confirmed ? "" : "约 "}${fmtKm(p.km)} km · ${done ? "已点亮" : "未打卡"}` }),
        ]),
      ]);
    }));
    const curCard = $("rail").querySelector(".is-current");
    if (curCard) $("rail").scrollLeft = curCard.offsetLeft - 16;
  }

  function renderRoute() {
    renderHero();
    $("routeSummary").textContent = `${D.race.category} ${D.race.distanceKm} km · 华科 → 未来科技城`;
    $("progressPill").replaceChildren(String(checkedCount()), el("small", { text: `/ ${points.length} 已点亮` }));
    renderMap();
    renderRail();
  }

  // ---------- 点位详情 ----------
  function openPoint(id) {
    selectedId = id;
    const p = points.find((x) => x.id === id);
    const next = points[p.idx + 1];
    const done = state.checked[p.id];
    const body = $("sheetBody");
    body.replaceChildren(
      el("div", { class: "sheet-head", "data-glyph": p.glyph }, [
        el("div", null, [
          el("p", { class: "eyebrow", text: `第 ${p.idx + 1} 站 · ${p.chapter}` }),
          el("h2", { class: "sheet-title", id: "sheetTitle", text: p.name }),
        ]),
        el("button", { class: "sheet-close", type: "button", "aria-label": "关闭", text: "✕", onclick: closeSheet }),
      ]),
      el("div", { class: "tags" }, p.tags.map((t) => el("span", { class: "tag", text: t }))),
      el("div", { class: "dist-row" }, [
        el("div", { class: "dist-cell" }, [
          el("div", { class: "dist-label", text: p.confirmed ? "赛道位置" : "赛道位置（待确认）" }),
          el("div", { class: "dist-val" }, [fmtKm(p.km), el("small", { text: "km" })]),
        ]),
        el("div", { class: "dist-cell" }, next ? [
          el("div", { class: "dist-label", text: "距下一点位" }),
          el("div", { class: "dist-val" }, [fmtKm(next.km - p.km), el("small", { text: "km" })]),
          el("div", { class: "dist-next", text: "→ " + next.name }),
        ] : [
          el("div", { class: "dist-label", text: "距下一点位" }),
          el("div", { class: "dist-val", text: "终点" }),
        ]),
      ]),
      ...(done ? pointDetail(p) : [lockedPanel(p)]).filter(Boolean),
      el("div", { class: "sheet-actions" }, [
        el("button", {
          class: "btn " + (done ? "btn-ok" : "btn-primary"), type: "button", id: "checkinBtn",
          text: done ? "已打卡 ✓" : "打卡解锁", onclick: () => checkIn(p.id),
        }),
        el("button", {
          class: "btn btn-ghost", type: "button", text: "问问我的分身",
          onclick: () => { closeSheet(); switchTab("chat"); ask(`给我讲讲「${p.name}」这一站的故事`); },
        }),
      ]),
    );
    $("sheet").hidden = false;
    $("sheet").scrollTop = 0;
    $("view-route").classList.add("has-sheet");
    // 弹层只占下半屏：地图把该站移到上部，吉祥物走过去；可直接点别的站切换
    renderMap();
    renderRail();
    focusOnXY(p.xy[0], p.xy[1], true);
  }
  // 未打卡：只给一句引子和待解锁内容清单
  function lockedPanel(p) {
    const items = ["追光故事"];
    if (p.company) items.push("企业介绍", "本届参赛情况", "企业动态");
    if (p.service) items.push("赛事服务");
    return el("div", { class: "locked" }, [
      el("div", { class: "locked-top" }, [
        window.GGM_MASCOT.html("point", 52),
        el("p", { class: "locked-teaser", text: p.story.split("。")[0] + "。" }),
      ]),
      el("p", { class: "locked-h", text: "打卡后解锁" }),
      el("div", { class: "tags" }, items.map((t) => el("span", { class: "tag", text: t }))),
    ]);
  }

  // 已打卡：完整详情
  function pointDetail(p) {
    return [
      el("div", { class: "block" }, [
        el("p", { class: "block-h", text: "追光故事" }),
        el("p", { text: p.story }),
      ]),
      p.year ? el("div", { class: "year-row" }, [
        el("span", { class: "year-num", text: p.year.y }),
        el("span", { text: p.year.text }),
      ]) : null,
      p.service ? el("div", { class: "block" }, [
        el("p", { class: "block-h", text: "赛事服务" }),
        el("p", { text: p.service }),
      ]) : null,
      p.company ? el("div", { class: "company" }, [
        el("p", { class: "block-h" }, ["沿途企业 ", el("span", { class: "sample-tag", text: "示例" })]),
        el("p", { class: "company-name", text: p.company.name }),
        el("p", { text: p.company.intro }),
        el("p", { class: "block-h", text: "本届参赛" }),
        el("p", { text: p.participation }),
        el("p", { class: "block-h", text: "企业动态" }),
        el("ul", { class: "news" }, p.news.map((n) => el("li", null, [el("time", { text: n.date.slice(5) }), el("span", { text: n.text })]))),
      ]) : null,
      p.sponsor ? el("p", { class: "sponsor-note", text: "本点位企业冠名位招募中，冠名企业的介绍和动态会显示在这里。" }) : null,
    ];
  }

  function closeSheet() {
    $("sheet").hidden = true;
    $("view-route").classList.remove("has-sheet");
    selectedId = null;
    renderMap();
    renderRail();
  }
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !$("sheet").hidden) closeSheet(); });

  function checkIn(id) {
    if (state.checked[id]) return;
    // 原型直接打卡；正式版校验定位是否在点位范围内
    state.checked[id] = new Date().toISOString();
    save();
    const p = points.find((x) => x.id === id);
    celebrate(p);
    renderRoute();
    openPoint(id);
  }

  // 打卡庆祝：吉祥物欢呼 + 点亮提示
  let celebrateTimer;
  function celebrate(p) {
    const box = $("celebrate");
    const done = points.filter((x) => state.checked[x.id]);
    const furthest = done.reduce((m, x) => Math.max(m, x.km), 0);
    box.replaceChildren(
      el("div", { class: "celebrate-card" }, [
        window.GGM_MASCOT.html("cheer", 120),
        el("p", { class: "celebrate-glyph", text: p.glyph }),
        el("p", { class: "celebrate-title", text: `点亮「${p.chapter}」` }),
        el("p", { class: "celebrate-sub", text: `${done.length}/${points.length} 站 · 赛道已点亮 ${fmtKm(furthest)} km` }),
      ]),
    );
    box.hidden = false;
    clearTimeout(celebrateTimer);
    celebrateTimer = setTimeout(() => (box.hidden = true), 1800);
  }

  // ---------- 我的 ----------
  const BADGES = [
    { key: "first", label: "初次打卡", mark: "1", test: () => checkedCount() >= 1 },
    { key: "half", label: "过半程", mark: "21K", test: () => points.some((p) => state.checked[p.id] && p.km >= D.race.halfKm) },
    { key: "glyphs", label: "光芯屏端网", mark: "光", test: () => GLYPHS.every((g) => points.some((p) => p.glyph === g && state.checked[p.id])) },
    { key: "all", label: "追光全程", mark: "42K", test: () => checkedCount() === points.length },
    { key: "avatar", label: "生成分身", mark: "ME", test: () => !!state.avatar },
  ];
  function renderMe() {
    renderAvatars();
    $("nickname").value = state.nickname;
    const cs = $("cardStatus");
    cs.replaceChildren(state.card ? "● 跑者卡已绑定" : "○ 未绑定跑者卡");
    if (state.card) cs.append(el("span", { class: "card-no", text: state.card }));

    const done = points.filter((p) => state.checked[p.id]);
    const furthest = done.reduce((m, p) => Math.max(m, p.km), 0);
    $("stats").replaceChildren(
      stat(String(done.length), "/" + points.length, "已打卡点位"),
      stat(fmtKm(furthest), "km", "解锁赛道"),
      stat(String(state.records.length), "场", "跑马记录"),
    );
    $("badges").replaceChildren(...BADGES.map((b) =>
      el("div", { class: "badge" + (b.test() ? " is-on" : "") }, [
        el("span", { class: "badge-icon", text: b.mark }),
        el("span", { text: b.label }),
      ])
    ));
    renderRecords();
  }

  // ---------- 跑马记录 ----------
  const toSec = (t) => t.split(":").reduce((a, n) => a * 60 + Number(n), 0);
  function bestIds() {
    const best = {};
    state.records.forEach((r) => {
      if (!best[r.category] || toSec(r.time) < toSec(best[r.category].time)) best[r.category] = r;
    });
    return new Set(Object.values(best).map((r) => r.id));
  }
  function renderRecords() {
    const pb = bestIds();
    const list = [...state.records].sort((a, b) => b.date.localeCompare(a.date));
    $("records").replaceChildren(...(list.length ? list.map((r) =>
      el("li", null, [
        el("span", { class: "rec-name" }, [
          r.race,
          pb.has(r.id) ? el("span", { class: "pb-tag", text: "个人最好" }) : null,
          r.sample ? el("span", { class: "sample-tag", text: "示例" }) : null,
        ]),
        el("span", { class: "rec-time", text: r.time }),
        el("span", { class: "rec-sub" }, [
          `${r.category} · ${r.date}`,
          el("button", { class: "rec-del", type: "button", text: "删除", "aria-label": "删除 " + r.race, onclick: () => deleteRecord(r.id) }),
        ]),
      ])
    ) : [el("li", { class: "rec-empty", text: "还没有记录，点「添加记录」录入你的第一场比赛。" })]));
    $("recordsCount").textContent = state.records.length ? `共 ${state.records.length} 场` : "";
  }
  function deleteRecord(id) {
    state.records = state.records.filter((r) => r.id !== id);
    save();
    renderMe();
    toast("记录已删除");
  }
  $("addRecordBtn").addEventListener("click", () => {
    const f = $("recordForm");
    f.hidden = !f.hidden;
    if (!f.hidden) {
      if (!$("recDate").value) $("recDate").value = new Date().toISOString().slice(0, 10);
      $("recRace").focus();
    }
  });
  $("recCancel").addEventListener("click", () => { $("recordForm").hidden = true; $("recError").hidden = true; });
  $("recordForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const race = $("recRace").value.trim();
    const category = $("recCategory").value;
    const time = $("recTime").value.trim().replace(/：/g, ":");
    const date = $("recDate").value;
    const err = !race ? "请填写赛事名称"
      : !/^\d{1,2}:[0-5]\d:[0-5]\d$/.test(time) ? "成绩格式是 时:分:秒，例如 4:12:36"
      : !date ? "请选择比赛日期" : "";
    if (err) { $("recError").textContent = err; $("recError").hidden = false; return; }
    $("recError").hidden = true;
    state.records.push({ id: "r" + Date.now(), race, category, time, date });
    save();
    $("recordForm").reset();
    $("recordForm").hidden = true;
    renderMe();
    toast("已添加：" + race);
  });
  function stat(val, unit, label) {
    return el("div", { class: "stat" }, [
      el("div", { class: "stat-val" }, [val, el("small", { text: unit })]),
      el("div", { class: "stat-label", text: label }),
    ]);
  }
  $("nickname").addEventListener("change", (e) => {
    state.nickname = e.target.value.trim() || "跑者";
    save();
    renderAvatars();
  });

  // 拍照生成形象：演示版在本机把照片处理成品牌色的扁平色块头像
  $("photoInput").addEventListener("change", (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      state.avatar = flatten(img);
      URL.revokeObjectURL(url);
      save();
      renderMe();
      $("photoLabel").textContent = "重新拍照生成";
      toast("你的跑者形象已生成");
    };
    img.onerror = () => { URL.revokeObjectURL(url); toast("这张图片读不出来，换一张试试"); };
    img.src = url;
    e.target.value = "";
  });
  function flatten(img) {
    const S = 240;
    const c = document.createElement("canvas");
    c.width = c.height = S;
    const ctx = c.getContext("2d");
    const side = Math.min(img.width, img.height);
    ctx.drawImage(img, (img.width - side) / 2, (img.height - side) / 2, side, side, 0, 0, S, S);
    const data = ctx.getImageData(0, 0, S, S);
    // 按亮度分 4 档映射到固定色板，得到扁平插画感
    const palette = [[19, 33, 58], [29, 85, 224], [242, 97, 45], [255, 236, 214]];
    const px = data.data;
    for (let i = 0; i < px.length; i += 4) {
      const l = 0.299 * px[i] + 0.587 * px[i + 1] + 0.114 * px[i + 2];
      const c4 = palette[l < 60 ? 0 : l < 115 ? 1 : l < 175 ? 2 : 3];
      px[i] = c4[0]; px[i + 1] = c4[1]; px[i + 2] = c4[2];
    }
    ctx.putImageData(data, 0, 0);
    return c.toDataURL("image/jpeg", 0.85);
  }

  let resetArmed = false;
  $("resetBtn").addEventListener("click", () => {
    if (!resetArmed) {
      resetArmed = true;
      $("resetHint").hidden = false;
      setTimeout(() => { resetArmed = false; $("resetHint").hidden = true; }, 3000);
      return;
    }
    state = freshState();
    save();
    location.reload();
  });

  // ---------- 智能体 ----------
  // 有 Claude 能力时走大模型；否则（本地打开、无权限）用本地规则回答
  let sampleFn = null;
  let aiReady = false;
  const history = [];
  const CHIPS = ["什么是「追光五十年」？", "帮我分析一下我的成绩", "下一个该去哪个点位？", "全马跑进 4 小时要什么配速？", "赛前一天吃什么？", "第一次跑全马怎么准备？"];

  function setMode(text) { $("aiMode").textContent = text; }

  async function initAI() {
    try {
      if (window.claude && typeof window.claude.use === "function") sampleFn = await window.claude.use("sample");
    } catch (e) { sampleFn = null; }
    aiReady = true;
    setMode(sampleFn ? "AI 在线 · 你的马拉松分身" : "演示模式 · 本地预设回答");
  }

  function addMsg(role, text) {
    const bubble = el("div", { class: "msg-bubble", text });
    const row = el("div", { class: "msg msg-" + role }, role === "bot" ? [el("span", { class: "avatar avatar-sm" }), bubble] : [bubble]);
    if (role === "bot") renderAvatar(row.firstChild);
    $("chatLog").append(row);
    $("chatLog").scrollTop = $("chatLog").scrollHeight;
    return bubble;
  }

  function recordsText() {
    return [...state.records].sort((a, b) => a.date.localeCompare(b.date))
      .map((r) => `${r.date} ${r.race} ${r.category} ${r.time}${r.sample ? "（示例记录）" : ""}`).join("；");
  }

  function contextText() {
    const r = D.race;
    const lines = points.map((p) =>
      `${p.idx + 1}. ${p.role ? p.role + "·" : ""}${p.name}（${p.chapter}）｜约 ${fmtKm(p.km)} km${p.confirmed ? "" : "（位置为方案，待确认）"}｜${p.tags.join("、")}｜${p.story}${p.year ? "｜" + p.year.y + "：" + p.year.text : ""}${p.service ? "｜" + p.service : ""}｜${state.checked[p.id] ? "用户已打卡" : "用户未打卡"}`
    );
    return `赛事：${r.edition} ${r.name}，主题「${r.theme}」，${r.date} 起跑，${r.runners}参赛，${r.category} ${r.distanceKm} km（另有半程），起点华中科技大学南大门，一路向东，终点未来科技城「马蹄莲」。\n主题故事：${r.story}\n点位：\n${lines.join("\n")}\n用户昵称：${state.nickname}；已打卡 ${checkedCount()}/${points.length}。\n用户的跑马记录：${recordsText() || "暂无"}`;
  }

  function buildPrompt(q) {
    const past = history.slice(-8).map((m) => (m.role === "user" ? "用户：" : "我：") + m.content).join("\n");
    return [
      "你在扮演「马拉松世界的我」：用户在光谷马拉松小程序里的跑者分身。",
      "规则：用中文，口语、亲切、简短（一般不超过 150 字，不用 Markdown 标题和表格）；称呼用户为「你」，自称「我」。",
      "能回答马拉松训练、装备、饮食、配速、伤病预防等常识，以及下方赛道与沿途企业信息；能根据用户的跑马记录分析成绩、给出建议。企业信息和标了示例的记录是演示数据，提到时说明是示例。",
      "中间点位的具体位置还是方案；被问到资料里没有的事实（具体企业、补给站位置、关门时间等）时，直接说「这部分资料还没录入」，不要编造。",
      "涉及伤病或身体不适时，提醒就医。",
      "",
      "【赛道资料】",
      contextText(),
      "",
      past ? "【之前的对话】\n" + past + "\n" : "",
      "【用户刚说】" + q,
      "请直接回复用户。",
    ].join("\n");
  }

  function localReply(q) {
    const r = D.race;
    const hit = points.find((p) => q.includes(p.name) || q.includes(p.chapter));
    if (hit) {
      const next = points[hit.idx + 1];
      return `「${hit.name}」是第 ${hit.idx + 1} 站「${hit.chapter}」，在赛道约 ${fmtKm(hit.km)} km 处。\n${hit.story}` +
        (next ? `\n从这里到下一站「${next.name}」还有约 ${fmtKm(next.km - hit.km)} km。` : "\n这里就是终点，恭喜你跑完五十年追光路！");
    }
    if (/追光|五十年|50年|故事|光芯屏端网/.test(q))
      return r.story + "\n这次赛道上的「光、芯、屏、端、网」五站，就是按这条产业链设计的，集齐有专属徽章。";
    if (/多长|全程|线路|路线|赛道|起点|终点|从哪/.test(q))
      return `${r.edition} ${r.name}${r.date.slice(5, 10).replace("-", " 月 ")} 日早上 8 点起跑，${r.runners}参赛。全程 ${r.distanceKm} km，从${points[0].name}出发，一路向东，终点是${points[points.length - 1].name}。沿途 ${points.length} 个打卡点位，去「线路」页可以看到每一站。`;
    if (/记录|成绩|PB|最好|分析/.test(q)) {
      if (!state.records.length) return "你还没有跑马记录。去「我的」页点「添加记录」，把比赛成绩录进来，我就能帮你分析。";
      const pb = bestIds();
      const lines = state.records.filter((x) => pb.has(x.id)).map((x) => `${x.category}：${x.time}（${x.race}）`);
      return `你一共记录了 ${state.records.length} 场比赛。各项目的个人最好成绩：\n${lines.join("\n")}\n继续保持，下一场争取再突破！`;
    }
    if (/下一个|下一站|该去|还没打卡/.test(q)) {
      const n = points.find((p) => !state.checked[p.id]);
      return n ? `你还没打卡「${n.name}」（${n.chapter}），在赛道约 ${fmtKm(n.km)} km 处。到了记得打卡！` : `${points.length} 个点位你已经全部集齐了，五十年追光路跑完啦！`;
    }
    if (/配速|跑进|多久/.test(q))
      return "全马 42.195 km 想跑进 4 小时，平均配速要快于 5'41\"/km。马拉松最难的不是起跑，是中后程不掉速：前 10 km 比目标慢 5~10 秒，半程后稳住，30 km 以后再看状态。";
    if (/吃|饮食|补给|喝/.test(q))
      return "赛前一天以米饭、面条这类好消化的碳水为主，少吃油炸和辛辣，不尝试没吃过的东西。当天起跑前 2~3 小时吃早餐，赛中每个补给站少量补水，10 km 后每 40 分钟左右补一支能量胶。";
    if (/准备|训练|第一次|新手|入门/.test(q))
      return "第一次跑全马，建议先有半马经验，再用 16~20 周准备：每周跑 4 次左右，其中一次长距离慢跑，逐步加到 30~32 km；每周加 1~2 次力量训练。赛前两周减量，保证睡眠。身体不舒服就别硬撑。";
    return "这个问题我还在学习中。演示模式下我可以聊：「追光五十年」的故事、赛道和各个点位、配速、赛前饮食和训练。正式版接入大模型后，什么都能聊。";
  }

  let busy = false;
  async function ask(q) {
    q = q.trim();
    if (!q || busy) return;
    busy = true;
    $("sendBtn").disabled = true;
    addMsg("user", q);
    const bubble = addMsg("bot", "思考中…");
    bubble.classList.add("is-thinking");
    let answer = "";
    if (!aiReady) await initAI();
    if (sampleFn) {
      try {
        const res = await sampleFn(buildPrompt(q), {
          modelTier: "quick",
          cache: false,
          onText: ({ text }) => { bubble.classList.remove("is-thinking"); bubble.textContent = text; $("chatLog").scrollTop = $("chatLog").scrollHeight; },
        });
        answer = res.text;
      } catch (e) {
        if (e && e.code === "not_granted") { sampleFn = null; setMode("演示模式 · 本地预设回答"); }
        answer = (e && e.text) || "";
        if (!answer) {
          answer = localReply(q);
          if (e && e.code === "rate_limited") toast("提问太频繁，先用预设回答");
        }
      }
    } else {
      await new Promise((r) => setTimeout(r, 400));
      answer = localReply(q);
    }
    bubble.classList.remove("is-thinking");
    bubble.textContent = answer;
    history.push({ role: "user", content: q }, { role: "assistant", content: answer });
    $("chatLog").scrollTop = $("chatLog").scrollHeight;
    busy = false;
    $("sendBtn").disabled = false;
  }

  function initChat() {
    addMsg("bot", `嗨，我是马拉松世界的你。\n${D.race.edition} ${D.race.name}「${D.race.theme}」：从一根光纤的起点，跑进一座创新之城。赛道故事、训练和配速，都可以问我。`);
    $("chips").replaceChildren(...CHIPS.map((c) => el("button", { class: "chip", type: "button", text: c, onclick: () => ask(c) })));
    $("composer").addEventListener("submit", (e) => {
      e.preventDefault();
      const input = $("chatInput");
      const q = input.value;
      input.value = "";
      ask(q);
    });
  }

  // 页面里固定的吉祥物位置
  function initMascotSpots() {
    const M = window.GGM_MASCOT;
    $("splashMascot").append(M.html("wave", 96, M.name + "向你挥手"));
    $("heroMascot").append(M.html("idle", 84));
    $("celebrate").addEventListener("click", () => ($("celebrate").hidden = true));
  }

  // ---------- 启动 ----------
  initSplash();
  initChat();
  initMascotSpots();
  initMap();
  renderRoute();
  renderMe();
  initAI();
})();
