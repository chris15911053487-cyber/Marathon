// 吉祥物「追光仔」：一滴向上燃起的光，戴蓝色跑步发带；2026-12-11 起是「清新薄荷」画法（半透明薄荷身体 + 描边、点眼弯笑、圆手、半圆小脚）。用 SVG 直接绘制（docs/mascot-concepts.html 的 A 方向）。
// 如果以后有设计师精修的图片，放进 h5/assets/ 并在 data.js 的 mascot.images 里填路径，会优先使用图片。
(function () {
  const M = (window.GGM_DATA && window.GGM_DATA.mascot) || { name: "追光仔", images: {} };
  let uid = 0;

  // 画布 viewBox 0 0 200 200，脚底约在 y=192。pose: idle 站立 / wave 挥手 / cheer 欢呼 / point 指路
  function drawSVG(pose) {
    const id = "zgz" + (++uid);
    const INK = "#17222e", MINT = "#33dcbc", FOOT = "#2fd9b6", BLUE = "#4f8ff7", SKIN = "#e6fbf5";
    const star = (x, y, s) => `<path d="M${x} ${y - 10 * s} l${3 * s} ${7 * s} ${7 * s} ${3 * s} ${-7 * s} ${3 * s} ${-3 * s} ${7 * s} ${-3 * s} ${-7 * s} ${-7 * s} ${-3 * s} ${7 * s} ${-3 * s}z" fill="${BLUE}" opacity="0.8"/>`;

    // 圆圆的小手：一截短臂 + 圆手，薄荷描边
    const arms = {
      idle: "M50 128 q-12 6 -12 18 M150 128 q12 6 12 18",
      wave: "M50 128 q-12 6 -12 18 M150 120 q16 -10 18 -30",
      cheer: "M50 120 q-16 -10 -18 -30 M150 120 q16 -10 18 -30",
      point: "M50 128 q-12 6 -12 18 M152 122 q14 -2 26 -10",
    }[pose] || "";
    const hands = {
      idle: '<circle cx="38" cy="148" r="9"/><circle cx="162" cy="148" r="9"/>',
      wave: '<circle cx="38" cy="148" r="9"/><circle cx="168" cy="88" r="9"/>',
      cheer: '<circle cx="32" cy="88" r="9"/><circle cx="168" cy="88" r="9"/>',
      point: '<circle cx="38" cy="148" r="9"/><circle cx="180" cy="110" r="9"/>',
    }[pose] || "";
    const extras = {
      wave: star(178, 50, 0.9),
      cheer: star(22, 48, 0.9) + star(180, 44, 1.1) + star(100, 2, 0.6),
      point: `<path d="M194 102 l6 8 -6 8" fill="none" stroke="${BLUE}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>`,
    }[pose] || "";

    // 点点眼 + 一道弯笑；欢呼时眯眼张嘴笑
    const face = pose === "cheer"
      ? `<path d="M74 126 q7 -8 14 0 M112 126 q7 -8 14 0" fill="none" stroke="${INK}" stroke-width="4.5" stroke-linecap="round"/>` +
        `<path d="M84 140 Q100 160 116 140 Z" fill="${INK}"/><path d="M93 149 Q100 155 107 149 Z" fill="#ff7a96"/>`
      : `<circle cx="82" cy="125" r="6" fill="${INK}"/><circle cx="118" cy="125" r="6" fill="${INK}"/>` +
        `<path d="M80 142 Q100 158 120 142" fill="none" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>`;

    return (
      `<defs><radialGradient id="${id}" cx="0.42" cy="0.62" r="0.75">` +
      '<stop offset="0" stop-color="#f6fffd"/><stop offset="0.7" stop-color="#e3faf4"/><stop offset="1" stop-color="#c6f3e8"/></radialGradient>' +
      `<radialGradient id="${id}b" cx="0.78" cy="0.42" r="0.5"><stop offset="0" stop-color="${BLUE}" stop-opacity="0.22"/><stop offset="1" stop-color="${BLUE}" stop-opacity="0"/></radialGradient></defs>` +
      `<ellipse cx="100" cy="190" rx="48" ry="7" fill="${MINT}" opacity="0.28"/>` +
      extras +
      `<g fill="none" stroke="${MINT}" stroke-width="12" stroke-linecap="round">${arms.split(" M").map((d, i) => `<path d="${i ? "M" + d : d}"/>`).join("")}</g>` +
      `<g fill="none" stroke="${SKIN}" stroke-width="6" stroke-linecap="round">${arms.split(" M").map((d, i) => `<path d="${i ? "M" + d : d}"/>`).join("")}</g>` +
      `<g fill="${SKIN}" stroke="${MINT}" stroke-width="3.5">${hands}</g>` +
      // 半圆小脚
      `<path d="M68 188 a14 13 0 0 1 28 0 z M104 188 a14 13 0 0 1 28 0 z" fill="${FOOT}"/>` +
      // 身体：一滴向上燃起的光，半透明薄荷 + 描边
      `<path d="M100 14 C126 50 156 74 156 118 A56 56 0 0 1 44 118 C44 74 74 50 100 14 Z" fill="url(#${id})" stroke="${MINT}" stroke-width="4.5" stroke-linejoin="round"/>` +
      `<path d="M100 14 C126 50 156 74 156 118 A56 56 0 0 1 44 118 C44 74 74 50 100 14 Z" fill="url(#${id}b)"/>` +
      '<path d="M86 52 C80 64 74 74 72 86" fill="none" stroke="#fff" stroke-opacity="0.9" stroke-width="5" stroke-linecap="round"/>' +
      // 跑步发带
      `<path d="M47 94 Q100 80 153 94 L155 106 Q100 92 45 106 Z" fill="${BLUE}"/><path d="M154 97 l18 -6 -5 14 z" fill="${BLUE}"/>` +
      face +
      '<ellipse cx="66" cy="140" rx="7" ry="4" fill="#ff7a96" opacity="0.35"/><ellipse cx="134" cy="140" rx="7" ry="4" fill="#ff7a96" opacity="0.35"/>'
    );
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

  window.GGM_MASCOT = { name: M.name, html, svgGroup };
})();
