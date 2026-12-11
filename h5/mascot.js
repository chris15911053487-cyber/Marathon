// 吉祥物「追光仔」：薄荷色半透明圆球、戴蓝色头戴耳机（形象由项目方提供，已获授权；2026-12-11 替换原「光滴」A 方向）。用 SVG 立体画法直接绘制。
// 如果以后有设计师精修的图片，放进 h5/assets/ 并在 data.js 的 mascot.images 里填路径，会优先使用图片。
(function () {
  const M = (window.GGM_DATA && window.GGM_DATA.mascot) || { name: "追光仔", images: {} };
  let uid = 0;

  // 画布 viewBox 0 0 200 200，脚底约在 y=190。pose: idle 站立 / wave 挥手 / cheer 欢呼 / point 指路
  // 形象：薄荷色半透明圆球 + 蓝色头戴耳机、点眼弯笑、右侧一个小圆手、两只扁扁的薄荷小脚（形象已获授权）
  // 比例按项目方给的原图量：圆心 (100,115) 半径 66；五官在上半部；耳罩斜贴在圆边 10 点和 2 点方向
  const C = { x: 100, y: 115, r: 66 };
  function drawSVG(pose) {
    const id = "zgz" + (++uid);
    const INK = "#1b2229", BLUE = "#4f8ff7";
    const star = (x, y, s) => `<path d="M${x} ${y - 10 * s} l${3 * s} ${7 * s} ${7 * s} ${3 * s} ${-7 * s} ${3 * s} ${-3 * s} ${7 * s} ${-3 * s} ${-7 * s} ${-7 * s} ${-3 * s} ${7 * s} ${-3 * s}z" fill="url(#${id}st)"/>`;
    // 手的位置：原图只有右边一个，从身体轮廓上鼓出来
    const hands = { idle: [[168, 109]], wave: [[166, 84]], cheer: [[32, 96], [168, 96]], point: [[170, 112]] }[pose] || [];
    const extras = {
      wave: `<path d="M182 70 q6 8 2 18 M190 64 q9 12 3 27" fill="none" stroke="${BLUE}" stroke-width="3" stroke-linecap="round" opacity="0.7"/>`,
      cheer: star(18, 52, 0.9) + star(184, 50, 1.1) + star(100, 10, 0.6),
      point: `<path d="M188 104 l7 8 -7 8" fill="none" stroke="${BLUE}" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/>`,
    }[pose] || "";
    const face = pose === "cheer"
      ? `<path d="M84 90 q5 -6 10 0 M106 90 q5 -6 10 0" fill="none" stroke="${INK}" stroke-width="3.6" stroke-linecap="round"/>` +
        `<path d="M84 100 Q100 120 116 100 Z" fill="${INK}"/><path d="M93 109 Q100 114 107 109 Z" fill="#ff7a96"/>`
      : `<ellipse cx="89" cy="90" rx="3.4" ry="4.4" fill="${INK}"/><ellipse cx="111" cy="90" rx="3.4" ry="4.4" fill="${INK}"/>` +
        `<path d="M81 101 Q100 117 119 101" fill="none" stroke="${INK}" stroke-width="3.6" stroke-linecap="round"/>`;
    return defs(id) +
      `<ellipse cx="100" cy="188" rx="58" ry="9" fill="#2fe3bf" opacity="0.35" filter="url(#${id}s)"/>` +
      extras + feet(id) +
      hands.map(([x, y]) => handOut(id, x, y)).join("") +
      ball(id) +
      hands.map(([x, y]) => handIn(id, x, y)).join("") +
      face + phones(id);
  }

  function defs(id) {
    return "<defs>" +
      // 身体：通透的白里透薄荷
      `<radialGradient id="${id}" cx="0.45" cy="0.42" r="0.62" fx="0.4" fy="0.34"><stop offset="0" stop-color="#fbfffe"/><stop offset="0.6" stop-color="#ecfcf8"/><stop offset="1" stop-color="#cdf6ec"/></radialGradient>` +
      // 耳机下面透出的一抹蓝
      `<radialGradient id="${id}b" cx="0.7" cy="0.22" r="0.4"><stop offset="0" stop-color="#5b9cf8" stop-opacity="0.26"/><stop offset="1" stop-color="#5b9cf8" stop-opacity="0"/></radialGradient>` +
      // 底部一圈薄荷光
      `<linearGradient id="${id}g" x1="0" y1="0" x2="0" y2="1"><stop offset="0.62" stop-color="#7ff3dc" stop-opacity="0"/><stop offset="1" stop-color="#7ff3dc" stop-opacity="0.6"/></linearGradient>` +
      // 描边：上面偏青、下面发亮
      `<linearGradient id="${id}o" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#25d2b0"/><stop offset="0.6" stop-color="#3fe6c4"/><stop offset="1" stop-color="#9af8e6"/></linearGradient>` +
      `<linearGradient id="${id}f" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4ff0cf"/><stop offset="1" stop-color="#19d3ab"/></linearGradient>` +
      `<linearGradient id="${id}k" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7fb3ff"/><stop offset="1" stop-color="#3f7fef"/></linearGradient>` +
      `<linearGradient id="${id}st" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#7fd7ff"/><stop offset="1" stop-color="#33dcbc"/></linearGradient>` +
      `<filter id="${id}s" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="5"/></filter>` +
      "</defs>";
  }
  function ball(id) {
    const c = `cx="${C.x}" cy="${C.y}" r="${C.r}"`;
    return `<circle ${c} fill="url(#${id})"/><circle ${c} fill="url(#${id}b)"/><circle ${c} fill="url(#${id}g)"/>` +
      `<circle ${c} fill="none" stroke="url(#${id}o)" stroke-width="5"/>` +
      // 一道柔和的高光，立体感
      '<path d="M58 100 Q60 78 76 64" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" opacity="0.85"/>';
  }
  // 小圆手：先画描边的圆（在身体下面），再用身体色盖住和身体相接的那段描边，看起来是轮廓鼓出来一块
  function handOut(id, x, y) {
    return `<circle cx="${x}" cy="${y}" r="11" fill="#e3faf4" stroke="url(#${id}o)" stroke-width="5"/>`;
  }
  function handIn(id, x, y) {
    const dx = C.x - x, dy = C.y - y, d = Math.hypot(dx, dy);
    return `<circle cx="${(x + dx / d * 5).toFixed(1)}" cy="${(y + dy / d * 5).toFixed(1)}" r="8.6" fill="#e3faf4"/>`;
  }
  // 头戴耳机：头梁贴着圆顶，两只胶囊耳罩斜贴在圆边
  function phones(id) {
    return `<path d="M38 84 A69 69 0 0 1 162 84" fill="none" stroke="url(#${id}k)" stroke-width="9" stroke-linecap="round"/>` +
      '<path d="M52 66 A64 64 0 0 1 96 46" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" opacity="0.55"/>' +
      `<rect x="28" y="67" width="20" height="34" rx="10" fill="url(#${id}k)" transform="rotate(26.6 38 84)"/>` +
      `<rect x="152" y="67" width="20" height="34" rx="10" fill="url(#${id}k)" transform="rotate(-26.6 162 84)"/>` +
      '<ellipse cx="36" cy="78" rx="2.6" ry="5" fill="#fff" opacity="0.5" transform="rotate(26.6 36 78)"/>' +
      '<ellipse cx="160" cy="78" rx="2.6" ry="5" fill="#fff" opacity="0.5" transform="rotate(-26.6 160 78)"/>';
  }
  // 两只扁扁的薄荷小脚，靠得很近，上沿被身体压住一点
  function feet(id) {
    return `<path d="M72 190 Q72 177 84 177 Q96 177 96 190 Z M104 190 Q104 177 116 177 Q128 177 128 190 Z" fill="url(#${id}f)"/>`;
  }

  const imageFor = (pose) => (M.images && (M.images[pose] || M.images.idle)) || "";

  // HTML 里用：返回一个 <span class="mascot">，size 为像素
  function html(pose, size, label) {
    const box = document.createElement("span");
    box.className = "mascot mascot-" + pose;
    box.style.width = box.style.height = size + "px";
    box.setAttribute("role", "img");
    box.setAttribute("aria-label", label || M.name);
    const src = imageFor(pose);
    if (src) {
      const img = document.createElement("img");
      img.src = src;
      img.alt = "";
      box.append(img);
    } else {
      box.innerHTML = `<svg viewBox="-10 -10 220 210" width="100%" height="100%" aria-hidden="true" overflow="visible">${drawSVG(pose)}</svg>`;
    }
    return box;
  }

  // SVG 地图里用：返回 <g>，以 (0,0) 为脚底中心，高 size
  function svgGroup(pose, size) {
    const g = document.createElementNS("http://www.w3.org/2000/svg", "g");
    const s = size / 200;
    const src = imageFor(pose);
    g.innerHTML = src
      ? `<image href="${src}" x="${-size / 2}" y="${-size}" width="${size}" height="${size}"/>`
      : `<g transform="translate(${-size / 2} ${-192 * s}) scale(${s})">${drawSVG(pose)}</g>`;
    return g;
  }

  window.GGM_MASCOT = { name: M.name, html, svgGroup, parts: { defs, ball, phones, feet, handOut, handIn } };
})();
