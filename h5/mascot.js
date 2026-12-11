// 吉祥物「追光仔」：薄荷色半透明圆球、戴蓝色头戴耳机（形象由项目方提供，已获授权；2026-12-11 替换原「光滴」A 方向）。用 SVG 立体画法直接绘制。
// 如果以后有设计师精修的图片，放进 h5/assets/ 并在 data.js 的 mascot.images 里填路径，会优先使用图片。
(function () {
  const M = (window.GGM_DATA && window.GGM_DATA.mascot) || { name: "追光仔", images: {} };
  let uid = 0;

  // 画布 viewBox 0 0 200 200，脚底约在 y=192。pose: idle 站立 / wave 挥手 / cheer 欢呼 / point 指路
  // 形象：薄荷色半透明圆球 + 蓝色头戴耳机、点眼弯笑、小圆手、半圆小脚（形象已获授权，2026-12-11 起替换原「光滴」追光仔）
  function drawSVG(pose) {
    const id = "zgz" + (++uid);
    const INK = "#13262b", BLUE = "#4f8ff7";
    const star = (x, y, s) => `<path d="M${x} ${y - 10 * s} l${3 * s} ${7 * s} ${7 * s} ${3 * s} ${-7 * s} ${3 * s} ${-3 * s} ${7 * s} ${-3 * s} ${-7 * s} ${-7 * s} ${-3 * s} ${7 * s} ${-3 * s}z" fill="url(#${id}st)"/>`;

    // 小圆手：贴在身体边上的圆鼓包，薄荷描边 + 球面高光
    const hand = (x, y) => `<circle cx="${x}" cy="${y}" r="13" fill="url(#${id}h)" stroke="url(#${id}o)" stroke-width="3.5"/><ellipse cx="${x - 3}" cy="${y - 5}" rx="4.5" ry="3" fill="#fff" opacity="0.85"/>`;
    const hands = {
      idle: [[40, 146], [160, 146]], wave: [[40, 146], [170, 80]], cheer: [[30, 80], [170, 80]], point: [[40, 146], [178, 124]],
    }[pose] || [];
    const extras = {
      wave: star(184, 46, 0.9),
      cheer: star(16, 44, 0.9) + star(186, 42, 1.1) + star(100, 4, 0.6),
      point: `<path d="M196 116 l6 8 -6 8" fill="none" stroke="${BLUE}" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/>`,
    }[pose] || "";

    const face = pose === "cheer"
      ? `<path d="M78 104 q8 -9 16 0 M106 104 q8 -9 16 0" fill="none" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>` +
        `<path d="M82 118 Q100 142 118 118 Z" fill="${INK}"/><path d="M91 129 Q100 137 109 129 Z" fill="#ff7a96"/>`
      : `<ellipse cx="86" cy="103" rx="5.5" ry="7" fill="${INK}"/><ellipse cx="114" cy="103" rx="5.5" ry="7" fill="${INK}"/>` +
        '<circle cx="88" cy="100" r="1.9" fill="#fff"/><circle cx="116" cy="100" r="1.9" fill="#fff"/>' +
        `<path d="M78 119 Q100 138 122 119" fill="none" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>`;

    return defs(id) +
      `<ellipse cx="100" cy="190" rx="54" ry="8" fill="#14b98f" opacity="0.3" filter="url(#${id}s)"/>` +
      extras +
      feet(id, 100) +
      hands.map(([x, y]) => hand(x, y)).join("") +
      ball(id) + face +
      '<ellipse cx="72" cy="122" rx="8" ry="4.5" fill="#ff7a96" opacity="0.3"/><ellipse cx="128" cy="122" rx="8" ry="4.5" fill="#ff7a96" opacity="0.3"/>' +
      phones(id);
  }

  // 渐变、投影：id 前缀保证同页多个形象不串
  function defs(id) {
    return "<defs>" +
      // 身体：中间透亮、边缘转薄荷的球面
      `<radialGradient id="${id}" cx="0.42" cy="0.4" r="0.66" fx="0.36" fy="0.32"><stop offset="0" stop-color="#ffffff"/><stop offset="0.55" stop-color="#e8fcf6"/><stop offset="0.88" stop-color="#bdf3e3"/><stop offset="1" stop-color="#8fe9d0"/></radialGradient>` +
      // 右上一抹天蓝（耳机的反光）
      `<radialGradient id="${id}b" cx="0.74" cy="0.24" r="0.42"><stop offset="0" stop-color="#4f8ff7" stop-opacity="0.32"/><stop offset="1" stop-color="#4f8ff7" stop-opacity="0"/></radialGradient>` +
      // 薄荷描边：上浅下亮
      `<linearGradient id="${id}o" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2fd9b4"/><stop offset="1" stop-color="#7ef3db"/></linearGradient>` +
      `<radialGradient id="${id}h" cx="0.35" cy="0.3" r="0.8"><stop offset="0" stop-color="#ffffff"/><stop offset="0.6" stop-color="#e2fbf4"/><stop offset="1" stop-color="#a6eedb"/></radialGradient>` +
      `<linearGradient id="${id}f" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5ff3d2"/><stop offset="1" stop-color="#14c79f"/></linearGradient>` +
      `<linearGradient id="${id}k" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#8fc0ff"/><stop offset="0.5" stop-color="#5a98f8"/><stop offset="1" stop-color="#3a74e6"/></linearGradient>` +
      `<linearGradient id="${id}st" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#7fd7ff"/><stop offset="1" stop-color="#33dcbc"/></linearGradient>` +
      `<filter id="${id}s" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="5"/></filter>` +
      "</defs>";
  }
  // 圆球身体 + 高光
  function ball(id) {
    return `<circle cx="100" cy="112" r="64" fill="url(#${id})"/><circle cx="100" cy="112" r="64" fill="url(#${id}b)"/>` +
      `<circle cx="100" cy="112" r="64" fill="none" stroke="url(#${id}o)" stroke-width="4.5"/>` +
      '<path d="M62 84 Q70 66 88 58" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round" opacity="0.95"/><circle cx="58" cy="98" r="3.5" fill="#fff" opacity="0.9"/>' +
      '<path d="M70 164 Q100 178 130 164" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity="0.6"/>';
  }
  // 头戴耳机：头梁 + 两侧耳罩，立体蓝
  function phones(id) {
    return `<path d="M34 108 A68 70 0 0 1 166 108" fill="none" stroke="url(#${id}k)" stroke-width="13" stroke-linecap="round"/>` +
      '<path d="M44 92 A62 62 0 0 1 104 46" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity="0.6"/>' +
      `<rect x="22" y="94" width="24" height="40" rx="12" fill="url(#${id}k)"/><rect x="154" y="94" width="24" height="40" rx="12" fill="url(#${id}k)"/>` +
      '<ellipse cx="30" cy="104" rx="4" ry="6" fill="#fff" opacity="0.55"/><ellipse cx="162" cy="104" rx="4" ry="6" fill="#fff" opacity="0.55"/>';
  }
  // 半圆小脚
  function feet(id, cx) {
    return `<path d="M${cx - 32} 190 a15 13 0 0 1 30 0 z M${cx + 2} 190 a15 13 0 0 1 30 0 z" fill="url(#${id}f)"/>` +
      `<ellipse cx="${cx - 21}" cy="182" rx="5" ry="2.4" fill="#fff" opacity="0.7"/><ellipse cx="${cx + 13}" cy="182" rx="5" ry="2.4" fill="#fff" opacity="0.7"/>`;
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

  window.GGM_MASCOT = { name: M.name, html, svgGroup, parts: { defs, ball, phones, feet } };
})();
