// 吉祥物「追光仔」：一滴向上燃起的光，戴蓝色跑步发带；2026-12-11 起是「清新薄荷」立体画法（薄荷球面渐变 + 高光、点眼弯笑、立体圆手和圆顶小脚、柔影）。用 SVG 直接绘制（docs/mascot-concepts.html 的 A 方向）。
// 如果以后有设计师精修的图片，放进 h5/assets/ 并在 data.js 的 mascot.images 里填路径，会优先使用图片。
(function () {
  const M = (window.GGM_DATA && window.GGM_DATA.mascot) || { name: "追光仔", images: {} };
  let uid = 0;

  // 画布 viewBox 0 0 200 200，脚底约在 y=192。pose: idle 站立 / wave 挥手 / cheer 欢呼 / point 指路
  function drawSVG(pose) {
    const id = "zgz" + (++uid);
    const INK = "#123033", BLUE = "#4f8ff7";
    const star = (x, y, s) => `<path d="M${x} ${y - 10 * s} l${3 * s} ${7 * s} ${7 * s} ${3 * s} ${-7 * s} ${3 * s} ${-3 * s} ${7 * s} ${-3 * s} ${-7 * s} ${-7 * s} ${-3 * s} ${7 * s} ${-3 * s}z" fill="url(#${id}st)"/>`;

    // 立体小圆手：球面渐变 + 高光；短臂用两层描边做出圆柱感
    const ball = (x, y) => `<circle cx="${x}" cy="${y}" r="10" fill="url(#${id}h)"/><ellipse cx="${x - 3}" cy="${y - 4}" rx="3.5" ry="2.5" fill="#fff" opacity="0.9"/>`;
    const arms = {
      idle: ["M52 130 q-10 6 -12 16", "M148 130 q10 6 12 16"],
      wave: ["M52 130 q-10 6 -12 16", "M150 122 q14 -10 16 -28"],
      cheer: ["M50 122 q-14 -10 -16 -28", "M150 122 q14 -10 16 -28"],
      point: ["M52 130 q-10 6 -12 16", "M152 124 q12 -2 24 -10"],
    }[pose] || [];
    const hands = {
      idle: [[40, 148], [160, 148]], wave: [[40, 148], [166, 92]], cheer: [[34, 92], [166, 92]], point: [[40, 148], [178, 112]],
    }[pose] || [];
    const extras = {
      wave: star(180, 52, 0.9),
      cheer: star(20, 50, 0.9) + star(182, 46, 1.1) + star(100, 0, 0.6),
      point: `<path d="M194 104 l6 8 -6 8" fill="none" stroke="${BLUE}" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/>`,
    }[pose] || "";

    // 亮晶晶的点眼（带高光）+ 一道弯笑；欢呼时眯眼张嘴笑
    const face = pose === "cheer"
      ? `<path d="M73 126 q8 -9 16 0 M111 126 q8 -9 16 0" fill="none" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>` +
        `<path d="M84 140 Q100 162 116 140 Z" fill="${INK}"/><path d="M92 150 Q100 157 108 150 Z" fill="#ff7a96"/>`
      : `<ellipse cx="82" cy="125" rx="6.5" ry="7.5" fill="${INK}"/><ellipse cx="118" cy="125" rx="6.5" ry="7.5" fill="${INK}"/>` +
        '<circle cx="84.5" cy="122" r="2.4" fill="#fff"/><circle cx="120.5" cy="122" r="2.4" fill="#fff"/>' +
        `<path d="M81 142 Q100 158 119 142" fill="none" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>`;

    const DROP = "M100 12 C128 48 160 74 160 120 A60 60 0 0 1 40 120 C40 74 72 48 100 12 Z";
    return (
      "<defs>" +
      // 身体：左上受光、右下转深的薄荷球面
      `<radialGradient id="${id}" cx="0.36" cy="0.4" r="0.78" fx="0.32" fy="0.34">` +
      '<stop offset="0" stop-color="#ffffff"/><stop offset="0.38" stop-color="#e2fbf3"/><stop offset="0.78" stop-color="#8ee8cf"/><stop offset="1" stop-color="#3fcfac"/></radialGradient>' +
      // 右侧一抹天蓝反光
      `<radialGradient id="${id}b" cx="0.86" cy="0.5" r="0.45"><stop offset="0" stop-color="${BLUE}" stop-opacity="0.32"/><stop offset="1" stop-color="${BLUE}" stop-opacity="0"/></radialGradient>` +
      // 底部回光
      `<linearGradient id="${id}r" x1="0" y1="0" x2="0" y2="1"><stop offset="0.72" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#eafff8" stop-opacity="0.7"/></linearGradient>` +
      `<radialGradient id="${id}h" cx="0.35" cy="0.3" r="0.75"><stop offset="0" stop-color="#ffffff"/><stop offset="0.5" stop-color="#bdf3e4"/><stop offset="1" stop-color="#43cfae"/></radialGradient>` +
      `<linearGradient id="${id}f" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6ff2d3"/><stop offset="1" stop-color="#12b08e"/></linearGradient>` +
      `<linearGradient id="${id}k" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#86b9ff"/><stop offset="1" stop-color="#3577ea"/></linearGradient>` +
      `<linearGradient id="${id}st" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#7fd7ff"/><stop offset="1" stop-color="#33dcbc"/></linearGradient>` +
      `<filter id="${id}s" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="5"/></filter>` +
      "</defs>" +
      // 地面柔影
      `<ellipse cx="100" cy="190" rx="50" ry="8" fill="#14b98f" opacity="0.32" filter="url(#${id}s)"/>` +
      extras +
      arms.map((d) => `<path d="${d}" fill="none" stroke="#56d6b8" stroke-width="13" stroke-linecap="round"/><path d="${d}" fill="none" stroke="#c8f6ea" stroke-width="6" stroke-linecap="round" transform="translate(-1 -1.5)"/>`).join("") +
      hands.map(([x, y]) => ball(x, y)).join("") +
      // 立体小脚：圆顶 + 高光
      `<path d="M66 190 a15 15 0 0 1 30 0 z M104 190 a15 15 0 0 1 30 0 z" fill="url(#${id}f)"/>` +
      '<ellipse cx="76" cy="181" rx="5" ry="2.6" fill="#fff" opacity="0.7"/><ellipse cx="114" cy="181" rx="5" ry="2.6" fill="#fff" opacity="0.7"/>' +
      // 身体
      `<path d="${DROP}" fill="url(#${id})"/>` +
      `<path d="${DROP}" fill="url(#${id}b)"/>` +
      `<path d="${DROP}" fill="url(#${id}r)"/>` +
      `<path d="${DROP}" fill="none" stroke="#2fcfa8" stroke-opacity="0.55" stroke-width="2.5"/>` +
      // 高光：大块柔光 + 一点亮斑
      '<path d="M84 46 C76 60 68 74 64 92" fill="none" stroke="#fff" stroke-opacity="0.95" stroke-width="7" stroke-linecap="round"/>' +
      '<circle cx="66" cy="104" r="3.5" fill="#fff" opacity="0.9"/>' +
      // 跑步发带：立体环带
      `<path d="M42 96 Q100 80 158 96 L159 109 Q100 93 41 109 Z" fill="url(#${id}k)"/>` +
      '<path d="M50 96.5 Q100 84 150 96.5" fill="none" stroke="#fff" stroke-opacity="0.55" stroke-width="2" stroke-linecap="round"/>' +
      `<path d="M157 99 l19 -7 -5 15 z" fill="url(#${id}k)"/>` +
      face +
      '<ellipse cx="65" cy="140" rx="8" ry="4.5" fill="#ff7a96" opacity="0.38"/><ellipse cx="135" cy="140" rx="8" ry="4.5" fill="#ff7a96" opacity="0.38"/>'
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
