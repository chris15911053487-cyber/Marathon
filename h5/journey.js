// 「跑进光谷长卷」引擎：GGM_JOURNEY.mount(root, opt) 在 root 里画出长卷（正面）和光谷休闲指南（背面）。
// 原型长卷页（index.html）和独立演示页（journey.html）共用。数据来自 data.js：points / course / leisure，
// 以及 history.timeline 里带 km 的条目（站点之间的年份小路标）。
//
// opt:
//   data         window.GGM_DATA
//   standalone   true 时显示开场页、空格键自动跑
//   isChecked    (id) => 是否已打卡；不传则不显示打卡相关
//   onCheckIn    (id) => 点「打卡点亮」
//   onDetail     (id) => 点「详情」
//   onAsk        (text) => 点「问追光仔」，把问题交给智能体
//   progress     () => 「3/14」这类打卡进度文字
//   bottomInset  底部被页面其他元素（如 Tab 栏）盖住的高度，地面和按钮会让出这一块
//   runner       () => 用户自己的跑步形象 SVG（avatar.js 的 runner），没有形象时返回 null
//   runAsMe / setRunAsMe   读写「长卷里用我的形象跑」，配合 runner 使用；avatarURL () => 切换按钮上显示的头像
//   onYear       (year) => 年份小路标卡片上点「在回顾里看」；不传则不显示这个按钮
//   frontName    正面的叫法，显示在「↺ 回到…」按钮上，默认「长卷」
//   timeline     false 时地图上不放大事记（站点路牌和年份小路标都不画），默认 true
//   leisure      false 时不要背面的休闲指南（不显示「吃喝玩乐」按钮），默认 true
// 返回 { goTo(km|id), showYear(year), showLeisure({cat, code}), showScroll(), refresh() }
// GGM_JOURNEY.leisure(root, {data, onAsk, bottomInset}) 单独挂载休闲指南（不带长卷），返回 { show({cat, code}) }
(function () {
  "use strict";

  // 跑步版追光仔（薄荷圆球 + 头戴耳机，立体画法和 mascot.js 一致；journey.html 不加载 mascot.js，所以这里单独画）
  const RUNNER = (() => {
    const hand = (x, y) => `<circle cx="${x}" cy="${y}" r="12" fill="url(#jrHand)" stroke="url(#jrLine)" stroke-width="3.5"/><ellipse cx="${x - 3}" cy="${y - 4}" rx="4" ry="2.6" fill="#fff" opacity="0.85"/>`;
    const foot = (cls, op) => `<g class="shoe ${cls}"><path d="M85 190 a15 13 0 0 1 30 0 z" fill="url(#jrFoot)" opacity="${op}"/><ellipse cx="96" cy="182" rx="5" ry="2.4" fill="#fff" opacity="0.7"/></g>`;
    return '<svg class="jr-runner" viewBox="-20 -20 240 230" aria-hidden="true"><defs>' +
      '<radialGradient id="jrGrad" cx="0.42" cy="0.4" r="0.66" fx="0.36" fy="0.32"><stop offset="0" stop-color="#ffffff"/><stop offset="0.55" stop-color="#e8fcf6"/><stop offset="0.88" stop-color="#bdf3e3"/><stop offset="1" stop-color="#8fe9d0"/></radialGradient>' +
      '<radialGradient id="jrGradB" cx="0.74" cy="0.24" r="0.42"><stop offset="0" stop-color="#4f8ff7" stop-opacity="0.32"/><stop offset="1" stop-color="#4f8ff7" stop-opacity="0"/></radialGradient>' +
      '<linearGradient id="jrLine" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2fd9b4"/><stop offset="1" stop-color="#7ef3db"/></linearGradient>' +
      '<radialGradient id="jrHand" cx="0.35" cy="0.3" r="0.8"><stop offset="0" stop-color="#ffffff"/><stop offset="0.6" stop-color="#e2fbf4"/><stop offset="1" stop-color="#a6eedb"/></radialGradient>' +
      '<linearGradient id="jrFoot" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5ff3d2"/><stop offset="1" stop-color="#14c79f"/></linearGradient>' +
      '<linearGradient id="jrBand" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#8fc0ff"/><stop offset="0.5" stop-color="#5a98f8"/><stop offset="1" stop-color="#3a74e6"/></linearGradient>' +
      '<filter id="jrSoft" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="5"/></filter></defs>' +
      '<ellipse cx="100" cy="192" rx="50" ry="8" fill="#14b98f" opacity="0.3" filter="url(#jrSoft)"/>' +
      '<g class="lean"><g class="bob">' +
      `<g class="arm a1">${hand(46, 146)}</g>` + foot("s1", 0.8) +
      '<circle cx="100" cy="112" r="64" fill="url(#jrGrad)"/><circle cx="100" cy="112" r="64" fill="url(#jrGradB)"/><circle cx="100" cy="112" r="64" fill="none" stroke="url(#jrLine)" stroke-width="4.5"/>' +
      '<path d="M62 84 Q70 66 88 58" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round" opacity="0.95"/><circle cx="58" cy="98" r="3.5" fill="#fff" opacity="0.9"/>' +
      '<path d="M70 164 Q100 178 130 164" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity="0.6"/>' +
      // 朝右跑：五官往右偏一点
      '<ellipse cx="96" cy="103" rx="5.5" ry="7" fill="#13262b"/><ellipse cx="124" cy="103" rx="5.5" ry="7" fill="#13262b"/><circle cx="98" cy="100" r="1.9" fill="#fff"/><circle cx="126" cy="100" r="1.9" fill="#fff"/>' +
      '<path d="M88 119 Q110 138 132 119" fill="none" stroke="#13262b" stroke-width="5" stroke-linecap="round"/>' +
      '<ellipse cx="80" cy="122" rx="8" ry="4.5" fill="#ff7a96" opacity="0.3"/><ellipse cx="138" cy="122" rx="8" ry="4.5" fill="#ff7a96" opacity="0.3"/>' +
      '<path d="M34 108 A68 70 0 0 1 166 108" fill="none" stroke="url(#jrBand)" stroke-width="13" stroke-linecap="round"/>' +
      '<path d="M44 92 A62 62 0 0 1 104 46" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity="0.6"/>' +
      '<rect x="22" y="94" width="24" height="40" rx="12" fill="url(#jrBand)"/><rect x="154" y="94" width="24" height="40" rx="12" fill="url(#jrBand)"/>' +
      '<ellipse cx="30" cy="104" rx="4" ry="6" fill="#fff" opacity="0.55"/><ellipse cx="162" cy="104" rx="4" ry="6" fill="#fff" opacity="0.55"/>' +
      foot("s2", 1) + `<g class="arm a2">${hand(156, 146)}</g>` +
      '</g></g></svg>';
  })();

  const ICON = {
    play: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M7 5v14l12-7z"/></svg>',
    pause: '<svg viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="5" width="4" height="14" rx="1"/><rect x="14" y="5" width="4" height="14" rx="1"/></svg>',
    reset: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 1 0 3-6.7"/><path d="M3 4v5h5"/></svg>',
    flip: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 4 3 6v14l6-2 6 2 6-2V4l-6 2z"/><path d="M9 4v14M15 6v14"/></svg>',
  };

  const TEMPLATE = `
    <div class="jr-flip">
      <div class="jr-face jr-front">
        <div class="jr-scene" data-r="scene" aria-label="光谷马拉松长卷，左右拖动奔跑">
          <div class="jr-stars" data-r="stars"></div>
          <div class="jr-sun" data-r="sun"></div>
          <div class="jr-layer" data-r="cloud"></div>
          <div class="jr-layer" data-r="far2"></div>
          <div class="jr-layer" data-r="far"></div>
          <div class="jr-ground jr-grass" data-r="grass"></div>
          <div class="jr-layer" data-r="mid"></div>
          <div class="jr-layer" data-r="bb"></div>
          <div class="jr-ground jr-road" data-r="roadBg"></div>
          <div class="jr-ground jr-walk" data-r="walk"></div>
          <div class="jr-layer" data-r="road"></div>
          <div class="jr-hero" data-r="hero"><div class="jr-hero-flip" data-r="heroFlip">${RUNNER}</div></div>
          <div class="jr-bubble" data-r="bubble"></div>
          <div class="jr-layer" data-r="fore"></div>
        </div>
        <div class="jr-hud" data-r="hud">
          <div class="jr-km"><span data-r="km">0.0</span><small data-r="kmSub"></small></div>
          <div class="jr-mm">
            <svg class="jr-minimap" data-r="minimap" aria-hidden="true"></svg>
            <div class="jr-mm-cap"><span>赛道示意 · 据官方赛道图</span><span data-r="zoneName"></span></div>
          </div>
        </div>
        <div class="jr-ymcard" data-r="ym" hidden aria-live="polite">
          <button type="button" class="jr-x" data-r="ymX" aria-label="关闭">✕</button>
          <b data-r="ymY"></b><span data-r="ymT"></span>
          <button type="button" class="jr-ym-go" data-r="ymGo">在回顾里看 →</button>
        </div>
        <div class="jr-card" data-r="card" aria-live="polite">
          <div class="jr-card-top"><span data-r="cChapter"></span><span class="jr-chip" data-r="cChip"></span><span class="jr-chip done" data-r="cDone" hidden>✓ 已点亮</span></div>
          <div class="jr-card-mid"><h3 data-r="cTitle"></h3><div class="jr-stats" data-r="cStats"></div></div>
          <p data-r="cText" hidden></p>
          <div class="jr-actions" data-r="cActions"></div>
        </div>
        <div class="jr-controls">
          <button type="button" class="jr-btn primary" data-r="autoBtn" aria-pressed="false"></button>
          <button type="button" class="jr-btn" data-r="resetBtn" aria-label="回到起点">${ICON.reset}</button>
          <button type="button" class="jr-btn" data-r="flipBtn">${ICON.flip}吃喝玩乐</button>
          <button type="button" class="jr-btn jr-me" data-r="meBtn" hidden></button>
        </div>
      </div>
      <div class="jr-face jr-back">
        <header class="jr-back-head">
          <div><b>光谷休闲指南</b><span>跑过光谷 · 阅读城市 · 运动生活</span></div>
          <button type="button" class="jr-btn" data-r="backBtn">↺ 回到长卷</button>
        </header>
      </div>
    </div>`;

  // 光谷休闲指南（长卷背面，也可以单独挂载，见 leisure()）
  const LEISURE = `
        <div class="jr-cats" data-z="cats"></div>
        <div class="jr-lmap" data-z="lmap"><div class="jr-lmap-in" data-z="lmapIn"></div></div>
        <p class="jr-lmap-note">左右滑动查看 · 点地图上的编号看详情</p>
        <div class="jr-spot" data-z="spot" hidden>
          <span class="jr-spot-code" data-z="sCode"></span>
          <div class="jr-spot-main"><b data-z="sName"></b><span data-z="sCat"></span></div>
          <button type="button" class="jr-ask" data-z="sAsk">问追光仔</button>
          <button type="button" class="jr-x" data-z="sClose" aria-label="关闭">✕</button>
        </div>`;

  const INTRO = `
    <div class="jr-intro" data-r="intro">
      <div class="jr-intro-box">
        <div class="jr-intro-kicker">2026 光谷马拉松 · 追光五十年</div>
        <h1>跑进光谷长卷</h1>
        <p>和追光仔一起，从华科南大门出发，一路向东追着日出跑完 42.195 公里。<br>自动跑会在每一站停一下；也可以向左拖动画面自己跑。点「吃喝玩乐」翻到地图背面。</p>
        <button type="button" class="jr-btn primary" data-r="startBtn">出发</button>
      </div>
    </div>`;

  // 天色：随里程从黎明到白天。p, 天顶, 地平线, 远景, 远景2, 草地, 路面
  const SKY = [
    [0.00, "#6fa6ea", "#ffd9c4", "#93abd6", "#adc0e2", "#5f9f78", "#4f5c76"],
    [0.12, "#4f93e8", "#ffe2c0", "#8aa6d4", "#a8bde2", "#6aab74", "#55617a"],
    [0.30, "#3f7fe0", "#ffd8a8", "#7f95c9", "#9fb0d8", "#7fb069", "#5c6780"],
    [0.65, "#3d97ef", "#d4ecff", "#9db8de", "#bccde8", "#86c06f", "#626d86"],
    [1.00, "#5b86e6", "#ffe0ad", "#9fb0dc", "#c3c9e6", "#8cbf6c", "#5f6a84"],
  ];
  const SKY_VARS = ["--jr-sky-top", "--jr-sky-bot", "--jr-far", "--jr-far2", "--jr-grass", "--jr-road"];
  const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const mix = (a, b, t) => "#" + hex(a).map((v, i) => Math.round(v + (hex(b)[i] - v) * t).toString(16).padStart(2, "0")).join("");
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const svg = (w, h, inner, style) => `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" style="${style || ""}" aria-hidden="true">${inner}</svg>`;

  const F = { cloud: 0.04, far2: 0.12, far: 0.25, mid: 0.6, road: 1, fore: 1.5 }; // 各层视差系数
  const AUTO_V = 0.42;   // 自动跑：km/秒
  const STOP_MS = 3000;  // 自动跑到站停留，每条大事记再加 STOP_PER
  const STOP_PER = 500;
  const ZONE_IN = 0.6, ZONE_OUT = 0.4; // 区域卡片：到站前 0.6 km 出现，跑过 0.4 km 就收起

  function mount(root, opt) {
    const D = opt.data, P = D.points, TOTAL = D.race.distanceKm;
    // 站点之间的年份小路标：大事记里没做成站点路牌的年份，data.js 里给了 km
    const TL = opt.timeline !== false;
    const YM = (TL && D.history && D.history.timeline || []).filter((x) => x.km != null).map((x) => ({ y: x.y, t: x.t, km: x.km }));
    const app = typeof opt.isChecked === "function";
    const inset = opt.bottomInset || 0;
    root.classList.add("jr");
    root.style.setProperty("--jr-inset", inset + "px");
    root.innerHTML = TEMPLATE + (opt.standalone ? INTRO : "");
    const R = {};
    root.querySelectorAll("[data-r]").forEach((n) => (R[n.dataset.r] = n));
    if (opt.frontName) R.backBtn.textContent = "↺ 回到" + opt.frontName;

    // 赛道折线：补齐拐点的里程
    const COURSE = D.course.map((p) => p.slice());
    for (let i = 0; i < COURSE.length - 1;) {
      let j = i + 1;
      while (COURSE[j][2] == null) j++;
      const seg = [];
      let total = 0;
      for (let k = i; k < j; k++) { const d = Math.hypot(COURSE[k + 1][0] - COURSE[k][0], COURSE[k + 1][1] - COURSE[k][1]); seg.push(d); total += d; }
      let acc = 0;
      for (let k = i + 1; k < j; k++) { acc += seg[k - i - 1]; COURSE[k][2] = COURSE[i][2] + (COURSE[j][2] - COURSE[i][2]) * acc / total; }
      i = j;
    }
    function courseAt(km) {
      for (let i = 1; i < COURSE.length; i++) {
        const a = COURSE[i - 1], b = COURSE[i];
        if (km <= b[2]) { const t = (km - a[2]) / ((b[2] - a[2]) || 1); return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; }
      }
      const l = COURSE[COURSE.length - 1];
      return [l[0], l[1]];
    }

    // ---------- 场景搭建（尺寸变化时重建） ----------
    let W = 0, H = 0, G0, R0, R1, PPK, HX, heroSize, sparks = [];
    let seed = 7;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const span = (f) => TOTAL * PPK * f + W * 2;
    const zoneX = (km, f) => HX + km * PPK * f;
    const revealed = new Set();

    function skyline(f, minH, maxH, color, dense) {
      const w = span(f), base = G0 + 2;
      let d = "", x = -40;
      while (x < w) {
        const bw = 18 + rnd() * (dense ? 34 : 50), bh = minH + rnd() * (maxH - minH);
        d += `M${x.toFixed(0)} ${base}V${(base - bh).toFixed(0)}H${(x + bw).toFixed(0)}V${base}Z`;
        if (rnd() < 0.12) { const a = (10 + rnd() * 16).toFixed(0); d += `M${(x + bw / 2 - 1).toFixed(0)} ${(base - bh).toFixed(0)}v-${a}h2v${a}Z`; }
        x += bw + rnd() * 6;
      }
      return svg(w, H, `<path d="${d}" fill="${color}"/>`, "position:absolute;left:0;top:0");
    }
    function tree(x, s, base, hue) {
      const h = 46 * s, c = ["#3f9b6a", "#52b07a", "#2f8a5f", "#6cbf86"][hue % 4];
      return `<div style="left:${x}px;top:${base - h}px">${svg(30 * s, h,
        `<rect x="${13 * s}" y="${26 * s}" width="${4 * s}" height="${20 * s}" fill="#6b5844"/><ellipse cx="${15 * s}" cy="${16 * s}" rx="${14 * s}" ry="${16 * s}" fill="${c}"/>` +
        `<ellipse cx="${10 * s}" cy="${11 * s}" rx="${5 * s}" ry="${6 * s}" fill="#fff" opacity="0.18"/>`)}</div>`;
    }
    function fan(x, base, s, i) {
      const shirt = ["#2f5bff", "#ff7a3d", "#10b47f", "#ffc65a", "#e84a8a"][i % 5], skin = ["#f4c9a0", "#e8b48a", "#d9a074"][i % 3];
      const flag = i % 3 === 0 ? `<path d="M${30 * s} ${4 * s}v${-22 * s}l${16 * s} ${6 * s}-${16 * s} ${6 * s}" fill="${["#ff7a3d", "#2f5bff", "#ffc65a"][i % 3]}" stroke="#555" stroke-width="1"/>` : "";
      return `<div class="jr-fan" style="left:${x}px;top:${base - 60 * s}px">${svg(50 * s, 82 * s,
        `<g transform="translate(0 ${22 * s})"><g class="arms" style="animation-delay:${-(i % 7) * 0.1}s">` +
        `<path d="M${14 * s} ${22 * s}L${6 * s} ${2 * s}M${30 * s} ${22 * s}L${38 * s} ${2 * s}" stroke="${skin}" stroke-width="${5 * s}" stroke-linecap="round"/>${flag}</g>` +
        `<circle cx="${22 * s}" cy="${12 * s}" r="${8 * s}" fill="${skin}"/><path d="M${12 * s} ${10 * s}q${10 * s} ${-12 * s} ${20 * s} 0" fill="#2b2b33"/>` +
        `<rect x="${11 * s}" y="${20 * s}" width="${22 * s}" height="${26 * s}" rx="${7 * s}" fill="${shirt}"/>` +
        `<rect x="${12 * s}" y="${44 * s}" width="${8 * s}" height="${14 * s}" fill="#3a4160"/><rect x="${24 * s}" y="${44 * s}" width="${8 * s}" height="${14 * s}" fill="#3a4160"/></g>`,
        "overflow:visible")}</div>`;
    }
    function arch(x, label, top, bottom) {
      const w = 210, h = bottom - top;
      return `<div style="left:${x - w / 2}px;top:${top}px">${svg(w, h,
        `<rect x="6" y="0" width="16" height="${h}" rx="4" fill="#3f86f5"/><rect x="${w - 22}" y="0" width="16" height="${h}" rx="4" fill="#3f86f5"/>` +
        `<rect x="0" y="0" width="${w}" height="38" rx="10" fill="#ffffff"/><rect x="3" y="3" width="${w - 6}" height="32" rx="8" fill="none" stroke="#33dcbc" stroke-width="2"/>` +
        `<text x="${w / 2}" y="26" text-anchor="middle" font-family="Barlow Condensed, Noto Sans SC, sans-serif" font-weight="700" font-size="20" fill="#3f86f5">${esc(label)}</text>`)}</div>`;
    }

    function build() {
      W = root.clientWidth; H = root.clientHeight;
      if (!W || !H) return false;
      seed = 7;
      const Hs = H - inset; // 地面按可见高度排
      G0 = Math.round(Hs * 0.64); R0 = Math.round(Hs * 0.73); R1 = Math.round(Hs * 0.86);
      PPK = Math.max(420, Math.min(620, W * 1.25));
      HX = Math.round(W * 0.3);
      heroSize = Math.round(Math.min(140, H * 0.16));
      const footY = R0 + (R1 - R0) * 0.62;

      R.grass.style.cssText = `top:${G0}px;height:${R0 - G0}px`;
      R.roadBg.style.cssText = `top:${R0}px;height:${R1 - R0}px`;
      R.walk.style.cssText = `top:${R1}px;bottom:0`;
      Object.assign(R.hero.style, { left: HX + "px", top: (footY - heroSize * 0.96) + "px", width: heroSize + "px", height: heroSize + "px" });
      const cardTop = R.hud.offsetTop + R.hud.offsetHeight + 8;
      R.card.style.top = cardTop + "px";

      let st = "";
      for (let i = 0; i < 60; i++) st += `<i style="left:${rnd() * 100}%;top:${rnd() * 100}%;opacity:${0.3 + rnd() * 0.7}"></i>`;
      R.stars.innerHTML = st;
      let cl = "";
      for (let x = 0; x < span(F.cloud); x += 160 + rnd() * 260) cl += `<div class="jr-cloud" style="left:${x}px;top:${H * (0.14 + rnd() * 0.2)}px;width:${60 + rnd() * 70}px;opacity:${0.4 + rnd() * 0.5}"></div>`;
      R.cloud.innerHTML = cl;
      R.far2.innerHTML = skyline(F.far2, H * 0.08, H * 0.22, "var(--jr-far2)", false);
      R.far.innerHTML = skyline(F.far, H * 0.04, H * 0.15, "var(--jr-far)", true);

      // 中景：地标 + 树；大事记路牌单独一层，压在地标前面
      const midBase = G0 + (R0 - G0) * 0.55;
      const busy = P.filter((z) => z.img).map((z) => z.km);
      let mid = "", bb = "";
      for (let km = -1; km < TOTAL + 2; km += 0.18 + rnd() * 0.25) {
        if (busy.some((b) => Math.abs(b - km) < 0.75)) continue;
        mid += tree(zoneX(km, F.mid), 0.8 + rnd() * 0.7, midBase + 6, Math.floor(rnd() * 4));
      }
      // 路牌一排三块，停站时排在画面中间、地标上方
      const bbW = Math.min(150, (W - 36) / 3), bbGap = bbW + 8, bbTop = cardTop + 150;
      P.forEach((z, i) => {
        const x = zoneX(z.km, F.mid);
        if (z.img) {
          const bh = H * z.h;
          mid += `<div class="jr-burst" data-burst="${i}" style="left:${x}px;top:${midBase - bh * 0.55}px"></div>`;
          mid += `<div class="jr-bld" data-bld="${i}" style="left:${x}px;top:${midBase - bh}px;height:${bh}px"><img src="assets/journey/${z.img}.png" alt=""></div>`;
          mid += `<div class="jr-tag" data-tag="${i}" style="left:${x}px;top:${midBase - bh - 34}px">${esc(z.tag)}</div>`;
        }
        const ms = TL ? z.milestones || [] : [];
        const cx = x + (W * 0.5 - HX);
        ms.forEach((m, k) => {
          const bx = cx + (k - (ms.length - 1) / 2) * bbGap;
          const poleH = Math.max(16, midBase - bbTop - 78);
          bb += `<div class="jr-bb" data-bb="${i}" style="left:${bx}px;top:${bbTop}px;width:${bbW}px;--d:${0.45 + k * 0.45}s">` +
            `<div class="jr-bb-box"><b>${esc(m.y)}</b><span>${esc(m.t)}</span></div><div class="jr-bb-pole" style="height:${poleH}px"></div></div>`;
        });
      });
      R.mid.innerHTML = mid;
      R.bb.innerHTML = bb;

      // 赛道层：里程牌、路灯、光点、拱门
      let road = "";
      sparks = [];
      for (let k = 1; k < TOTAL; k++) road += `<div class="jr-post${k % 5 === 0 ? " big" : ""}" style="left:${zoneX(k, 1)}px;top:${R0 - 30}px">${k}K</div>`;
      const lampH = H * 0.16;
      for (let km = 0.25; km < TOTAL; km += 0.5) {
        road += `<div style="left:${zoneX(km, 1)}px;top:${R0 - lampH}px">${svg(26, lampH,
          `<rect x="11" y="6" width="3" height="${lampH - 6}" fill="#8a96b0"/><rect x="4" y="2" width="18" height="6" rx="3" fill="#8a96b0"/><circle cx="13" cy="9" r="3" fill="#fff3c9"/>`)}</div>`;
      }
      const sy = footY - heroSize * 0.55;
      let si = 0;
      for (let km = 0.3; km < TOTAL - 0.1; km += 0.32) {
        road += `<div class="jr-spark" data-s="${si++}" style="left:${zoneX(km, 1)}px;top:${sy - Math.abs(Math.sin(km * 2.1)) * heroSize * 0.35}px"></div>`;
        sparks.push({ km, got: false });
      }
      P.forEach((z) => { if (z.arch) road += arch(zoneX(z.km, 1), z.arch, R0 - H * 0.2, R0 + (R1 - R0) * 0.25); });
      const ymPole = Math.round(H * 0.1);
      YM.forEach((m, i) => { road += `<div class="jr-ym" data-ym="${i}" style="left:${zoneX(m.km, 1)}px;top:${R0 - ymPole - 22}px"><b>${m.y}</b><i style="height:${ymPole}px"></i></div>`; });
      R.road.innerHTML = road;
      sparks.forEach((s, i) => (s.el = R.road.querySelector(`[data-s="${i}"]`)));
      YM.forEach((m, i) => (m.el = R.road.querySelector(`[data-ym="${i}"]`)));
      // 路标卡片浮在追光仔右上方
      const ymLeft = Math.round(HX + heroSize * 0.32);
      Object.assign(R.ym.style, { left: ymLeft + "px", bottom: Math.round(H - (footY - heroSize * 0.75)) + "px", maxWidth: Math.max(160, Math.min(260, W - ymLeft - 12)) + "px" });

      // 前景：观众和灌木，站点附近更多
      let fore = "", fi = 0;
      for (let km = -0.5; km < TOTAL + 1; km += 0.1 + rnd() * 0.22) {
        const near = P.some((z) => Math.abs(z.km - km) < 0.8);
        const x = HX + km * PPK * F.fore;
        if (near || rnd() < 0.45) fore += fan(x, Hs - 6 - (Hs - R1) * 0.18, 1.2 + rnd() * 0.5, fi++);
        else fore += `<div style="left:${x}px;top:${Hs - 36}px">${svg(70, 40, `<ellipse cx="22" cy="28" rx="22" ry="14" fill="#3f9b6a"/><ellipse cx="46" cy="26" rx="22" ry="16" fill="#52b07a"/>`)}</div>`;
      }
      R.fore.innerHTML = fore;
      for (const k of ["cloud", "far2", "far", "mid", "bb", "road", "fore"]) R[k].style.width = span(F[k === "bb" ? "mid" : k]) + "px";

      buildMinimap();
      restoreSparks();
      restoreYM();
      revealed.forEach((i) => reveal(i, true));
      refresh();
      zoneIdx = -2;
      render();
      return true;
    }

    // ---------- 小地图 ----------
    let mmLens = [], mmLen = 0;
    function buildMinimap() {
      const xs = COURSE.map((p) => p[0]), ys = COURSE.map((p) => p[1]);
      const minX = Math.min(...xs) - 14, maxX = Math.max(...xs) + 14, minY = Math.min(...ys) - 14, maxY = Math.max(...ys) + 14;
      R.minimap.setAttribute("viewBox", `${minX} ${minY} ${maxX - minX} ${maxY - minY}`);
      const d = "M" + COURSE.map((p) => p[0] + " " + p[1]).join(" L");
      R.minimap.innerHTML =
        `<path d="${d}" fill="none" stroke="rgba(255,255,255,0.25)" stroke-width="11" stroke-linejoin="round" stroke-linecap="round"/>` +
        `<path data-mm="lit" d="${d}" fill="none" stroke="#33dcbc" stroke-width="11" stroke-linejoin="round" stroke-linecap="round"/>` +
        P.map((z, i) => { const [x, y] = courseAt(z.km); return `<circle data-mm-pt="${i}" cx="${x}" cy="${y}" r="9" fill="#9fb0d6"/>`; }).join("") +
        `<g data-mm="dot"><circle r="20" fill="#3f86f5" opacity="0.3"/><circle r="11" fill="#3f86f5" stroke="#fff" stroke-width="4"/></g>`;
      mmLens = [0];
      for (let i = 1; i < COURSE.length; i++) mmLens.push(mmLens[i - 1] + Math.hypot(COURSE[i][0] - COURSE[i - 1][0], COURSE[i][1] - COURSE[i - 1][1]));
      mmLen = mmLens[mmLens.length - 1];
      R.minimap.querySelector('[data-mm="lit"]').style.strokeDasharray = mmLen + " " + mmLen;
    }
    function lenAt(km) {
      for (let i = 1; i < COURSE.length; i++) if (km <= COURSE[i][2]) {
        const a = COURSE[i - 1], b = COURSE[i], t = (km - a[2]) / ((b[2] - a[2]) || 1);
        return mmLens[i - 1] + (mmLens[i] - mmLens[i - 1]) * t;
      }
      return mmLen;
    }

    // ---------- 运动状态 ----------
    let km = 0, v = 0, auto = false, dragging = false, lastX = 0, lastT = 0, dragV = 0, wheelUntil = 0, still = 0, finished = false, lastDust = 0;
    let stopIdx = 0, pauseUntil = 0, travel = null, zoneIdx = -2, countId = 0;
    const nextStop = () => { stopIdx = P.findIndex((z) => z.km > km + 0.01); if (stopIdx < 0) stopIdx = P.length; };
    const restoreSparks = () => sparks.forEach((s) => { s.got = s.km <= km; s.el.classList.toggle("got", s.got); });
    const restoreYM = () => YM.forEach((m) => { m.lit = m.km <= km; if (m.el) m.el.classList.toggle("lit", m.lit); });

    // ---------- 年份小路标：跑过时卡片一闪而过，点路标卡片停住 ----------
    let ymIdx = -1, ymUntil = 0, ymPending = null;
    function showYearCard(i, pinned) {
      const m = YM[i];
      if (ymIdx >= 0 && YM[ymIdx].el) YM[ymIdx].el.classList.remove("on");
      ymIdx = i;
      ymUntil = pinned ? Infinity : performance.now() + 2600;
      R.ymY.textContent = m.y;
      R.ymT.textContent = m.t;
      R.ymGo.hidden = !opt.onYear;
      R.ym.classList.toggle("is-pinned", pinned);
      R.ym.hidden = false;
      R.ym.style.animation = "none"; void R.ym.offsetWidth; R.ym.style.animation = "";
      if (m.el) m.el.classList.add("on");
    }
    function hideYearCard() {
      if (ymIdx >= 0 && YM[ymIdx].el) YM[ymIdx].el.classList.remove("on");
      ymIdx = -1;
      R.ym.hidden = true;
    }
    R.ymX.addEventListener("click", hideYearCard);
    R.ymGo.addEventListener("click", () => { if (ymIdx >= 0 && opt.onYear) opt.onYear(YM[ymIdx].y); });
    function showYear(y) {
      const i = YM.findIndex((m) => m.y === +y);
      if (i < 0) return false;
      goTo(YM[i].km);
      ymPending = i;
      return true;
    }

    function paintSky(p) {
      let i = 1;
      while (i < SKY.length - 1 && p > SKY[i][0]) i++;
      const a = SKY[i - 1], b = SKY[i], t = Math.min(1, Math.max(0, (p - a[0]) / (b[0] - a[0])));
      SKY_VARS.forEach((v, k) => root.style.setProperty(v, mix(a[k + 1], b[k + 1], t)));
      R.stars.style.opacity = Math.max(0, 0.35 - p / 0.16);
      const rise = Math.min(1, p / 0.4);
      R.sun.style.left = W * 0.8 + "px";
      R.sun.style.top = (G0 - rise * (G0 - H * 0.4) + 30 * (1 - rise)) + "px";
    }

    function render() {
      const cam = km * PPK;
      R.cloud.style.transform = `translate3d(${-cam * F.cloud - performance.now() * 0.004}px,0,0)`;
      for (const k of ["far2", "far", "mid", "road", "fore"]) R[k].style.transform = `translate3d(${-cam * F[k]}px,0,0)`;
      R.bb.style.transform = R.mid.style.transform;
      R.roadBg.style.backgroundPosition = `${-cam}px 50%, 0 0, 0 0`;
      paintSky(km / TOTAL);
      R.km.textContent = km.toFixed(1);
      const [mx, my] = courseAt(km);
      R.minimap.querySelector('[data-mm="dot"]').setAttribute("transform", `translate(${mx} ${my})`);
      R.minimap.querySelector('[data-mm="lit"]').style.strokeDashoffset = mmLen - lenAt(km);
      R.mid.querySelectorAll(".jr-tag").forEach((t) => { t.style.opacity = Math.abs(P[+t.dataset.tag].km - km) < 2.2 || t.classList.contains("is-done") ? 1 : 0.4; });
      updateZone();
    }

    // ---------- 区域：卡片、数字滚动、地标长出来、路牌逐块立起 ----------
    function currentZone() {
      let best = -1, bd = 1e9;
      P.forEach((z, i) => { const d = km - z.km; if (d > -ZONE_IN && d < ZONE_OUT && Math.abs(d) < bd) { bd = Math.abs(d); best = i; } });
      return best;
    }
    function reveal(i, instant) {
      revealed.add(i);
      const bld = R.mid.querySelector(`[data-bld="${i}"]`);
      if (bld) bld.classList.add("is-alive");
      if (!instant) {
        const burst = R.mid.querySelector(`[data-burst="${i}"]`);
        if (burst) { burst.classList.remove("is-on"); void burst.offsetWidth; burst.classList.add("is-on"); }
      }
      R.bb.querySelectorAll(`[data-bb="${i}"]`).forEach((b) => {
        if (instant) b.style.setProperty("--d", "0s");
        b.classList.add("show");
      });
    }
    function updateZone() {
      const zi = currentZone();
      if (zi === zoneIdx) return;
      zoneIdx = zi;
      R.card.classList.remove("show");
      if (zi < 0) { R.zoneName.textContent = "向东奔跑中"; return; }
      const z = P[zi];
      R.zoneName.textContent = z.name;
      if (!revealed.has(zi)) reveal(zi, false);
      setTimeout(() => { if (zoneIdx === zi) fillCard(z); }, 160);
    }
    function fillCard(z) {
      R.cChapter.textContent = `第 ${P.indexOf(z) + 1} 站 · ${z.chapter}`;
      R.cChip.textContent = z.confirmed ? "官方赛道位置" : "示意位置";
      R.cChip.className = "jr-chip" + (z.confirmed ? " ok" : "");
      R.cTitle.textContent = z.name;
      const stats = (z.stats || []).slice(0, W < 440 ? 1 : 2); // 手机宽度只放一个数字，免得挤掉标题
      R.cStats.innerHTML = stats.map((s) => `<div class="jr-stat"><b>0</b>${s.unit ? `<i>${esc(s.unit)}</i>` : ""}<span>${esc(s.label)}</span></div>`).join("");
      countUp(stats);
      // 这个点位的地标就是某家企业（data.js 的 co）时只介绍这家企业，否则用点位自己的一句话
      const co = z.co && D.industry && D.industry.companies.find((c) => c.id === z.co);
      R.cText.hidden = !co && !!stats.length && app;
      R.cText.textContent = co ? `${co.name}：${co.intro}` : z.story.split("。")[0] + "。";
      fillActions(z);
      R.card.classList.add("show");
    }
    function fillActions(z) {
      const done = app && opt.isChecked(z.id);
      R.cDone.hidden = !done;
      const btns = [];
      if (app) btns.push(`<button type="button" data-act="check" class="${done ? "is-done" : "is-primary"}">${done ? "已点亮 ✓" : "打卡点亮"}</button>`);
      if (opt.onDetail) btns.push(`<button type="button" data-act="detail">${done ? "看详情" : "解锁内容"}</button>`);
      if (opt.onAsk) btns.push(`<button type="button" data-act="ask">问追光仔</button>`);
      R.cActions.innerHTML = btns.join("");
      R.cActions.hidden = !btns.length;
    }
    // 数字从 0（年份从前 40 年）滚到目标值
    function countUp(stats) {
      const id = ++countId, t0 = performance.now(), els = R.cStats.querySelectorAll("b");
      const step = (t) => {
        if (id !== countId) return;
        const p = Math.min(1, (t - t0) / 1200), e = 1 - Math.pow(1 - p, 3);
        stats.forEach((s, k) => {
          const dec = (String(s.n).split(".")[1] || "").length, year = !dec && s.n > 1900 && s.n < 2100;
          const from = year ? s.n - 40 : 0;
          els[k].textContent = (from + (s.n - from) * e).toFixed(dec);
        });
        if (p < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    }
    R.cActions.addEventListener("click", (e) => {
      const b = e.target.closest("button");
      if (!b || zoneIdx < 0) return;
      const z = P[zoneIdx];
      if (b.dataset.act === "check" && !opt.isChecked(z.id)) opt.onCheckIn(z.id);
      else if (b.dataset.act === "detail") opt.onDetail(z.id);
      else if (b.dataset.act === "ask") opt.onAsk(`给我讲讲「${z.name}」`);
    });

    // 谁在跑：追光仔，或用户自己的形象
    let runnerHTML = null;
    const MASCOT_ICON = '<svg viewBox="0 0 200 200" aria-hidden="true"><defs><radialGradient id="jrIcon" cx="0.4" cy="0.38" r="0.66"><stop offset="0" stop-color="#fff"/><stop offset="0.6" stop-color="#e3fbf4"/><stop offset="1" stop-color="#8fe9d0"/></radialGradient></defs><circle cx="100" cy="112" r="64" fill="url(#jrIcon)" stroke="#2fd9b4" stroke-width="6"/><path d="M34 108 A68 70 0 0 1 166 108" fill="none" stroke="#4f8ff7" stroke-width="14" stroke-linecap="round"/><rect x="20" y="92" width="26" height="44" rx="13" fill="#4f8ff7"/><rect x="154" y="92" width="26" height="44" rx="13" fill="#4f8ff7"/><ellipse cx="86" cy="104" rx="7" ry="9" fill="#13262b"/><ellipse cx="114" cy="104" rx="7" ry="9" fill="#13262b"/><path d="M78 121 Q100 140 122 121" fill="none" stroke="#13262b" stroke-width="7" stroke-linecap="round"/></svg>';
    function applyRunner() {
      const mine = opt.runner ? opt.runner() : null;
      const me = !!mine && (!opt.runAsMe || opt.runAsMe());
      const html = me ? mine : RUNNER;
      if (html !== runnerHTML) { R.heroFlip.innerHTML = html; runnerHTML = html; }
      R.meBtn.hidden = !mine;
      if (!mine) return;
      // 按钮显示「换成谁」
      const pic = opt.avatarURL && opt.avatarURL();
      R.meBtn.innerHTML = me ? MASCOT_ICON + "追光仔" : (pic ? `<img src="${esc(pic)}" alt="">` : "") + "我来跑";
      R.meBtn.setAttribute("aria-label", me ? "换追光仔来跑" : "换成我的形象来跑");
    }
    R.meBtn.addEventListener("click", () => {
      if (opt.setRunAsMe) opt.setRunAsMe(!(opt.runAsMe ? opt.runAsMe() : true));
      applyRunner();
    });

    // 打卡状态、形象变了：地标标签、小地图、卡片按钮、跑步形象
    function refresh() {
      applyRunner();
      if (app) {
        P.forEach((z, i) => {
          const done = opt.isChecked(z.id);
          const tag = R.mid.querySelector(`[data-tag="${i}"]`);
          if (tag) tag.classList.toggle("is-done", done);
          const pt = R.minimap.querySelector(`[data-mm-pt="${i}"]`);
          if (pt) pt.setAttribute("fill", done ? "#33dcbc" : "#9fb0d6");
        });
        if (zoneIdx >= 0) fillActions(P[zoneIdx]);
      }
      R.kmSub.innerHTML = `/ ${TOTAL} km` + (opt.progress ? ` · <b>${esc(opt.progress())}</b>` : "");
    }

    // ---------- 主循环 ----------
    function frame(t) {
      requestAnimationFrame(frame);
      const dt = Math.min(0.05, (t - (frame.t || t)) / 1000);
      frame.t = t;
      if (document.hidden || !root.offsetParent || root.classList.contains("is-back") || !W) return;

      if (travel) {
        const p = Math.min(1, (t - travel.t0) / travel.dur), e = p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
        km = travel.from + (travel.to - travel.from) * e;
        v = p < 1 ? Math.sign(travel.to - travel.from) * 0.5 : 0;
        if (p >= 1) travel = null;
      } else if (dragging) v = dragV;
      else if (auto) {
        const z = P[stopIdx];
        if (t < pauseUntil) v = 0;
        else if (z && km >= z.km) { pauseUntil = t + STOP_MS + STOP_PER * (TL ? (z.milestones || []).length : 0); v = 0; km = z.km; stopIdx++; }
        else {
          const target = AUTO_V * (z ? Math.max(0.3, Math.min(1, (z.km - km) / 0.4)) : 1); // 快到站时减速
          v += (target - v) * Math.min(1, dt * 2.5);
        }
      } else v *= Math.pow(0.12, dt); // 松手后惯性滑行
      if (!dragging && !travel) km += v * dt;
      if (km <= 0) { km = 0; if (v < 0) v = 0; }
      if (km >= TOTAL) { km = TOTAL; if (v > 0) v = 0; if (!finished) finish(); }
      if (km < TOTAL - 0.3 && finished) finished = false;

      const moving = Math.abs(v) > 0.04 || t < wheelUntil;
      R.hero.classList.toggle("is-running", moving);
      if (Math.abs(v) > 0.04) R.hero.classList.toggle("is-back", v < 0);
      still = moving ? 0 : still + dt;

      sparks.forEach((s) => { if (!s.got && s.km <= km) { s.got = true; s.el.classList.add("got"); } });
      YM.forEach((m, i) => {
        if (m.lit || m.km > km) return;
        m.lit = true;
        m.el.classList.add("lit");
        if (!travel && v > 0 && ymUntil !== Infinity) showYearCard(i, false); // 往前跑过时一闪而过；跳转途中不弹
      });
      if (ymPending != null && !travel) { showYearCard(ymPending, true); ymPending = null; }
      if (ymIdx >= 0 && (t > ymUntil || Math.abs(YM[ymIdx].km - km) * PPK > W * 0.75)) hideYearCard();
      if (moving && v > 0.3 && t - lastDust > 140) { lastDust = t; dust(); }

      if (still > 0.5 && zoneIdx >= 0 && R.ym.hidden) {
        R.bubble.textContent = P[zoneIdx].say;
        R.bubble.style.left = HX + "px";
        R.bubble.style.top = (parseFloat(R.hero.style.top) + heroSize * 0.08) + "px";
        R.bubble.classList.add("show");
      } else R.bubble.classList.remove("show");

      render();
    }

    function dust() {
      const d = document.createElement("i");
      d.className = "jr-dust";
      d.style.left = (HX - heroSize * 0.12) + "px";
      d.style.top = (R0 + (R1 - R0) * 0.62 - 10) + "px";
      R.scene.append(d);
      setTimeout(() => d.remove(), 650);
    }

    function finish() {
      finished = true;
      setAuto(false);
      const colors = ["#ff7a3d", "#ffc65a", "#2f5bff", "#10b47f", "#ffffff", "#e84a8a"];
      for (let i = 0; i < 90; i++) {
        const c = document.createElement("i");
        c.className = "jr-confetti";
        c.style.left = Math.random() * 100 + "%";
        c.style.background = colors[i % colors.length];
        c.style.setProperty("--dx", (Math.random() * 120 - 60) + "px");
        c.style.animationDuration = (2.2 + Math.random() * 2) + "s";
        c.style.animationDelay = Math.random() * 0.8 + "s";
        R.scene.append(c);
        setTimeout(() => c.remove(), 5200);
      }
    }

    // ---------- 输入 ----------
    let downX = 0, downT = 0;
    R.scene.addEventListener("pointerdown", (e) => {
      dragging = true; travel = null; dragV = 0; lastX = e.clientX; lastT = performance.now();
      downX = e.clientX; downT = lastT;
      R.scene.classList.add("is-dragging");
      R.scene.setPointerCapture(e.pointerId);
      setAuto(false);
    });
    R.scene.addEventListener("pointermove", (e) => {
      if (!dragging) return;
      const now = performance.now(), dx = e.clientX - lastX, dts = Math.max(0.008, (now - lastT) / 1000);
      const dk = -dx / PPK; // 向左拖 = 向前跑，手指移动多少画面就走多少
      km = Math.max(0, Math.min(TOTAL, km + dk));
      dragV = dragV * 0.6 + (dk / dts) * 0.4;
      lastX = e.clientX; lastT = now;
    });
    const endDrag = (e) => {
      if (!dragging) return;
      dragging = false;
      // 轻点（没怎么拖）：点中年份小路标就打开它的卡片
      if (e && e.type === "pointerup" && Math.abs(e.clientX - downX) < 6 && performance.now() - downT < 400) {
        const hit = document.elementFromPoint(e.clientX, e.clientY), f = hit && hit.closest(".jr-ym");
        if (f) showYearCard(+f.dataset.ym, true);
      }
      R.scene.classList.remove("is-dragging");
      if (performance.now() - lastT > 80) dragV = 0; // 停住再松手就不滑
      v = Math.max(-1.2, Math.min(1.2, dragV));
    };
    R.scene.addEventListener("pointerup", endDrag);
    R.scene.addEventListener("pointercancel", endDrag);
    R.scene.addEventListener("wheel", (e) => {
      e.preventDefault();
      const d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
      km = Math.max(0, Math.min(TOTAL, km + d / PPK * 0.9));
      v = d > 0 ? 0.05 : -0.05;
      wheelUntil = performance.now() + 180;
      travel = null;
      setAuto(false);
    }, { passive: false });
    addEventListener("keydown", (e) => {
      if (!root.offsetParent || root.classList.contains("is-back") || /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
      if (e.key === "ArrowRight") { v = 1.2; setAuto(false); }
      else if (e.key === "ArrowLeft") { v = -1.2; setAuto(false); }
      else if (e.key === " " && opt.standalone && R.intro.classList.contains("hide")) { e.preventDefault(); setAuto(!auto); }
    });

    function setAuto(on) {
      if (on && !auto) { nextStop(); pauseUntil = 0; travel = null; }
      auto = on;
      R.autoBtn.setAttribute("aria-pressed", String(on));
      R.autoBtn.innerHTML = on ? ICON.pause + "暂停" : ICON.play + (km >= TOTAL ? "再跑一次" : "自动跑");
    }
    function resetRun() {
      km = 0; v = 0; travel = null; setAuto(false);
      revealed.clear();
      root.querySelectorAll(".jr-bld.is-alive").forEach((b) => b.classList.remove("is-alive"));
      root.querySelectorAll(".jr-bb.show").forEach((b) => b.classList.remove("show"));
      restoreSparks();
      restoreYM();
      hideYearCard();
      zoneIdx = -2;
      render();
    }
    R.autoBtn.addEventListener("click", () => {
      if (km >= TOTAL) resetRun();
      setAuto(!auto);
    });
    R.resetBtn.addEventListener("click", resetRun);
    if (R.startBtn) R.startBtn.addEventListener("click", () => { R.intro.classList.add("hide"); setAuto(true); });

    // 跑到某个里程（或站点 id）：快速跑过去
    function goTo(target) {
      showScroll();
      const z = typeof target === "string" ? P.find((p) => p.id === target) : null;
      const to = Math.max(0, Math.min(TOTAL, z ? z.km : +target));
      if (R.intro) R.intro.classList.add("hide");
      setAuto(false);
      travel = { from: km, to, t0: performance.now(), dur: Math.max(700, Math.min(2600, Math.abs(to - km) * 110)) };
    }

    // ---------- 背面：光谷休闲指南 ----------
    const lz = opt.leisure === false ? null : leisureUI(root.querySelector(".jr-back"), D.leisure, opt);
    if (!lz) R.flipBtn.hidden = true;
    function showLeisure(o) {
      if (!lz) return;
      setAuto(false);
      if (R.intro) R.intro.classList.add("hide");
      root.classList.add("is-back");
      lz.show(o, 450); // 等翻面动画过半再选中
    }
    function showScroll() { root.classList.remove("is-back"); }
    R.flipBtn.addEventListener("click", () => showLeisure());
    R.backBtn.addEventListener("click", showScroll);

    // ---------- 启动 ----------
    const jump = /km=([\d.]+)/.exec(location.hash);
    if (jump && opt.standalone) { km = Math.min(TOTAL, +jump[1]); R.intro.classList.add("hide"); }
    setAuto(false);
    let lastSize = "";
    const onResize = () => {
      const s = root.clientWidth + "x" + root.clientHeight;
      if (s === lastSize || !root.clientWidth || !root.clientHeight) return;
      lastSize = s;
      build();
    };
    if (window.ResizeObserver) new ResizeObserver(onResize).observe(root);
    else addEventListener("resize", onResize);
    onResize();
    requestAnimationFrame(frame);

    return { goTo, showYear, showLeisure, showScroll, refresh };
  }

  // 光谷休闲指南：在 box 里画类别筛选、可横向滑动的底图和标记、地点卡片。返回 show({cat, code}, delay)
  function leisureUI(box, L, opt) {
    box.insertAdjacentHTML("beforeend", LEISURE);
    const Z = {};
    box.querySelectorAll("[data-z]").forEach((n) => (Z[n.dataset.z] = n));
    if (!opt.onAsk) Z.sAsk.hidden = true;
    let cat = null, sel = null;
    const catOf = (id) => L.cats.find((c) => c.id === id);
    Z.cats.innerHTML = [{ id: "", name: "全部", color: "#0e1a33" }, ...L.cats]
      .map((c) => `<button type="button" data-cat="${c.id}" style="--c:${c.color}"><i></i>${esc(c.name)}</button>`).join("");
    Z.lmapIn.innerHTML = `<img src="${L.image}" alt="2026 光谷马拉松城市休闲指南图">` +
      L.spots.map((s, i) => `<button type="button" class="jr-pin" data-pin="${i}" aria-label="${esc(s.code + " " + s.name)}" style="left:${s.xy[0] / L.w * 100}%;top:${s.xy[1] / L.h * 100}%;--c:${catOf(s.cat).color}"></button>`).join("");
    function setCat(c) {
      cat = c || null;
      Z.cats.querySelectorAll("button").forEach((b) => b.classList.toggle("is-on", (b.dataset.cat || null) === cat));
      Z.lmap.classList.toggle("has-filter", !!cat);
      Z.lmapIn.querySelectorAll(".jr-pin").forEach((p) => p.classList.toggle("is-on", !cat || L.spots[+p.dataset.pin].cat === cat));
      if (sel != null && cat && L.spots[sel].cat !== cat) selectSpot(null);
    }
    function selectSpot(i) {
      sel = i;
      Z.lmapIn.querySelectorAll(".jr-pin").forEach((p) => p.classList.toggle("is-sel", +p.dataset.pin === i));
      if (i == null) { Z.spot.hidden = true; return; }
      const s = L.spots[i], c = catOf(s.cat);
      Z.sCode.textContent = s.code;
      Z.spot.style.setProperty("--c", c.color);
      Z.sName.textContent = s.name;
      Z.sCat.textContent = c.name + " · 休闲指南";
      Z.spot.hidden = false;
      const pin = Z.lmapIn.querySelector(`[data-pin="${i}"]`);
      Z.lmap.scrollTo({ left: pin.offsetLeft - Z.lmap.clientWidth / 2, behavior: "smooth" });
    }
    Z.cats.addEventListener("click", (e) => { const b = e.target.closest("button"); if (b) setCat(b.dataset.cat); });
    Z.lmapIn.addEventListener("click", (e) => { const b = e.target.closest(".jr-pin"); if (b) selectSpot(+b.dataset.pin); });
    Z.sClose.addEventListener("click", () => selectSpot(null));
    Z.sAsk.addEventListener("click", () => { if (sel != null) opt.onAsk(`「${L.spots[sel].name}」适合做什么？从赛道过去方便吗？`); });
    setCat(null);
    return {
      show(o, delay) {
        o = o || {};
        setCat(o.cat || null);
        const i = o.code ? L.spots.findIndex((s) => s.code === o.code) : -1;
        if (i < 0) selectSpot(null);
        setTimeout(() => {
          if (i >= 0) selectSpot(i);
          else if (o.cat) {
            // 滚到该类第一个点附近
            const first = Z.lmapIn.querySelector(".jr-pin.is-on");
            if (first) Z.lmap.scrollTo({ left: first.offsetLeft - 40, behavior: "smooth" });
          }
        }, delay || 0);
      },
    };
  }

  // 单独挂载光谷休闲指南（原型「我的 · 生活」里的吃喝玩乐）。opt：data、onAsk、bottomInset。返回 { show({cat, code}) }
  function leisure(root, opt) {
    root.innerHTML = '<div class="jr jr-solo"><div class="jr-face jr-back"></div></div>'; // 铺满 root（root 要有定位和高度）
    root.firstChild.style.setProperty("--jr-inset", (opt.bottomInset || 0) + "px");
    const ui = leisureUI(root.firstChild.firstChild, opt.data.leisure, opt);
    return { show: (o) => ui.show(o, 60) };
  }

  window.GGM_JOURNEY = { mount, leisure };
})();
