// 吉祥物「追光仔」：一滴向上燃起的光，戴蓝色跑步发带。用 SVG 直接绘制（docs/mascot-concepts.html 的 A 方向）。
// 如果以后有设计师精修的图片，放进 h5/assets/ 并在 data.js 的 mascot.images 里填路径，会优先使用图片。
(function () {
  const M = (window.GGM_DATA && window.GGM_DATA.mascot) || { name: "追光仔", images: {} };
  let uid = 0;

  // 画布 viewBox 0 0 200 200，脚底约在 y=192。pose: idle 站立 / wave 挥手 / cheer 欢呼 / point 指路
  function drawSVG(pose) {
    const id = "zgz" + (++uid);
    const NAVY = "#0b1838", ORANGE = "#ff7a3d", BLUE = "#2f5bff";
    const star = (x, y, s) => `<path d="M${x} ${y - 10 * s} l${3 * s} ${7 * s} ${7 * s} ${3 * s} ${-7 * s} ${3 * s} ${-3 * s} ${7 * s} ${-3 * s} ${-7 * s} ${-7 * s} ${-3 * s} ${7 * s} ${-3 * s}z" fill="#fff3c9"/>`;

    const arms = {
      idle: "M52 128 q-16 8 -14 26 M148 128 q16 8 14 26",
      wave: "M52 128 q-16 8 -14 26 M148 122 q22 -12 26 -38",
      cheer: "M52 122 q-22 -12 -26 -38 M148 122 q22 -12 26 -38",
      point: "M52 128 q-16 8 -14 26 M150 124 q18 -2 34 -12",
    }[pose] || "";
    const hands = {
      wave: '<circle cx="174" cy="84" r="7"/>',
      cheer: '<circle cx="26" cy="84" r="7"/><circle cx="174" cy="84" r="7"/>',
      point: '<circle cx="184" cy="112" r="7"/>',
    }[pose] || "";
    const extras = {
      wave: star(170, 46, 1),
      cheer: star(24, 46, 1) + star(178, 40, 1.2) + star(100, 2, 0.7),
      point: `<path d="M196 104 l6 8 -6 8" fill="none" stroke="#fff3c9" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>`,
    }[pose] || "";

    // 欢呼时眯眼大笑，其余姿势是圆眼微笑
    const face = pose === "cheer"
      ? `<path d="M73 130 q8 -10 16 0 M111 130 q8 -10 16 0" fill="none" stroke="${NAVY}" stroke-width="4.5" stroke-linecap="round"/>` +
        `<path d="M88 143 Q100 160 112 143 Z" fill="${NAVY}"/><path d="M94 150 Q100 156 106 150 Z" fill="#ff5d6c"/>`
      : `<ellipse cx="81" cy="128" rx="7" ry="9" fill="${NAVY}"/><ellipse cx="119" cy="128" rx="7" ry="9" fill="${NAVY}"/>` +
        `<circle cx="83.7" cy="124.8" r="2.9" fill="#fff"/><circle cx="121.7" cy="124.8" r="2.9" fill="#fff"/>` +
        `<path d="M92 146 Q100 154 108 146" fill="none" stroke="${NAVY}" stroke-width="3.5" stroke-linecap="round"/>`;

    return (
      `<defs><radialGradient id="${id}" cx="0.38" cy="0.32" r="0.8">` +
      '<stop offset="0" stop-color="#fff6d6"/><stop offset="0.5" stop-color="#ffc65a"/><stop offset="1" stop-color="#ff7a3d"/></radialGradient></defs>' +
      '<ellipse cx="100" cy="190" rx="44" ry="7" fill="#000" opacity="0.22"/>' +
      extras +
      `<g fill="none" stroke="${ORANGE}" stroke-width="9" stroke-linecap="round">${arms.split(" M").map((d, i) => `<path d="${i ? "M" + d : d}"/>`).join("")}</g>` +
      `<g fill="${ORANGE}">${hands}</g>` +
      // 跑鞋
      `<ellipse cx="82" cy="178" rx="13" ry="8" fill="${ORANGE}"/><ellipse cx="118" cy="178" rx="13" ry="8" fill="${ORANGE}"/>` +
      '<path d="M72 180 H92 M108 180 H128" stroke="#fff" stroke-width="2" stroke-linecap="round"/>' +
      // 身体：一滴向上燃起的光
      `<path d="M100 14 C126 50 156 74 156 118 A56 56 0 0 1 44 118 C44 74 74 50 100 14 Z" fill="url(#${id})"/>` +
      '<path d="M86 52 C80 64 74 74 72 86" fill="none" stroke="#fff" stroke-opacity="0.55" stroke-width="5" stroke-linecap="round"/>' +
      // 跑步发带
      `<path d="M46 96 Q100 82 154 96 L155 107 Q100 93 45 107 Z" fill="${BLUE}"/><path d="M154 98 l18 -6 -5 14 z" fill="${BLUE}"/>` +
      face +
      '<ellipse cx="66" cy="144" rx="7" ry="4" fill="#ff5d6c" opacity="0.4"/><ellipse cx="134" cy="144" rx="7" ry="4" fill="#ff5d6c" opacity="0.4"/>'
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
