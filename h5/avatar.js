// 用户的卡通形象：不想上传照片时，用「一句话」或「做题」得到一组外观参数（look），再画成 SVG。
// GGM_AVATAR.svg(look) 头像；runner(look 或 {photo}) 长卷里跑步的全身形象（和 journey.js 的追光仔用同一套动画类名）。
(function () {
  const SKIN = { light: "#f6d2b0", mid: "#e8b48a", deep: "#c98e63" };
  const HAIR = { black: "#2b2b33", brown: "#6b4a32", gold: "#d9a441", gray: "#a7adb8" };
  const TOP = { orange: "#ff7a3d", blue: "#2f5bff", green: "#10b47f", pink: "#e84a8a", black: "#26304a" };

  // 做题生成的题目；选项值就是 look 的字段值
  const QUIZ = [
    { key: "hair", q: "你的发型？", opts: [["short", "短发"], ["long", "长发"], ["tail", "马尾"], ["buzz", "寸头"], ["curly", "卷发"], ["bun", "丸子头"]] },
    { key: "hairColor", q: "发色？", opts: [["black", "黑色"], ["brown", "棕色"], ["gold", "金色"], ["gray", "银灰"]] },
    { key: "skin", q: "肤色？", opts: [["light", "浅"], ["mid", "中"], ["deep", "深"]] },
    { key: "glasses", q: "跑步时戴眼镜吗？", opts: [["none", "不戴"], ["glasses", "眼镜"], ["sun", "墨镜"]] },
    { key: "top", q: "跑衣颜色？", opts: [["orange", "追光橙"], ["blue", "光谷蓝"], ["green", "生态绿"], ["pink", "樱花粉"], ["black", "夜跑黑"]] },
    { key: "head", q: "头上戴什么？", opts: [["band", "跑步发带"], ["cap", "遮阳帽"], ["none", "什么都不戴"]] },
  ];
  const DEFAULT = { hair: "short", hairColor: "black", skin: "light", glasses: "none", top: "orange", head: "band" };

  // 合法化：只保留认识的字段和取值
  function normalize(look) {
    const out = { ...DEFAULT };
    if (look) QUIZ.forEach((qq) => { if (qq.opts.some((o) => o[0] === look[qq.key])) out[qq.key] = look[qq.key]; });
    return out;
  }

  // 一句话生成（本地规则版）：从描述里找关键词。返回 { look, hits: 认出的特征 }
  const WORDS = [
    ["hair", "tail", /马尾|扎辫|辫子/, "马尾"], ["hair", "bun", /丸子|盘发|发髻/, "丸子头"], ["hair", "buzz", /寸头|平头|光头|板寸/, "寸头"],
    ["hair", "curly", /卷发|卷毛|烫发|自来卷/, "卷发"], ["hair", "long", /长发|披肩|长头发/, "长发"], ["hair", "short", /短发|短头发/, "短发"],
    ["hairColor", "gold", /金发|黄发|金色头发|染黄/, "金发"], ["hairColor", "brown", /棕发|棕色头发|栗色|咖啡色头发/, "棕发"], ["hairColor", "gray", /白发|银发|灰发|花白/, "银发"],
    ["glasses", "sun", /墨镜|太阳镜|运动眼镜/, "墨镜"], ["glasses", "glasses", /眼镜|近视/, "眼镜"],
    ["head", "cap", /帽/, "帽子"], ["head", "band", /发带|头带|头巾/, "发带"],
    ["top", "orange", /橙|红/, "橙色跑衣"], ["top", "blue", /蓝/, "蓝色跑衣"], ["top", "green", /绿/, "绿色跑衣"], ["top", "pink", /粉|紫/, "粉色跑衣"], ["top", "black", /黑色(跑衣|衣服|上衣|T恤)|穿黑/, "黑色跑衣"],
    ["skin", "deep", /皮肤(比较)?黑|黝黑|古铜/, "肤色深"], ["skin", "mid", /小麦色|健康肤色/, "肤色中"], ["skin", "light", /皮肤(比较)?白|白皙/, "肤色浅"],
  ];
  function fromText(text) {
    const look = { ...DEFAULT }, hits = [], done = new Set();
    WORDS.forEach(([k, v, re, label]) => { if (!done.has(k) && re.test(text)) { look[k] = v; hits.push(label); done.add(k); } });
    if (!done.has("head") && /不戴|啥都不戴/.test(text)) look.head = "none";
    return { look, hits };
  }

  // 头部，局部坐标以脸中心为原点、半径 38；ribbonOrigin 是发带飘带在外层 viewBox 里的转轴
  function head(look, ribbonOrigin) {
    const l = normalize(look), hc = HAIR[l.hairColor], skin = SKIN[l.skin];
    let back = "", front = "";
    if (l.hair === "long") back = `<path d="M-44 0 Q-44 -47 0 -47 Q44 -47 44 0 L47 46 Q0 58 -47 46Z" fill="${hc}"/>`;
    if (l.hair === "tail") back = `<path d="M-40 -14 Q-70 4 -58 36" fill="none" stroke="${hc}" stroke-width="13" stroke-linecap="round"/><circle cx="-40" cy="-16" r="13" fill="${hc}"/>`;
    if (l.hair === "bun") back = `<circle cx="0" cy="-44" r="15" fill="${hc}"/>`;
    if (l.hair === "curly") back = [-160, -135, -110, -90, -70, -45, -20].map((a) => `<circle cx="${(42 * Math.cos(a * Math.PI / 180)).toFixed(1)}" cy="${(40 * Math.sin(a * Math.PI / 180)).toFixed(1)}" r="13" fill="${hc}"/>`).join("");
    if (l.hair === "short") front = `<path d="M-39 -2 Q-41 -43 0 -43 Q41 -43 39 -2 Q31 -25 6 -25 Q-6 -17 -22 -23 Q-34 -18 -39 -2Z" fill="${hc}"/>`;
    else if (l.hair === "buzz") front = `<path d="M-37 -10 Q-34 -41 0 -41 Q34 -41 37 -10 Q20 -27 0 -27 Q-20 -27 -37 -10Z" fill="${hc}" opacity="0.88"/>`;
    else front = `<path d="M-38 -4 Q-39 -43 0 -43 Q39 -43 38 -4 Q25 -22 0 -24 Q-25 -22 -38 -4Z" fill="${hc}"/>`;

    const eyes = l.glasses === "sun" ? "" :
      `<ellipse cx="-13" cy="4" rx="4.5" ry="5.5" fill="#0b1838"/><ellipse cx="13" cy="4" rx="4.5" ry="5.5" fill="#0b1838"/>` +
      `<circle cx="-11.5" cy="2" r="1.7" fill="#fff"/><circle cx="14.5" cy="2" r="1.7" fill="#fff"/>`;
    const glasses = l.glasses === "glasses"
      ? `<g fill="none" stroke="#1d2433" stroke-width="2.6"><circle cx="-13" cy="4" r="9.5"/><circle cx="13" cy="4" r="9.5"/><path d="M-3.5 3h7"/></g>`
      : l.glasses === "sun" ? `<g fill="#1d2433"><rect x="-25" y="-4" width="21" height="14" rx="6"/><rect x="4" y="-4" width="21" height="14" rx="6"/></g><path d="M-4 1h8" stroke="#1d2433" stroke-width="3"/>` : "";
    const ro = ribbonOrigin ? `style="transform-origin:${ribbonOrigin}"` : "";
    const hat = l.head === "band"
      ? `<g class="ribbon" ${ro}><path d="M-37 -12 l-26 -9 7 18z" fill="#2f5bff"/></g><path d="M-39 -15 Q0 -28 39 -15 L39 -6 Q0 -19 -39 -6Z" fill="#2f5bff"/>`
      : l.head === "cap" ? `<path d="M-39 -9 Q-38 -48 0 -48 Q38 -48 39 -9Z" fill="${TOP[l.top]}"/><path d="M12 -13 Q44 -18 60 -7 Q42 -2 12 -7Z" fill="${TOP[l.top]}"/><path d="M-39 -9 Q0 -16 39 -9" stroke="#fff" stroke-opacity="0.5" stroke-width="2" fill="none"/>` : "";
    return back + `<circle r="38" fill="${skin}"/>` + front +
      eyes + `<path d="M-8 18 Q0 25 8 18" fill="none" stroke="#0b1838" stroke-width="3" stroke-linecap="round"/>` +
      `<ellipse cx="-23" cy="15" rx="6" ry="3.5" fill="#ff5d6c" opacity="0.35"/><ellipse cx="23" cy="15" rx="6" ry="3.5" fill="#ff5d6c" opacity="0.35"/>` +
      glasses + hat;
  }

  // 头像（方形，配合圆形裁切显示）
  function svg(look) {
    const l = normalize(look), top = TOP[l.top];
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><defs><linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#1c3a86"/><stop offset="1" stop-color="#0b1838"/></linearGradient></defs>` +
      `<rect width="120" height="120" fill="url(#bg)"/><circle cx="96" cy="22" r="26" fill="#ffc65a" opacity="0.35"/>` +
      `<path d="M22 120 Q24 88 60 86 Q96 88 98 120Z" fill="${top}"/><rect x="47" y="98" width="26" height="16" rx="3" fill="#fff"/><text x="60" y="111" text-anchor="middle" font-size="11" font-weight="700" font-family="Arial" fill="#0b1838">42</text>` +
      `<g transform="translate(60 54) scale(0.82)">${head(l)}</g></svg>`;
  }
  const dataURL = (look) => "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg(look));

  // 长卷里跑步的全身形象：viewBox、脚底位置和追光仔一致；arm/leg/shoe/ribbon 的动画写在 journey.css
  let clipId = 0;
  function runner(src) {
    const isPhoto = src && src.photo;
    const l = normalize(isPhoto ? null : src), top = TOP[l.top], skin = isPhoto ? SKIN.light : SKIN[l.skin];
    const id = "jrClip" + (++clipId);
    const headPart = isPhoto
      ? `<clipPath id="${id}"><circle cx="100" cy="60" r="40"/></clipPath><circle cx="100" cy="60" r="43" fill="#fff"/>` +
        `<image href="${src.photo}" x="60" y="20" width="80" height="80" preserveAspectRatio="xMidYMid slice" clip-path="url(#${id})"/>` +
        `<g class="ribbon" style="transform-origin:62px 46px"><path d="M62 44 l-24 -8 6 16z" fill="#2f5bff"/></g><path d="M58 50 Q100 30 142 50 L142 58 Q100 40 58 58Z" fill="#2f5bff"/>`
      : `<g transform="translate(100 60)">${head(l, "63px 48px")}</g>`;
    const limb = (d, c) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="10" stroke-linecap="round"/>`;
    const shoe = (x, c) => `<ellipse cx="${x}" cy="182" rx="13" ry="7" fill="${c}"/><path d="M${x - 9} 184 H${x + 9}" stroke="#fff" stroke-width="2" stroke-linecap="round"/>`;
    return '<svg class="jr-runner" viewBox="-20 -20 240 230" aria-hidden="true">' +
      '<ellipse cx="100" cy="192" rx="38" ry="7" fill="#000" opacity="0.22"/><g class="lean"><g class="bob">' +
      // 后侧手脚颜色深一点，压在身体后面
      `<g class="pl2">${limb("M106 146 L106 178", "#3a4160")}${shoe(110, "#e8642c")}</g>` +
      `<g class="pa2">${limb("M114 108 L128 132", skin)}</g>` +
      `<path d="M76 104 Q76 96 86 96 H114 Q124 96 124 104 L122 148 H78Z" fill="${top}"/>` +
      `<rect x="86" y="112" width="28" height="20" rx="3" fill="#fff"/><text x="100" y="127" text-anchor="middle" font-size="13" font-weight="700" font-family="Arial" fill="#0b1838">42</text>` +
      `<g class="pl1">${limb("M94 146 L94 178", "#4a5378")}${shoe(98, "#ff7a3d")}</g>` +
      headPart +
      `<g class="pa1">${limb("M86 108 L72 132", skin)}</g>` +
      '</g></g></svg>';
  }

  window.GGM_AVATAR = { QUIZ, DEFAULT, normalize, fromText, svg, dataURL, runner };
})();
