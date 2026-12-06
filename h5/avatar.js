// 用户的卡通形象：不想上传照片时，用「描述生成」或「做题」得到一组外观参数（look），再画成 SVG。
// GGM_AVATAR.svg(look) 头像；runner(look 或 {photo}) 长卷里跑步的全身形象（和 journey.js 的追光仔用同一套动画类名）。
// look 里除了做题的 6 项，还有 theme（人设，THEMES 的 id，空串是普通跑者）、mouth（表情）、seed（生成用的随机种子）。
(function () {
  const SKIN = { light: "#f6d2b0", mid: "#e8b48a", deep: "#c98e63" };
  const HAIR = { black: "#2b2b33", brown: "#6b4a32", gold: "#d9a441", gray: "#a7adb8" };
  const TOP = { orange: "#ff7a3d", blue: "#2f5bff", green: "#10b47f", pink: "#e84a8a", black: "#26304a" };
  const PASTEL = { orange: "#ffe4d3", blue: "#e1e8ff", green: "#d9f5ea", pink: "#ffe0ec", black: "#eef2f8" }; // 洁净服跟着跑衣颜色换浅色

  // 做题生成的题目；选项值就是 look 的字段值
  const QUIZ = [
    { key: "hair", q: "你的发型？", opts: [["short", "短发"], ["long", "长发"], ["tail", "马尾"], ["buzz", "寸头"], ["curly", "卷发"], ["bun", "丸子头"]] },
    { key: "hairColor", q: "发色？", opts: [["black", "黑色"], ["brown", "棕色"], ["gold", "金色"], ["gray", "银灰"]] },
    { key: "skin", q: "肤色？", opts: [["light", "浅"], ["mid", "中"], ["deep", "深"]] },
    { key: "glasses", q: "跑步时戴眼镜吗？", opts: [["none", "不戴"], ["glasses", "眼镜"], ["sun", "墨镜"]] },
    { key: "top", q: "跑衣颜色？", opts: [["orange", "追光橙"], ["blue", "光谷蓝"], ["green", "生态绿"], ["pink", "樱花粉"], ["black", "夜跑黑"]] },
    { key: "head", q: "头上戴什么？", opts: [["band", "跑步发带"], ["cap", "遮阳帽"], ["none", "什么都不戴"]] },
  ];
  const MOUTHS = ["smile", "grin", "o"];
  const DEFAULT = { hair: "short", hairColor: "black", skin: "light", glasses: "none", top: "orange", head: "band", theme: "", mouth: "smile", seed: 0 };

  // 人设：words 认描述；prefer 是描述没提到时的默认外观；noHead 时不戴发带/帽子（会和头盔、兜帽打架）；
  // titles + bios 用来起名字和一句人设（名字后半段从 NICKS 里挑）
  const THEMES = [
    { id: "chip", name: "芯片工程师", words: /芯片|半导体|晶圆|九峰山|存储|集成电路|工程师|洁净/, prefer: { top: "blue" }, noHead: true,
      titles: ["芯片侠", "追芯者", "晶圆骑士"], bios: ["在九峰山追芯的夜跑者", "白天刻晶圆，晚上刷配速", "把 42.195 公里当成一条光刻线"] },
    { id: "coder", name: "光谷程序员", words: /程序员|码农|代码|互联网|开发|IT|工牌|电脑|加班/, prefer: { glasses: "glasses", top: "black", hair: "short" },
      titles: ["代码跑者", "Bug 终结者", "光谷码农"], bios: ["提交完最后一行代码就去跑步", "配速和 KPI 一样稳", "在光谷软件园跑出最快的 commit"] },
    { id: "doctor", name: "生物城医生", words: /医生|护士|医院|医学|生物城|药|白大褂/, prefer: { top: "green", head: "none" },
      titles: ["白衣跑者", "生物城医生", "健康守护者"], bios: ["跑步是最好的处方", "在光谷生物城守护每一位跑者", "提醒你：补水、补盐、别硬撑"] },
    { id: "student", name: "华科学生", words: /学生|华科|大学|书包|上学|同学|考研|宿舍/, prefer: { glasses: "glasses", top: "blue", head: "none" },
      titles: ["华科学子", "喻园跑者", "追光少年"], bios: ["从华科南大门出发的那个人", "背着书包也能跑完半马", "上课前先绕喻家山跑一圈"] },
    { id: "astro", name: "宇航员", words: /宇航员|航天|太空|宇宙|火箭|星际|登月/, prefer: { top: "orange" }, noHead: true,
      titles: ["光谷宇航员", "星际跑者", "追光飞船"], bios: ["从光谷出发，目标星辰大海", "在失重里也要跑出 PB", "把赛道当成发射轨道"] },
    { id: "hanfu", name: "汉服跑者", words: /汉服|古风|古装|仙女|国风|发簪|披帛|唐装/, prefer: { hair: "bun", top: "pink", head: "none" },
      titles: ["国风跑者", "长卷游侠", "追光仙子"], bios: ["衣袂飘飘跑过高新大道", "从五十年长卷里走出来的人", "一身汉服，跑完 42.195 公里"] },
    { id: "robot", name: "光谷机器人", words: /机器人|机甲|人工智能|机械|AI|智能/, prefer: { top: "blue", glasses: "none" }, noHead: true,
      titles: ["光谷机器人", "追光 1 号", "钢铁跑者"], bios: ["光谷智能制造出品，电量满格", "一只爱跑步的光谷机器人", "不知疲倦，但也要按时补给"] },
    { id: "sprite", name: "光之精灵", words: /精灵|小仙|翅膀|光之|发光|魔法|追着光|萤火/, prefer: { top: "orange", hair: "short", hairColor: "gold", head: "none" },
      titles: ["光之精灵", "追光小精灵", "萤火跑者"], bios: ["追着光跑，越跑越亮", "从一根光纤里飞出来的小精灵", "跑过的地方都会被点亮"] },
  ];
  const NICKS = ["小光", "阿芯", "光仔", "小谷", "阿亮", "小马", "星星", "跑跑"];
  const themeOf = (id) => THEMES.find((t) => t.id === id) || null;

  // 合法化：只保留认识的字段和取值
  function normalize(look) {
    const out = { ...DEFAULT };
    if (!look) return out;
    QUIZ.forEach((qq) => { if (qq.opts.some((o) => o[0] === look[qq.key])) out[qq.key] = look[qq.key]; });
    if (themeOf(look.theme)) out.theme = look.theme;
    if (MOUTHS.includes(look.mouth)) out.mouth = look.mouth;
    if (Number.isFinite(+look.seed)) out.seed = +look.seed;
    return out;
  }

  // 从描述里认外观关键词（本地规则版）。返回 { look, hits: 认出的特征, keys: 认出的字段 }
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
    const look = { ...DEFAULT }, hits = [], keys = new Set();
    WORDS.forEach(([k, v, re, label]) => { if (!keys.has(k) && re.test(text)) { look[k] = v; hits.push(label); keys.add(k); } });
    if (!keys.has("head") && /不戴|啥都不戴/.test(text)) { look.head = "none"; keys.add("head"); }
    if (!keys.has("hair") && /女生|女孩|姑娘/.test(text)) look.hair = "long";
    return { look, hits, keys };
  }

  // ---------- 描述 → 4 个候选 ----------
  // 可复现的随机数：同一个 seed 得到同一批候选，「换一批」就换 seed
  function rng(seed) {
    let a = (seed >>> 0) || 1;
    return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  const pick = (r, arr) => arr[Math.floor(r() * arr.length)];
  function rankThemes(text) {
    return THEMES.map((t, i) => ({ t, score: (text.match(new RegExp(t.words.source, "g")) || []).length, i }))
      .sort((a, b) => b.score - a.score || a.i - b.i);
  }
  // 名字和人设：模板拼出来；同一批里按序号轮换，避免重名
  function persona(theme, k, i) {
    const at = (arr, j) => arr[(k + j) % arr.length];
    if (!theme) return { name: "追光跑者 · " + at(NICKS, i * 3), bio: "沿着 42.195 公里，追光五十年" };
    return { name: at(theme.titles, i) + " · " + at(NICKS, i * 3), bio: at(theme.bios, i) };
  }
  // 换一个外观：只改描述里没说的字段
  function vary(look, keys, r, theme) {
    const out = { ...look };
    const free = (k) => !keys.has(k);
    if (free("top")) out.top = pick(r, QUIZ[4].opts)[0];
    if (free("hair") && r() < 0.6) out.hair = pick(r, QUIZ[0].opts)[0];
    if (free("hairColor") && r() < 0.35) out.hairColor = pick(r, QUIZ[1].opts)[0];
    if (free("glasses") && r() < 0.3) out.glasses = pick(r, QUIZ[3].opts)[0];
    if (free("head") && !(theme && theme.noHead) && r() < 0.4) out.head = pick(r, QUIZ[5].opts)[0];
    out.mouth = pick(r, MOUTHS);
    return out;
  }
  function dressAs(look, keys, theme) {
    const out = { ...look, theme: theme ? theme.id : "" };
    if (theme) Object.keys(theme.prefer).forEach((k) => { if (!keys.has(k)) out[k] = theme.prefer[k]; });
    if (theme && theme.noHead && !keys.has("head")) out.head = "none";
    return out;
  }
  // 返回 n 个 { look, name, bio }：第 1 个最贴描述，2–3 个同人设换外观，第 4 个换成第二匹配（或随机）的人设
  function generate(text, n, seed) {
    n = n || 4;
    seed = seed == null ? Math.floor(Math.random() * 1e9) : seed;
    // 描述也参与随机，不同描述用同一个 seed 不会出一样的变化
    const r = rng([...(text || "")].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 16777619), seed ^ 2166136261));
    const k = Math.floor(r() * 24);
    const base = fromText(text || "");
    const ranked = rankThemes(text || "");
    const first = ranked[0].score ? ranked[0].t : pick(r, THEMES);
    const others = ranked.filter((x) => x.t !== first);
    const second = others[0].score ? others[0].t : pick(r, others).t;
    const out = [];
    for (let i = 0; i < n; i++) {
      const theme = i === n - 1 && n > 2 ? second : first;
      let look = dressAs(base.look, base.keys, theme);
      if (i > 0) look = vary(look, base.keys, r, theme);
      look.seed = seed + i;
      out.push({ look: normalize(look), ...persona(theme, k, i) });
    }
    return out;
  }

  // ---------- 画头部 ----------
  // 局部坐标以脸中心为原点、半径 38；ribbonOrigin 是发带飘带在外层 viewBox 里的转轴
  function head(look, ribbonOrigin) {
    const l = normalize(look), hc = HAIR[l.hairColor], th = l.theme;
    const robot = th === "robot", hood = th === "chip";
    const skin = SKIN[l.skin];
    let back = "", front = "";
    if (l.hair === "long") back = `<path d="M-44 0 Q-44 -47 0 -47 Q44 -47 44 0 L47 46 Q0 58 -47 46Z" fill="${hc}"/>`;
    if (l.hair === "tail") back = `<path d="M-40 -14 Q-70 4 -58 36" fill="none" stroke="${hc}" stroke-width="13" stroke-linecap="round"/><circle cx="-40" cy="-16" r="13" fill="${hc}"/>`;
    if (l.hair === "bun") back = `<circle cx="0" cy="-44" r="15" fill="${hc}"/>`;
    if (l.hair === "curly") back = [-160, -135, -110, -90, -70, -45, -20].map((a) => `<circle cx="${(42 * Math.cos(a * Math.PI / 180)).toFixed(1)}" cy="${(40 * Math.sin(a * Math.PI / 180)).toFixed(1)}" r="13" fill="${hc}"/>`).join("");
    if (l.hair === "short") front = `<path d="M-39 -2 Q-41 -43 0 -43 Q41 -43 39 -2 Q31 -25 6 -25 Q-6 -17 -22 -23 Q-34 -18 -39 -2Z" fill="${hc}"/>`;
    else if (l.hair === "buzz") front = `<path d="M-37 -10 Q-34 -41 0 -41 Q34 -41 37 -10 Q20 -27 0 -27 Q-20 -27 -37 -10Z" fill="${hc}" opacity="0.88"/>`;
    else front = `<path d="M-38 -4 Q-39 -43 0 -43 Q39 -43 38 -4 Q25 -22 0 -24 Q-25 -22 -38 -4Z" fill="${hc}"/>`;
    if (robot || hood) { back = ""; front = ""; }

    // 人设的头部配件：洁净服兜帽、精灵耳朵、发簪、机器人天线、宇航员头盔
    let pre = "", post = "";
    if (hood) {
      pre = `<path d="M-49 14 Q-52 -56 0 -56 Q52 -56 49 14 L46 42 Q0 54 -46 42Z" fill="${PASTEL[l.top]}"/><path d="M-49 14 Q-52 -56 0 -56 Q52 -56 49 14" fill="none" stroke="#d3dbe8" stroke-width="3"/>`;
      post = `<path d="M-39 -2 Q-40 -42 0 -42 Q40 -42 39 -2" fill="none" stroke="#d3dbe8" stroke-width="5"/>`;
    }
    if (th === "sprite") pre = `<path d="M-35 -4 L-58 -22 L-37 8Z" fill="${skin}"/><path d="M35 -4 L58 -22 L37 8Z" fill="${skin}"/>`;
    if (th === "hanfu") post = `<path d="M6 -50 L32 -68" stroke="#ffc65a" stroke-width="3.5" stroke-linecap="round"/><circle cx="32" cy="-68" r="4.5" fill="#e84a8a"/>` +
      `<path d="M25 -63 v13 M19 -59 v9" stroke="#ffc65a" stroke-width="1.5"/><circle cx="25" cy="-49" r="2.6" fill="#ffc65a"/><circle cx="19" cy="-49" r="2.2" fill="#ffc65a"/>`;
    if (th === "sprite") post = `<ellipse cy="-54" rx="24" ry="6.5" fill="none" stroke="#ffe08a" stroke-width="4"/><ellipse cy="-54" rx="24" ry="6.5" fill="none" stroke="#fff6d6" stroke-width="1.5"/>`;

    const face = robot
      ? `<path d="M0 -36 V-58" stroke="#9aa6c0" stroke-width="4"/><circle cy="-60" r="6.5" fill="${TOP[l.top]}"/><circle cx="-41" cy="2" r="7" fill="${TOP[l.top]}"/><circle cx="41" cy="2" r="7" fill="${TOP[l.top]}"/>` +
        `<rect x="-38" y="-37" width="76" height="74" rx="22" fill="#d5ddec"/><rect x="-38" y="-37" width="76" height="20" rx="10" fill="#e6ecf6"/><rect x="-14" y="-33" width="28" height="6" rx="3" fill="${TOP[l.top]}" opacity="0.8"/>`
      : `<circle r="38" fill="${skin}"/>`;
    const eyes = robot
      ? `<rect x="-29" y="-7" width="58" height="20" rx="10" fill="#0b1838"/><circle cx="-13" cy="3" r="5" fill="#5ff2ff"/><circle cx="13" cy="3" r="5" fill="#5ff2ff"/>`
      : l.glasses === "sun" ? "" :
        `<ellipse cx="-13" cy="4" rx="4.5" ry="5.5" fill="#0b1838"/><ellipse cx="13" cy="4" rx="4.5" ry="5.5" fill="#0b1838"/>` +
        `<circle cx="-11.5" cy="2" r="1.7" fill="#fff"/><circle cx="14.5" cy="2" r="1.7" fill="#fff"/>`;
    const mouth = robot ? `<path d="M-9 22 H9" stroke="#0b1838" stroke-width="3" stroke-linecap="round"/>`
      : l.mouth === "grin" ? `<path d="M-10 16 Q0 30 10 16Z" fill="#7a2230"/>`
      : l.mouth === "o" ? `<ellipse cy="20" rx="4.5" ry="5" fill="#7a2230"/>`
      : `<path d="M-8 18 Q0 25 8 18" fill="none" stroke="#0b1838" stroke-width="3" stroke-linecap="round"/>`;
    const glasses = robot ? "" : l.glasses === "glasses"
      ? `<g fill="none" stroke="#1d2433" stroke-width="2.6"><circle cx="-13" cy="4" r="9.5"/><circle cx="13" cy="4" r="9.5"/><path d="M-3.5 3h7"/></g>`
      : l.glasses === "sun" ? `<g fill="#1d2433"><rect x="-25" y="-4" width="21" height="14" rx="6"/><rect x="4" y="-4" width="21" height="14" rx="6"/></g><path d="M-4 1h8" stroke="#1d2433" stroke-width="3"/>` : "";
    const ro = ribbonOrigin ? `style="transform-origin:${ribbonOrigin}"` : "";
    const hat = l.head === "band"
      ? `<g class="ribbon" ${ro}><path d="M-37 -12 l-26 -9 7 18z" fill="#2f5bff"/></g><path d="M-39 -15 Q0 -28 39 -15 L39 -6 Q0 -19 -39 -6Z" fill="#2f5bff"/>`
      : l.head === "cap" ? `<path d="M-39 -9 Q-38 -48 0 -48 Q38 -48 39 -9Z" fill="${TOP[l.top]}"/><path d="M12 -13 Q44 -18 60 -7 Q42 -2 12 -7Z" fill="${TOP[l.top]}"/><path d="M-39 -9 Q0 -16 39 -9" stroke="#fff" stroke-opacity="0.5" stroke-width="2" fill="none"/>` : "";
    const helmet = th === "astro"
      ? `<circle r="53" fill="#bfe3ff" fill-opacity="0.2" stroke="#f4f7fc" stroke-width="7"/><circle r="53" fill="none" stroke="#c6d0e2" stroke-width="1.5"/>` +
        `<path d="M-32 -30 Q-12 -46 12 -45" stroke="#fff" stroke-opacity="0.75" stroke-width="5" fill="none" stroke-linecap="round"/><rect x="48" y="-10" width="10" height="20" rx="4" fill="${TOP[l.top]}"/>`
      : "";
    return pre + back + face + front + eyes + mouth +
      (robot ? "" : `<ellipse cx="-23" cy="15" rx="6" ry="3.5" fill="#ff5d6c" opacity="0.35"/><ellipse cx="23" cy="15" rx="6" ry="3.5" fill="#ff5d6c" opacity="0.35"/>`) +
      glasses + (robot || hood ? "" : hat) + post + helmet;
  }

  // ---------- 人设的服装和配件 ----------
  // 跑步全身像（viewBox 和追光仔一致）：behind 压在身体后面，torso 盖在跑衣上，hand 跟着前侧手臂摆；
  // 会飘的披帛、翅膀带 ribbon 类，复用 journey.css 里发带的飘动动画
  function runDress(l) {
    const top = TOP[l.top];
    const flutter = (o, body) => `<g class="ribbon" style="transform-origin:${o}">${body}</g>`;
    switch (l.theme) {
      case "chip": return { suit: PASTEL[l.top], torso: `<rect x="78" y="138" width="44" height="6" fill="${top}"/><path d="M100 96 V112" stroke="#d3dbe8" stroke-width="2"/>`,
        hand: `<circle cx="70" cy="140" r="14" fill="#a9b9f5" stroke="#eef2f8" stroke-width="3"/><path d="M60 140 H80 M70 130 V150 M63 133 L77 147" stroke="#e7ecff" stroke-width="1.2"/><path d="M62 134 Q70 128 78 134" stroke="#ffc65a" stroke-width="2" fill="none"/>` };
      case "coder": return { bib: false, behind: `<rect x="60" y="100" width="22" height="38" rx="6" fill="#3a4160"/><rect x="63" y="120" width="16" height="10" rx="3" fill="#2b3150"/>`,
        torso: `<path d="M88 98 L116 146" stroke="#3a4160" stroke-width="5"/><path d="M93 97 L100 114 L107 97" fill="none" stroke="#2f5bff" stroke-width="2.5"/>` +
          `<rect x="90" y="114" width="20" height="24" rx="3" fill="#fff"/><rect x="90" y="114" width="20" height="7" rx="3" fill="#2f5bff"/><circle cx="100" cy="128" r="4" fill="#c9d3e6"/>` };
      case "doctor": return { bib: false, torso: `<path d="M76 104 Q76 96 86 96 H94 L97 148 H78Z M124 104 Q124 96 114 96 H106 L103 148 H122Z" fill="#fff" stroke="#dfe5ef" stroke-width="1.5"/>` +
          `<path d="M92 97 Q86 118 96 126 M108 97 Q114 118 104 126" fill="none" stroke="#5b6680" stroke-width="2.5"/><circle cx="100" cy="128" r="5" fill="#8b95ad" stroke="#5b6680" stroke-width="2"/>` };
      case "student": return { behind: `<rect x="60" y="98" width="26" height="42" rx="9" fill="#ffc65a"/><rect x="63" y="118" width="20" height="13" rx="4" fill="#e8a43a"/>`,
        torso: `<path d="M86 98 Q82 120 85 142" stroke="#e8a43a" stroke-width="5" fill="none"/>` };
      case "astro": return { bib: false, suit: "#f4f7fc", behind: `<rect x="60" y="98" width="22" height="46" rx="7" fill="#dfe5ef"/>`,
        torso: `<rect x="78" y="100" width="44" height="6" fill="${top}"/><rect x="88" y="114" width="24" height="16" rx="3" fill="#26304a"/><circle cx="94" cy="122" r="2.5" fill="#ff7a3d"/><circle cx="100" cy="122" r="2.5" fill="#5ff2ff"/><circle cx="106" cy="122" r="2.5" fill="#ffc65a"/>` };
      case "hanfu": return { bib: false, behind: flutter("88px 102px", `<path d="M88 100 Q52 94 26 122 Q48 114 58 130 Q64 110 90 110Z" fill="#ffd3e6" stroke="#fff" stroke-width="1.5" opacity="0.95"/>`),
        torso: `<path d="M86 96 L108 132 M114 96 L99 118" stroke="#fff" stroke-width="5"/><rect x="78" y="130" width="44" height="7" fill="#ffc65a"/>` };
      case "robot": return { bib: false, suit: "#b8c3d9", limb: "#c9d3e6", torso: `<circle cx="100" cy="122" r="9" fill="${top}"/><circle cx="100" cy="122" r="4" fill="#fff" opacity="0.7"/><circle cx="84" cy="104" r="2" fill="#8b95ad"/><circle cx="116" cy="104" r="2" fill="#8b95ad"/>` };
      case "sprite": return { behind: flutter("92px 108px", `<path d="M92 108 Q40 40 18 84 Q26 118 92 118Z" fill="#ffe7a3" stroke="#fff6d6" stroke-width="2.5" opacity="0.88"/><path d="M92 116 Q40 122 40 156 Q70 152 92 122Z" fill="#ffd36b" stroke="#fff6d6" stroke-width="2.5" opacity="0.85"/>`) };
      default: return {};
    }
  }
  // 头像半身（120×120）
  function bustDress(l) {
    const top = TOP[l.top];
    switch (l.theme) {
      case "chip": return { suit: PASTEL[l.top], over: `<path d="M44 89 Q60 96 76 89" stroke="${top}" stroke-width="4" fill="none"/><circle cx="98" cy="104" r="13" fill="#a9b9f5" stroke="#eef2f8" stroke-width="3"/><path d="M89 104 H107 M98 95 V113" stroke="#e7ecff" stroke-width="1.2"/>` };
      case "coder": return { bib: false, over: `<path d="M52 88 L60 100 L68 88" fill="none" stroke="#2f5bff" stroke-width="2.5"/><rect x="51" y="100" width="18" height="18" rx="3" fill="#fff"/><rect x="51" y="100" width="18" height="6" rx="3" fill="#2f5bff"/>` };
      case "doctor": return { bib: false, suit: "#fff", over: `<path d="M48 87 L60 110 L72 87Z" fill="${top}"/><path d="M50 90 Q44 108 56 114 M70 90 Q76 108 64 114" fill="none" stroke="#5b6680" stroke-width="2.5"/><circle cx="60" cy="115" r="4" fill="#8b95ad"/>` };
      case "student": return { over: `<path d="M38 96 Q36 108 37 120 M82 96 Q84 108 83 120" stroke="#ffc65a" stroke-width="6" fill="none"/>` };
      case "astro": return { bib: false, suit: "#f4f7fc", over: `<rect x="47" y="100" width="26" height="14" rx="3" fill="#26304a"/><circle cx="54" cy="107" r="2.5" fill="#ff7a3d"/><circle cx="60" cy="107" r="2.5" fill="#5ff2ff"/><circle cx="66" cy="107" r="2.5" fill="#ffc65a"/><rect x="30" y="100" width="10" height="6" fill="${top}"/>` };
      case "hanfu": return { bib: false, over: `<path d="M46 88 L68 120 M74 88 L58 108" stroke="#fff" stroke-width="5"/>`, behind: `<path d="M18 120 Q14 96 34 92 L40 120Z M102 120 Q106 96 86 92 L80 120Z" fill="#ffd3e6"/>` };
      case "robot": return { bib: false, suit: "#b8c3d9", over: `<circle cx="60" cy="106" r="8" fill="${top}"/><circle cx="60" cy="106" r="3.5" fill="#fff" opacity="0.7"/>` };
      case "sprite": return { behind: `<path d="M40 96 Q6 70 8 104 Q20 116 40 108Z M80 96 Q114 70 112 104 Q100 116 80 108Z" fill="#ffe7a3" opacity="0.85"/>` };
      default: return {};
    }
  }

  // 头像（方形，配合圆形裁切显示）
  function svg(look) {
    const l = normalize(look), d = bustDress(l), body = d.suit || TOP[l.top];
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><defs><linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#1c3a86"/><stop offset="1" stop-color="#0b1838"/></linearGradient></defs>` +
      `<rect width="120" height="120" fill="url(#bg)"/><circle cx="96" cy="22" r="26" fill="#ffc65a" opacity="0.35"/>` + (d.behind || "") +
      `<path d="M22 120 Q24 88 60 86 Q96 88 98 120Z" fill="${body}"/>` + (d.over || "") +
      (d.bib === false ? "" : `<rect x="47" y="98" width="26" height="16" rx="3" fill="#fff"/><text x="60" y="111" text-anchor="middle" font-size="11" font-weight="700" font-family="Arial" fill="#0b1838">42</text>`) +
      `<g transform="translate(60 54) scale(0.82)">${head(l)}</g></svg>`;
  }
  const dataURL = (look) => "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg(look));

  // 长卷里跑步的全身形象：viewBox、脚底位置和追光仔一致；arm/leg/shoe/ribbon 的动画写在 journey.css
  let clipId = 0;
  function runner(src) {
    const isPhoto = src && src.photo;
    const l = normalize(isPhoto ? null : src), d = isPhoto ? {} : runDress(l);
    const top = d.suit || TOP[l.top], skin = d.limb || (isPhoto ? SKIN.light : SKIN[l.skin]);
    const id = "jrClip" + (++clipId);
    const headPart = isPhoto
      ? `<clipPath id="${id}"><circle cx="100" cy="60" r="40"/></clipPath><circle cx="100" cy="60" r="43" fill="#fff"/>` +
        `<image href="${src.photo}" x="60" y="20" width="80" height="80" preserveAspectRatio="xMidYMid slice" clip-path="url(#${id})"/>` +
        `<g class="ribbon" style="transform-origin:62px 46px"><path d="M62 44 l-24 -8 6 16z" fill="#2f5bff"/></g><path d="M58 50 Q100 30 142 50 L142 58 Q100 40 58 58Z" fill="#2f5bff"/>`
      : `<g transform="translate(100 60)">${head(l, "63px 48px")}</g>`;
    const limb = (p, c) => `<path d="${p}" fill="none" stroke="${c}" stroke-width="10" stroke-linecap="round"/>`;
    const shoe = (x, c) => `<ellipse cx="${x}" cy="182" rx="13" ry="7" fill="${c}"/><path d="M${x - 9} 184 H${x + 9}" stroke="#fff" stroke-width="2" stroke-linecap="round"/>`;
    return '<svg class="jr-runner" viewBox="-20 -20 240 230" aria-hidden="true">' +
      '<ellipse cx="100" cy="192" rx="38" ry="7" fill="#000" opacity="0.22"/><g class="lean"><g class="bob">' +
      (d.behind || "") +
      // 后侧手脚颜色深一点，压在身体后面
      `<g class="pl2">${limb("M106 146 L106 178", "#3a4160")}${shoe(110, "#e8642c")}</g>` +
      `<g class="pa2">${limb("M114 108 L128 132", skin)}</g>` +
      `<path d="M76 104 Q76 96 86 96 H114 Q124 96 124 104 L122 148 H78Z" fill="${top}"/>` + (d.torso || "") +
      (d.bib === false ? "" : `<rect x="86" y="112" width="28" height="20" rx="3" fill="#fff"/><text x="100" y="127" text-anchor="middle" font-size="13" font-weight="700" font-family="Arial" fill="#0b1838">42</text>`) +
      `<g class="pl1">${limb("M94 146 L94 178", "#4a5378")}${shoe(98, "#ff7a3d")}</g>` +
      headPart +
      `<g class="pa1">${limb("M86 108 L72 132", skin)}${d.hand || ""}</g>` +
      '</g></g></svg>';
  }

  window.GGM_AVATAR = { QUIZ, DEFAULT, THEMES, normalize, fromText, generate, svg, dataURL, runner };
})();
