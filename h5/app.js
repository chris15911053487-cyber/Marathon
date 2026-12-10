(function () {
  "use strict";

  const D = window.GGM_DATA;
  const STORE_KEY = "ggm-proto-v0";
  const $ = (id) => document.getElementById(id);

  const points = D.points.map((p, i) => ({ ...p, idx: i }));
  const GLYPHS = ["光", "芯", "屏", "端", "网"];
  const fmtKm = (km) => (Math.round(km * 10) / 10).toFixed(1);

  // ---------- 状态（原型阶段存在本机浏览器里） ----------
  const sampleRecords = () => D.records.map((r, i) => ({ ...r, id: "sample" + i, sample: true }));
  // avatar：头像图片（照片处理结果或 look 画出的 SVG）；look：描述生成/做题得到的外观参数；runAsMe：长卷里用自己的形象跑
  // persona：描述生成时选定的角色 { name, bio }
  const freshState = () => ({ card: null, nickname: "跑者", avatar: null, look: null, persona: null, runAsMe: true, checked: {}, records: sampleRecords() });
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
  // 带标题的分区：回顾面板、产业页、文创页共用
  const section = (id, title, sub, children) => el("section", { class: "hx-section", id }, [
    el("div", { class: "hx-head" }, [el("h2", { class: "section-h", text: title }), sub ? el("span", { class: "hx-sub", text: sub }) : null].filter(Boolean)),
    ...children,
  ]);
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
  // 文创不占 Tab，是「我的」下面的二级页
  function switchTab(name) {
    const tab = name === "merch" || name === "leisure" ? "me" : name; // 文创、吃喝玩乐是「我的」下面的二级页
    document.querySelectorAll(".view").forEach((v) => (v.hidden = v.dataset.view !== name));
    document.querySelectorAll(".tab").forEach((t) => t.classList.toggle("is-active", t.dataset.tab === tab));
    if (!$("sheet").hidden) closeSheet();
    if (!$("merchSheet").hidden) closeMerch();
    if (!$("industrySheet").hidden) closeCompany();
    if (name === "me") renderMe();
    if (name === "merch") renderMerch();
    if (name === "industry") renderIndustry();
    if (name === "leisure") initLeisure();
  }
  $("tabbar").addEventListener("click", (e) => {
    const b = e.target.closest(".tab");
    if (b) switchTab(b.dataset.tab);
  });

  // ---------- 产业地图页：journey.js 画长卷；大事记不上地图，只在回顾面板里；休闲指南挪到「我的 · 生活」，地图上不翻面 ----------
  let journey = null;
  function initJourney() {
    journey = window.GGM_JOURNEY.mount($("journey"), {
      data: D,
      isChecked: (id) => !!state.checked[id],
      onCheckIn: checkIn,
      onDetail: openPoint,
      onAsk: (q) => { switchTab("chat"); ask(q); },
      progress: () => `${checkedCount()}/${points.length} 已点亮`,
      bottomInset: 84, // 悬浮 Tab 栏的高度
      runner: () => state.look ? window.GGM_AVATAR.runner(state.look) : state.avatar ? window.GGM_AVATAR.runner({ photo: state.avatar }) : null,
      runAsMe: () => state.runAsMe !== false,
      setRunAsMe: (v) => { state.runAsMe = v; save(); },
      avatarURL: () => state.avatar,
      frontName: "产业地图",
      timeline: false,
      leisure: false,
    });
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

  function renderRoute() {
    renderHero();
    if (journey) journey.refresh();
  }

  // ---------- 点位详情 ----------
  function openPoint(id) {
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
      coOf(p) ? el("div", { class: "block" }, [
        el("p", { class: "block-h", text: "这一站的地标" }),
        el("p", { class: "company-name", text: coOf(p).name }),
        el("p", { text: coOf(p).intro }),
        el("div", { class: "tags" }, [el("button", {
          type: "button", class: "chip chip-go", text: "在产业页看 →", onclick: () => { closeSheet(); openIndustry("co", { company: p.co }); },
        })]),
      ]) : null,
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
  }
  document.addEventListener("keydown", (e) => {
    if (e.key !== "Escape") return;
    if (!$("genLayer").hidden) closeGen();
    else if (!$("sheet").hidden) closeSheet();
    else if (!$("merchSheet").hidden) closeMerch();
    else if (!$("industrySheet").hidden) closeCompany();
    else if (!$("historyPanel").hidden) closeHistory();
  });

  function checkIn(id) {
    if (state.checked[id]) return;
    // 原型直接打卡；正式版校验定位是否在点位范围内
    state.checked[id] = new Date().toISOString();
    save();
    const p = points.find((x) => x.id === id);
    celebrate(p);
    renderRoute();
    if (!$("sheet").hidden) openPoint(id);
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

  // ---------- 回顾面板（长卷页里）：本届、历届、追光五十年、报道、展望 ----------
  const H = D.history;
  const goStation = (id) => { closeHistory(); switchTab("route"); journey.goTo(id); };
  // 大事记对应的地图站点：只有这一年的内容里真的提到了站点的地标或企业才算（本届开跑那条指向起点），不按年份硬凑
  const stationWords = (q) => [q.role ? null : q.tag, ...(coOf(q) ? [coOf(q).name, ...coOf(q).keys] : [])].filter(Boolean);
  const stationOf = (x) => (x.point && points.find((q) => q.id === x.point)) || points.find((q) => stationWords(q).some((w) => x.t.includes(w)));
  function renderHistory() {
    const cur = H.editions.find((e) => e.current) || H.editions[0];
    const past = H.editions.filter((e) => !e.current);
    const decades = [...new Set(H.timeline.map((x) => Math.floor(x.y / 10) * 10))];
    const tlList = el("ol", { class: "tl" });
    const fillTimeline = (dec) => tlList.replaceChildren(...H.timeline.filter((x) => dec == null || Math.floor(x.y / 10) * 10 === dec).map((x) => {
      const p = stationOf(x);
      return el("li", { class: "tl-item" + (x.race ? " is-race" : ""), "data-year": String(x.y) }, [
        el("span", { class: "tl-year", text: String(x.y) }),
        el("div", { class: "tl-body" }, [
          el("p", { text: x.t }),
          x.img ? el("img", { src: `assets/journey/history/${x.img}.jpg`, alt: `${x.y} 年历史照片`, loading: "lazy" }) : null,
          p ? el("button", { type: "button", class: "tl-go", text: `在产业地图上看「${p.tag}」 →`, onclick: () => goStation(p.id) }) : null,
        ].filter(Boolean)),
      ]);
    }));
    fillTimeline(null);
    const filters = el("div", { class: "chips tl-filter" }, [null, ...decades].map((d) => el("button", {
      type: "button", class: "chip" + (d == null ? " is-on" : ""), text: d == null ? "全部" : `${String(d).slice(2)} 年代`,
      onclick: (e) => { filters.querySelectorAll(".chip").forEach((c) => c.classList.toggle("is-on", c === e.currentTarget)); fillTimeline(d); },
    })));

    $("historyBody").replaceChildren(
      el("div", { class: "hx-hero" }, [
        el("p", { class: "eyebrow", text: "本届 · " + cur.theme }),
        el("h2", { class: "hx-title", text: cur.name }),
        el("p", { class: "hx-meta", text: `${cur.date} · ${cur.runners}参赛` }),
        el("p", { class: "hx-meta", text: cur.route }),
        el("p", { class: "hx-note", text: cur.note }),
        el("button", { type: "button", class: "btn btn-primary btn-sm", text: "在产业地图上从头跑一遍", onclick: () => goStation("start") }),
      ]),
      section("hx-editions", "历届赛事", null, [
        ...past.map((e) => el("div", { class: "hx-card" }, [el("b", { text: e.name }), el("span", { text: [e.date, e.runners, e.theme].filter(Boolean).join(" · ") })])),
        el("div", { class: "hx-empty" }, [
          el("b", { text: "往届资料待补充" }),
          el("span", { text: "历届的年份、参赛人数、主题、冠军成绩、精彩照片和报道，由主办方提供后在这里展示。" }),
        ]),
      ]),
      section("hx-timeline", "追光五十年", "1976 — 2026", [
        filters, tlList,
        el("p", { class: "hint", text: "资料来源：《追光 50 年》长卷" }),
      ]),
      section("hx-news", "新闻报道", null, [
        el("button", { type: "button", class: "hx-card hx-link", onclick: () => { closeHistory(); openIndustry("news"); } }, [
          el("b", { text: "全部新闻和产业快讯在「产业」页 →" }),
        ]),
        ...H.news.map((n) => el("a", { class: "hx-news", href: n.url, target: "_blank", rel: "noopener" }, [
          el("span", { class: "hx-src", text: `${n.source} · ${n.date}` }),
          el("b", { text: n.title }),
          el("span", { text: n.summary }),
        ])),
        el("div", { class: "hx-empty" }, [
          el("b", { text: "赛事实时报道" }),
          el("span", { text: "比赛当天在这里滚动更新现场图文，需接入主办方新闻源。" }),
        ]),
      ]),
      el("button", { type: "button", class: "hx-card hx-link", onclick: () => { closeHistory(); switchTab("merch"); } }, [
        el("b", { text: "看「追光五十年」纪念文创 →" }),
        el("span", { text: "绘本、宣纸卷轴、徽章、帆布袋，还能用你的形象定制" }),
      ]),
      section("hx-next", "展望", null, [
        el("div", { class: "hx-card hx-next" }, [
          el("b", { text: "下一届光谷马拉松" }),
          el("span", { text: "时间和线路公布后，会在这里第一时间提醒你。" }),
          el("button", { type: "button", class: "btn btn-ghost btn-sm", text: "开赛提醒我", onclick: () => toast("已记下，下一届公布后提醒你（演示）") }),
        ]),
      ]),
    );
  }
  // year：滚到时间轴里那一年（时间轴被年代筛选过时先切回「全部」）
  function openHistory(sectionId, year) {
    switchTab("route");
    $("historyPanel").hidden = false;
    $("view-route").classList.add("has-history");
    const yearSel = `#historyBody .tl-item[data-year="${year}"]`;
    if (year && !document.querySelector(yearSel)) document.querySelector("#historyBody .tl-filter .chip").click();
    const t = (year && document.querySelector(yearSel)) || (sectionId && $(sectionId));
    if (t) requestAnimationFrame(() => t.scrollIntoView({ behavior: "smooth", block: "start" }));
    else $("historyBody").scrollTop = 0;
  }
  function closeHistory() {
    $("historyPanel").hidden = true;
    $("view-route").classList.remove("has-history");
  }
  $("historyOpen").addEventListener("click", () => { if (!$("sheet").hidden) closeSheet(); openHistory(); });
  $("historyClose").addEventListener("click", closeHistory);

  // ---------- 文创（第三板块）：产品网格、详情弹层、用我的形象定制 ----------
  const M = D.merch;
  const SCROLL_IMG = "assets/merch/scroll.jpg", SCROLL_RATIO = 5901 / 600; // 长卷压缩横条的宽高比
  const glyphLit = (g) => points.some((p) => p.glyph === g && state.checked[p.id]);
  const avatarImg = (cls) => state.avatar ? el("img", { class: cls, src: state.avatar, alt: "我的形象" }) : null;
  // 效果图：用 CSS/SVG 拼，不画写实照片。opt.big 用于详情弹层，opt.me 叠上用户形象
  const MOCKS = {
    // 绘本：长卷切成几页，折起来是手风琴，点一下展开
    book(opt) {
      const n = opt.big ? 8 : 6, h = opt.big ? 150 : 84, w = Math.round(h * SCROLL_RATIO / n);
      const book = el("div", { class: "mk-book", style: `--h:${h}px;--w:${w}px` }, Array.from({ length: n }, (_, i) =>
        el("span", { class: "mk-page", style: `background-image:url(${SCROLL_IMG});background-size:auto ${h}px;background-position:${-i * w}px 0` })));
      if (opt.big) {
        const wrap = el("div", { class: "mk-book-wrap" }, [book]);
        const btn = el("button", { type: "button", class: "btn btn-ghost btn-sm", text: "展开绘本", onclick: () => {
          const open = book.classList.toggle("is-open");
          btn.textContent = open ? "折起来" : "展开绘本";
          if (!open) wrap.scrollLeft = 0;
        } });
        return el("div", { class: "mk-stage" }, [wrap, btn]);
      }
      return book;
    },
    // 卷轴：两端木轴，中间长卷横向展开
    scroll(opt) {
      const sc = el("div", { class: "mk-scroll" + (opt.big ? " is-big" : "") }, [
        el("span", { class: "mk-rod" }),
        el("span", { class: "mk-paper", style: `background-image:url(${SCROLL_IMG})` }),
        el("span", { class: "mk-rod" }),
      ]);
      if (opt.big) {
        const btn = el("button", { type: "button", class: "btn btn-ghost btn-sm", text: "展开卷轴", onclick: () => {
          const open = sc.classList.toggle("is-open");
          btn.textContent = open ? "卷起来" : "展开卷轴";
        } });
        return el("div", { class: "mk-stage" }, [sc, btn]);
      }
      return sc;
    },
    // 徽章：追光仔 + 「光芯屏端网」，已打卡点亮的字高亮
    badge(opt) {
      if (opt.me) return el("div", { class: "mk-badges is-me" }, [
        el("span", { class: "mk-badge is-lit mk-badge-me" }, [avatarImg("mk-me-img") || "?", el("i", { text: "追光五十年" })]),
        el("span", { class: "mk-me-name", text: state.nickname }),
      ]);
      const glyphs = opt.big ? GLYPHS : GLYPHS.slice(0, 3);
      return el("div", { class: "mk-badges" }, [
        el("span", { class: "mk-badge is-lit mk-badge-mascot" }, [window.GGM_MASCOT.html("cheer", opt.big ? 56 : 40)]),
        ...glyphs.map((g) => el("span", { class: "mk-badge" + (glyphLit(g) ? " is-lit" : ""), text: g, title: glyphLit(g) ? "已点亮" : "打卡后点亮" })),
      ]);
    },
    // 帆布袋：印长卷局部，定制时印用户形象和昵称
    bag(opt) {
      const print = opt.me
        ? el("span", { class: "mk-print is-me" }, [avatarImg("mk-me-img"), el("b", { text: state.nickname }), el("small", { text: "追光五十年 · 42.195" })])
        : el("span", { class: "mk-print", style: `background-image:url(${SCROLL_IMG})` });
      return el("div", { class: "mk-bag" }, [el("span", { class: "mk-handle" }), el("span", { class: "mk-tote" }, [print])]);
    },
    // 跑者卡：复用启动页 .nfc-card 的样式
    card(opt) {
      return el("div", { class: "nfc-card mk-card" }, [
        el("div", { class: "nfc-card-top" }, [el("span", { class: "nfc-logo", text: "GGM" }), opt.me ? avatarImg("mk-card-me") : null].filter(Boolean)),
        el("div", { class: "nfc-card-km" }, ["42.195", el("small", { text: "KM" })]),
        el("div", { class: "nfc-card-foot", text: opt.me ? `${state.nickname} · ${state.card || "GGM-2026-0000"}` : "OPTICS VALLEY MARATHON · 1976–2026" }),
      ]);
    },
  };
  const mockOf = (m, opt) => m.photo ? el("img", { class: "mk-photo", src: m.photo, alt: m.name }) : MOCKS[m.mock](opt || {});
  const mockTag = (m) => el("span", { class: "mx-tag", text: m.photo ? "实拍" : m.real ? "效果图" : "示意" });

  const CUSTOM = M.items.filter((m) => m.custom);
  let customPick = "card";
  function renderMerch() {
    $("merchBody").replaceChildren(
      el("div", { class: "mx-hero" }, [
        el("p", { class: "eyebrow", text: "2026 光谷马拉松 · 纪念文创" }),
        el("h1", { class: "mx-title" }, ["追光五十年", el("br"), "纪念文创"]),
        el("p", { class: "mx-slogan", text: `「${M.slogan}」` }),
        el("span", { class: "mx-hero-strip", style: `background-image:url(${SCROLL_IMG})` }),
      ]),
      el("div", { class: "mx-grid" }, M.items.map((m) => el("button", { type: "button", class: "mx-card mx-is-" + m.id, onclick: () => openMerch(m.id) }, [
        el("span", { class: "mx-art" }, [mockOf(m), mockTag(m)]),
        el("span", { class: "mx-info" }, [
          el("span", { class: "mx-size", text: m.size }),
          el("b", { text: m.name }),
          el("span", { class: "mx-text", text: m.text }),
        ]),
      ]))),
      section("mx-custom", "用我的形象定制", null, [renderCustom()]),
      section("mx-where", "在哪里买", null, [
        el("ul", { class: "mx-where" }, M.where.map(([k, v]) => el("li", null, [el("b", { text: k }), el("span", { text: v })]))),
        el("button", { type: "button", class: "btn btn-primary btn-block", text: "进入线上商城", onclick: () => toast("线上商城链接待主办方提供（演示）") }),
      ]),
      el("p", { class: "hint", text: M.source }),
    );
  }
  function renderCustom() {
    const box = el("div", { class: "mx-custom" });
    const fill = () => {
      const m = CUSTOM.find((x) => x.id === customPick) || CUSTOM[0];
      box.replaceChildren(
        el("div", { class: "chips mx-pick" }, CUSTOM.map((x) => el("button", {
          type: "button", class: "chip" + (x.id === m.id ? " is-on" : ""), text: x.name, onclick: () => { customPick = x.id; fill(); },
        }))),
        el("div", { class: "mx-preview" }, [MOCKS[m.mock]({ me: true, big: true }), el("span", { class: "mx-tag", text: "效果图" })]),
        state.avatar
          ? el("div", { class: "mx-custom-foot" }, [
            el("p", { class: "hint", text: state.persona ? `印上「${state.persona.name}」，昵称和卡号随「我的」页实时更新。` : "昵称、卡号和形象随「我的」页实时更新。" }),
            el("button", { type: "button", class: "btn btn-primary btn-sm", text: "生成同款效果图", onclick: () => toast("已生成效果图（演示）；正式版在这里接定制下单") }),
          ])
          : el("div", { class: "mx-custom-foot" }, [
            el("p", { class: "hint", text: "还没有你的形象。说出你的想法，追光仔帮你画一个专属角色，再印到文创上。" }),
            el("button", { type: "button", class: "btn btn-primary btn-sm", text: "去生成我的角色", onclick: () => goGenerate("") }),
          ]),
      );
    };
    fill();
    return box;
  }
  function openMerch(id) {
    const m = M.items.find((x) => x.id === id);
    if (!m) return;
    $("merchSheetBody").replaceChildren(
      el("div", { class: "sheet-head", "data-glyph": "光" }, [
        el("div", null, [
          el("p", { class: "eyebrow", text: "追光五十年 · 纪念文创" }),
          el("h2", { class: "sheet-title", id: "merchTitle", text: m.name }),
        ]),
        el("button", { class: "sheet-close", type: "button", "aria-label": "关闭", text: "✕", onclick: closeMerch }),
      ]),
      el("div", { class: "mx-sheet-art" }, [mockOf(m, { big: true }), mockTag(m)]),
      el("div", { class: "tags" }, [el("span", { class: "tag", text: "规格 " + m.size }), el("span", { class: "tag", text: m.real ? "来源：长江日报报道" : "示意，非报道中的售卖品" })]),
      el("div", { class: "block" }, [el("p", { class: "block-h", text: "介绍" }), el("p", { text: m.text + m.detail })]),
      el("div", { class: "block" }, [
        el("p", { class: "block-h", text: "购买渠道" }),
        el("ul", { class: "mx-where" }, M.where.map(([k, v]) => el("li", null, [el("b", { text: k }), el("span", { text: v })]))),
      ]),
      m.custom ? el("button", { type: "button", class: "btn btn-primary", text: "用我的形象定制", onclick: () => {
        customPick = m.id; closeMerch(); renderMerch();
        requestAnimationFrame(() => $("mx-custom").scrollIntoView({ behavior: "smooth", block: "start" }));
      } }) : null,
    );
    $("merchSheet").hidden = false;
    $("merchSheet").scrollTop = 0;
  }
  function closeMerch() { $("merchSheet").hidden = true; }
  function openMerchTab(id) {
    switchTab("merch");
    if (id) openMerch(id);
  }

  $("merchEntry").addEventListener("click", () => switchTab("merch"));
  $("merchBack").addEventListener("click", () => switchTab("me"));

  // ---------- 产业（第三板块）：企业、政策发布、新闻报道 ----------
  const IN = D.industry;
  const catOf = (c) => IN.cats.find((x) => x.id === c.cat);
  // 站点的地标就是这家企业（data.js 的 points[].co），没有就是 null
  const coOf = (p) => (p.co && IN.companies.find((c) => c.id === p.co)) || null;
  // 大事记里提到这家企业的条目
  const coMilestones = (c) => H.timeline.filter((x) => c.keys.some((k) => x.t.includes(k)));
  // 产业快讯：大事记里最近两年的产业条目，按分号拆成一条条
  const industryNews = () => H.timeline.filter((x) => x.y >= 2025 && !x.race).flatMap((x) => x.t.split("；").map((t) => ({ y: x.y, t })));
  // 企业动态：沿途站点的示例企业动态
  const companyNews = () => points.filter((p) => p.company && p.news).flatMap((p) => p.news.map((n) => ({ ...n, who: p.company.name.replace(/^示例企业：/, "") })))
    .sort((a, b) => b.date.localeCompare(a.date));
  let inSeg = "co", inCat = null, inQuery = "";
  $("inSeg").addEventListener("click", (e) => {
    const b = e.target.closest(".in-seg-btn");
    if (b) { inSeg = b.dataset.seg; renderIndustry(); $("industryBody").scrollTop = 0; }
  });
  function renderIndustry() {
    document.querySelectorAll(".in-seg-btn").forEach((b) => { const on = b.dataset.seg === inSeg; b.classList.toggle("is-on", on); b.setAttribute("aria-selected", String(on)); });
    $("industryBody").replaceChildren(...(inSeg === "policy" ? renderPolicies() : inSeg === "news" ? renderNews() : renderCompanies()));
  }
  function renderCompanies() {
    const list = el("div", { class: "co-list" });
    const fill = () => {
      const q = inQuery.trim();
      const hits = IN.companies.filter((c) => (!inCat || c.cat === inCat) && (!q || (c.name + c.intro + catOf(c).name).includes(q)));
      list.replaceChildren(...(hits.length ? hits.map((c) => el("button", { type: "button", class: "co-card", onclick: () => openCompany(c.id) }, [
        el("span", { class: "co-glyph", text: catOf(c).glyph }),
        el("span", { class: "co-main" }, [el("span", { class: "co-cat", text: catOf(c).name }), el("b", { text: c.name }), el("span", { text: c.intro })]),
      ])) : [el("div", { class: "hx-empty" }, [el("b", { text: "没有找到" }), el("span", { text: "目前只收录了部分企业，完整名录接入后可搜索光谷全部企业。" })])]));
    };
    const search = el("input", { class: "in-search", type: "search", placeholder: "搜索企业、产业", value: inQuery, "aria-label": "搜索企业" });
    search.addEventListener("input", () => { inQuery = search.value; fill(); });
    const cats = el("div", { class: "chips" }, [null, ...IN.cats].map((c) => el("button", {
      type: "button", class: "chip" + ((c ? c.id : null) === inCat ? " is-on" : ""), text: c ? c.name : "全部",
      onclick: (e) => { inCat = c ? c.id : null; cats.querySelectorAll(".chip").forEach((x) => x.classList.toggle("is-on", x === e.currentTarget)); fill(); },
    })));
    fill();
    return [
      el("div", { class: "in-hero" }, [
        el("p", { class: "eyebrow", text: "光 · 芯 · 屏 · 端 · 网" }),
        el("b", { text: "从一根光纤，到万亿级产业集群" }),
        el("span", { text: "2025 年湖北光电子信息产业规模达 1.13 万亿元；武汉集成电路产业规模首次突破千亿元。" }),
      ]),
      search, cats, list,
      el("div", { class: "hx-empty" }, [
        el("b", { text: "企业入驻与信息更新" }),
        el("span", { text: "光谷企业可在后台提交介绍、动态和招聘信息，审核后在这里展示（正式版接入内容管理后台）。" }),
      ]),
      el("p", { class: "hint", text: IN.source }),
    ];
  }
  function renderPolicies() {
    return [
      el("div", { class: "in-hero" }, [
        el("p", { class: "eyebrow", text: "政策发布" }),
        el("b", { text: "光谷企业政策，一处看全" }),
        el("span", { text: "最新政策、申报通知和解读由发布单位在后台发布，置顶显示并推送提醒。" }),
      ]),
      ...IN.policies.map((x) => el("div", { class: "pol-card" + (x.sample ? " is-sample" : "") }, [
        el("div", { class: "pol-top" }, [
          el("span", { class: "pol-type", text: x.type }),
          el("span", { text: x.sample ? "最新发布" : x.y + " 年" }),
          x.sample ? el("span", { class: "sample-tag", text: "示例" }) : null,
        ].filter(Boolean)),
        el("b", { text: x.title }),
        el("p", { text: x.text }),
        el("div", { class: "pol-actions" }, [
          x.sample
            ? el("button", { type: "button", class: "btn btn-ghost btn-sm", text: "提醒我申报", onclick: () => toast("已设置提醒（演示）") })
            : el("button", { type: "button", class: "btn btn-ghost btn-sm", text: "问问追光仔", onclick: () => { switchTab("chat"); ask(`${x.title}是什么政策？`); } }),
        ]),
      ])),
      el("button", { type: "button", class: "btn btn-primary btn-block", text: "订阅政策提醒", onclick: () => toast("已订阅，有新政策发布时提醒你（演示）") }),
      el("p", { class: "hint", text: "历年政策摘自《追光 50 年》长卷；标「示例」的是最新发布的展示样式。" }),
    ];
  }
  function renderNews() {
    return [
      section("in-race-news", "赛事报道", null, [
        ...H.news.map((n) => el("a", { class: "hx-news", href: n.url, target: "_blank", rel: "noopener" }, [
          el("span", { class: "hx-src", text: `${n.source} · ${n.date}` }),
          el("b", { text: n.title }),
          el("span", { text: n.summary }),
        ])),
        el("div", { class: "hx-empty" }, [
          el("b", { text: "赛事实时报道" }),
          el("span", { text: "比赛当天在这里滚动更新现场图文，需接入主办方新闻源。" }),
        ]),
      ]),
      section("in-flash", "产业快讯", "2025 — 2026", industryNews().map((n) => el("div", { class: "hx-card" }, [
        el("span", { class: "hx-src", text: `${n.y} · 《追光 50 年》长卷` }),
        el("b", { text: n.t }),
      ]))),
      section("in-co-news", "企业动态", null, [
        ...companyNews().map((n) => el("div", { class: "hx-card" }, [
          el("span", { class: "hx-src" }, [`${n.who} · ${n.date}`, " ", el("span", { class: "sample-tag", text: "示例" })]),
          el("b", { text: n.text }),
        ])),
        el("p", { class: "hint", text: "企业动态由企业在后台更新，这里是示例。" }),
      ]),
    ];
  }
  function openCompany(id) {
    const c = IN.companies.find((x) => x.id === id);
    if (!c) return;
    const cat = catOf(c), p = points.find((x) => x.co === c.id), ms = coMilestones(c);
    $("industrySheetBody").replaceChildren(
      el("div", { class: "sheet-head", "data-glyph": cat.glyph }, [
        el("div", null, [
          el("p", { class: "eyebrow", text: "光谷产业 · " + cat.name }),
          el("h2", { class: "sheet-title", id: "industryTitle", text: c.name }),
        ]),
        el("button", { class: "sheet-close", type: "button", "aria-label": "关闭", text: "✕", onclick: closeCompany }),
      ]),
      el("div", { class: "block" }, [el("p", { class: "block-h", text: "介绍" }), el("p", { text: c.intro })]),
      ms.length ? el("div", { class: "block" }, [
        el("p", { class: "block-h", text: "光谷大事记里的它" }),
        ...ms.map((m) => el("div", { class: "year-row" }, [el("span", { class: "year-num", text: String(m.y) }), el("span", { text: m.t })])),
      ]) : null,
      el("div", { class: "hx-empty" }, [
        el("b", { text: "企业动态" }),
        el("span", { text: "由企业在后台更新，正式版显示在这里。" }),
      ]),
      el("p", { class: "hint", text: "介绍为公开信息摘要，待企业确认。" }),
      el("div", { class: "sheet-actions" }, [
        p ? el("button", { type: "button", class: "btn btn-primary", text: `在地图上看「${p.tag}」`, onclick: () => { closeCompany(); switchTab("route"); journey.goTo(p.id); } }) : null,
        el("button", { type: "button", class: "btn btn-ghost", text: "问问追光仔", onclick: () => { closeCompany(); switchTab("chat"); ask(`介绍一下${c.name}`); } }),
      ].filter(Boolean)),
    );
    $("industrySheet").hidden = false;
    $("industrySheet").scrollTop = 0;
  }
  function closeCompany() { $("industrySheet").hidden = true; }
  // 从智能体、地图跳过来：seg 选分页，opt.cat 筛产业，opt.company 打开企业
  function openIndustry(seg, opt) {
    opt = opt || {};
    inSeg = seg || "co";
    if (opt.cat !== undefined) { inCat = opt.cat; inQuery = ""; }
    switchTab("industry");
    $("industryBody").scrollTop = 0;
    if (opt.company) openCompany(opt.company);
  }

  // ---------- 青年活动：武汉青年夜校 ----------
  // ---------- 我的 · 生活：吃喝玩乐（光谷休闲指南，原来在产业地图背面） ----------
  let leisure = null;
  function initLeisure() {
    if (leisure) return;
    leisure = window.GGM_JOURNEY.leisure($("leisure"), {
      data: D,
      onAsk: (q) => { switchTab("chat"); ask(q); },
      bottomInset: 84, // 悬浮 Tab 栏的高度
    });
  }
  function openLeisure(o) {
    switchTab("leisure");
    leisure.show(o);
  }
  $("leisureEntry").addEventListener("click", () => openLeisure());
  $("leisureBack").addEventListener("click", () => switchTab("me"));

  function renderYouth() {
    const Y = D.youth;
    $("youth").replaceChildren(
      el("div", { class: "youth-entry" }, [
        el("div", null, [el("b", { text: Y.name }), el("span", { text: Y.intro })]),
        el("button", { type: "button", class: "btn btn-primary btn-sm", text: "去报名", onclick: () => openYouth() }),
      ]),
      el("div", { class: "youth-courses" }, Y.courses.map((c) => el("button", { type: "button", class: "youth-course", onclick: () => openYouth(c) }, [
        el("i", { text: c.cat }), el("b", { text: c.name }), el("span", { text: c.text }),
      ]))),
      el("p", { class: "hint", text: "课程和报名以「武汉青年夜校」小程序为准。小程序上线后点按钮直接跳转；H5 里先复制小程序链接，到微信里打开。" }),
    );
  }
  // H5 打不开小程序：复制短链，在微信里粘贴就能点开；正式版用 wx.navigateToMiniProgram({ shortLink })
  function openYouth(c) {
    const ok = () => toast(`${c ? "「" + c.name + "」：" : ""}已复制夜校小程序链接，到微信里粘贴打开`);
    const fail = () => toast("正式版点这里直接跳转「武汉青年夜校」小程序（演示）");
    try { navigator.clipboard.writeText(D.youth.link).then(ok, fail); } catch (e) { fail(); }
  }
  function goYouth() {
    switchTab("me");
    requestAnimationFrame(() => $("youth").scrollIntoView({ behavior: "smooth", block: "center" }));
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
    const ps = $("persona");
    ps.hidden = !state.persona;
    if (state.persona) ps.replaceChildren(el("b", { text: state.persona.name }), el("span", { text: state.persona.bio }));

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
      state.look = null;
      state.runAsMe = true;
      if (journey) journey.refresh();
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

  // ---------- 不想上传照片：描述生成 / 做题生成 ----------
  const AV = window.GGM_AVATAR;
  function setLook(look) {
    state.look = AV.normalize(look);
    state.avatar = AV.dataURL(state.look);
    state.runAsMe = true;
    save();
    renderAvatars();
    renderQuiz();
    if (journey) journey.refresh();
    if (!$("view-merch").hidden) renderMerch();
  }
  $("genTabs").addEventListener("click", (e) => {
    const b = e.target.closest(".gen-tab");
    if (!b) return;
    document.querySelectorAll(".gen-tab").forEach((t) => { t.classList.toggle("is-on", t === b); t.setAttribute("aria-selected", String(t === b)); });
    document.querySelectorAll(".gen-pane").forEach((p) => (p.hidden = p.dataset.pane !== b.dataset.gen));
    if (b.dataset.gen === "quiz") renderQuiz();
  });
  function renderQuiz() {
    const cur = AV.normalize(state.look);
    $("quiz").replaceChildren(...AV.QUIZ.map((q) => el("div", { class: "quiz-row" }, [
      el("span", { class: "quiz-q", text: q.q }),
      el("div", { class: "quiz-opts" }, q.opts.map(([v, label]) => el("button", {
        type: "button", class: "quiz-opt" + (state.look && cur[q.key] === v ? " is-on" : ""), text: label,
        onclick: () => setLook({ ...cur, [q.key]: v }), // 保留 theme，只改这一项
      }))),
    ])));
  }
  // ---------- 描述生成角色：说出想法 → 「正在画」→ 4 个候选 → 起名确认 ----------
  const IDEAS = ["我是九峰山的芯片工程师，喜欢夜跑", "想当一名在光谷跑马拉松的宇航员", "穿汉服跑马拉松的女生", "一只爱跑步的光谷机器人", "华科学生，戴眼镜背书包", "追着光跑的小精灵"];
  $("ideas").replaceChildren(...IDEAS.map((t) => el("button", { type: "button", class: "idea", text: t, onclick: () => { $("lookText").value = t; openGen(t); } })));
  $("lookForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const text = $("lookText").value.trim();
    if (!text) { $("lookHint").textContent = "先写一句，或者点上面的示例想法。"; $("lookText").focus(); return; }
    openGen(text);
  });
  // 有大模型时让它按人设列表出 4 个候选（JSON），合法化后用；失败或不够就用本地 generate 补齐
  async function genCandidates(text, seed) {
    const local = AV.generate(text, 4, seed);
    if (!aiReady) await initAI();
    if (!sampleFn) return local;
    try {
      const spec = AV.QUIZ.map((q) => `${q.key}: ${q.opts.map((o) => o[0] + "(" + o[1] + ")").join(" | ")}`).join("\n");
      const themes = AV.THEMES.map((t) => `${t.id}(${t.name})`).join(" | ");
      const res = await sampleFn(`用户想在光谷马拉松小程序里生成一个卡通跑者角色。根据描述给出 4 个不同的候选，输出 JSON 数组，每项是 {"theme","look","name","bio"}，只输出 JSON。\n` +
        `theme 只能取：${themes}，或空串（普通跑者）。第 1 个最贴合描述，其余在人设或外观上有变化。\nlook 只能用这些字段和取值：\n${spec}\n` +
        `name 是角色名，格式「称号 · 昵称」，不超过 10 个字；bio 是一句人设，不超过 16 个字，可结合光谷和马拉松。\n描述：${text}`, { modelTier: "quick", cache: false });
      const m = /\[[\s\S]*\]/.exec(res.text || "");
      const arr = m ? JSON.parse(m[0]) : [];
      const got = (Array.isArray(arr) ? arr : []).slice(0, 4).filter((c) => c && typeof c === "object").map((c, i) => ({
        look: AV.normalize({ ...(c.look || {}), theme: c.theme, seed: seed + i }),
        name: String(c.name || local[i].name).slice(0, 14),
        bio: String(c.bio || local[i].bio).slice(0, 24),
      }));
      return got.concat(local.slice(got.length));
    } catch (e) { return local; }
  }
  let gen = null; // 当前这一轮生成：{ text, seed, list, pick }
  async function openGen(text) {
    gen = { text, seed: Math.floor(Math.random() * 1e9), list: [], pick: -1 };
    $("genPrompt").textContent = "「" + text + "」";
    $("genLayer").hidden = false;
    await drawRound();
  }
  // 「正在画」动画至少播 1.5 秒，和生成并行
  const DRAW_STEPS = ["读懂你的想法…", "挑人设、配颜色…", "落笔画出 4 个候选…"];
  async function drawRound() {
    const round = gen;
    const msg = el("p", { class: "gen-step", text: DRAW_STEPS[0] });
    $("genBody").replaceChildren(el("div", { class: "gen-drawing" }, [
      el("div", { class: "gen-easel" }, [window.GGM_MASCOT.html("point", 92), el("span", { class: "gen-pen" })]),
      el("p", { class: "gen-drawing-t", text: "追光仔正在为你画像…" }),
      msg,
      el("div", { class: "gen-bar" }, [el("i")]),
    ]));
    let k = 0;
    const tick = setInterval(() => { k = Math.min(k + 1, DRAW_STEPS.length - 1); msg.textContent = DRAW_STEPS[k]; }, 520);
    const [list] = await Promise.all([genCandidates(round.text, round.seed), new Promise((r) => setTimeout(r, 1600))]);
    clearInterval(tick);
    if (gen !== round || $("genLayer").hidden) return; // 中途关掉或换了一轮
    round.list = list;
    round.pick = -1;
    renderCands();
  }
  const themeName = (l) => (AV.THEMES.find((t) => t.id === l.theme) || { name: "追光跑者" }).name;
  function renderCands() {
    const go = el("button", { type: "button", class: "btn btn-primary", text: "就它了", disabled: "", onclick: () => renderConfirm() });
    const grid = el("div", { class: "gen-grid" }, gen.list.map((c, i) => el("button", {
      type: "button", class: "gen-cand", "aria-pressed": "false", style: `animation-delay:${i * 90}ms`,
      onclick: (e) => {
        gen.pick = i;
        grid.querySelectorAll(".gen-cand").forEach((b) => { b.classList.toggle("is-on", b === e.currentTarget); b.setAttribute("aria-pressed", String(b === e.currentTarget)); });
        go.disabled = false;
      },
    }, [
      el("img", { src: AV.dataURL(c.look), alt: "" }),
      el("span", { class: "gen-theme", text: themeName(c.look) }),
      el("b", { text: c.name }),
      el("span", { class: "gen-bio", text: c.bio }),
    ])));
    $("genBody").replaceChildren(
      el("p", { class: "gen-tip", text: "挑一个最像你的，下一步可以改名字和人设。" }),
      grid,
      el("div", { class: "gen-actions" }, [
        el("button", { type: "button", class: "btn btn-ghost", text: "换一批", onclick: () => { gen.seed += 4 + Math.floor(Math.random() * 1000); drawRound(); } }),
        go,
      ]),
    );
  }
  function renderConfirm() {
    const c = gen.list[gen.pick];
    const name = el("input", { id: "genName", type: "text", maxlength: "14", value: c.name });
    const bio = el("input", { id: "genBio", type: "text", maxlength: "24", value: c.bio });
    const hero = el("div", { class: "jr-hero is-running" });
    hero.innerHTML = AV.runner(c.look);
    $("genBody").replaceChildren(
      el("div", { class: "gen-confirm" }, [
        el("div", { class: "gen-run" }, [hero, el("span", { class: "gen-road" })]),
        el("div", { class: "field" }, [el("label", { for: "genName", text: "角色名字" }), name]),
        el("div", { class: "field" }, [el("label", { for: "genBio", text: "一句人设" }), bio]),
        el("p", { class: "hint", text: `人设：${themeName(c.look)}。确认后，产业地图里换成你在跑，文创定制预览也会用上这个形象。` }),
      ]),
      el("div", { class: "gen-actions" }, [
        el("button", { type: "button", class: "btn btn-ghost", text: "返回重选", onclick: renderCands }),
        el("button", { type: "button", class: "btn btn-primary", text: "确认，用这个角色", onclick: () => {
          state.persona = { name: name.value.trim() || c.name, bio: bio.value.trim() || c.bio };
          setLook(c.look);
          closeGen();
          renderMe();
          $("lookHint").textContent = `已生成「${state.persona.name}」。去「产业地图」看看你跑起来的样子。`;
          toast("角色已生成：" + state.persona.name);
        } }),
      ]),
    );
  }
  function closeGen() { $("genLayer").hidden = true; gen = null; }
  $("genClose").addEventListener("click", closeGen);
  // 从其他地方（智能体、文创页）跳过来：切到「我的」的描述生成；带了描述就直接开画
  function goGenerate(text) {
    switchTab("me");
    const tab = document.querySelector('.gen-tab[data-gen="text"]');
    if (tab) tab.click();
    $("lookText").value = text || "";
    if (text) openGen(text);
    else requestAnimationFrame(() => { $("lookText").scrollIntoView({ block: "center" }); $("lookText").focus(); });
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
  const CHIPS = ["九峰山实验室是干什么的？", "光谷有哪些芯片企业？", "光谷有什么产业政策？", "有什么新闻报道？", "光谷夜校有什么课？", "帮我生成一个芯片工程师形象", "附近哪里可以打篮球？", "什么是「追光五十年」？", "有什么纪念文创？", "帮我分析一下我的成绩", "全马跑进 4 小时要什么配速？", "第一次跑全马怎么准备？"];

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

  // 回答下面的跳转按钮：在产业地图上跑到某一站，去「我的 · 生活」的吃喝玩乐看某个地点，或去产业页、夜校
  function addActions(acts) {
    if (!acts.length) return;
    $("chatLog").append(el("div", { class: "msg-actions" }, acts.map((a) =>
      el("button", { type: "button", class: "chip chip-go", text: a.label + " →", onclick: a.run }))));
    $("chatLog").scrollTop = $("chatLog").scrollHeight;
  }

  // ---------- 智能体「指位置」：认出地图站点、休闲指南里的地点和类别、企业 ----------
  const LZ = D.leisure;
  const plainName = (n) => n.replace(/（.*?）/g, "").replace(/\s/g, "");
  // 问题里可以用别称；从回答里认时只用 3 个字以上的词，免得「半程」「芯片」这类泛词误触发
  function findPoint(text, strict) {
    let best = null, len = 0;
    points.forEach((p) => [p.name, p.tag, ...(p.aliases || [])].forEach((w) => {
      if (w && w.length > len && (!strict || w.length >= 3) && text.includes(w)) { best = p; len = w.length; }
    }));
    return best;
  }
  const LEISURE_ANY = /吃喝玩乐|休闲|好玩|去哪玩|周末去哪/;
  const HISTORY_Q = /历届|往届|上一届|去年|回顾|大事记|哪一年|哪年|历史|(19[7-9]\d|20[0-2]\d)\s*年(发生|有什么|有啥|干了)/;
  const YEAR_Q = /(19[7-9]\d|20[0-2]\d)\s*年/;
  const MERCH_Q = /文创|绘本|卷轴|纪念品|周边|徽章|帆布袋/;
  const MERCH_ITEM = { book: /绘本/, scroll: /卷轴/, badge: /徽章/, bag: /帆布袋|袋子/, card: /跑者卡|NFC ?卡/ };
  const findMerch = (q) => D.merch.items.find((m) => MERCH_ITEM[m.id] && MERCH_ITEM[m.id].test(q));
  const GEN_Q = /生成.*(形象|角色|人物)|帮我画|捏个|捏一个|我的角色/;
  const POLICY_Q = /政策|申报|补贴|扶持|人才计划|黄金十条|上市十条/;
  const NEWS_Q = /新闻|报道|快讯|资讯/;
  const COMPANY_Q = /企业|公司|名录/;
  const YOUTH_Q = /夜校|青年活动|课程|上课/;
  const IN_CAT = { light: /光通信|光纤|激光/, chip: /芯片|集成电路|半导体|存储/, screen: /显示|面板|屏/, device: /终端|手机/, net: /网络|算力|互联网|直播/, bio: /生物|医药|医疗/, lab: /实验室|科研|研究院/ };
  const findInCat = (q) => D.industry.cats.find((c) => IN_CAT[c.id] && IN_CAT[c.id].test(q));
  function findCompany(text) {
    let best = null, len = 0;
    D.industry.companies.forEach((c) => [c.name, ...c.keys].forEach((w) => { if (w.length > len && text.includes(w)) { best = c; len = w.length; } }));
    return best;
  }
  // 「帮我生成一个芯片工程师形象」→「芯片工程师」，用来预填描述
  const genText = (q) => q.replace(/[？?！!。]/g, "").replace(/^(请|能不能|可以)?(帮我|给我|替我)?(生成|画|捏)(一个|一下|个)?/, "").replace(/(的)?(形象|角色|人物)(吧|呢)?$/, "").replace(/^我的$/, "").trim();
  function findLeisure(q, answer) {
    const named = LZ.spots.filter((s) => q.includes(plainName(s.name)) || (answer && answer.includes(plainName(s.name))));
    const cat = LZ.cats.find((c) => c.words.some((w) => q.includes(w)));
    let list = named;
    if (!list.length && cat) {
      list = LZ.spots.filter((s) => s.cat === cat.id);
      const sub = ["篮球", "足球", "羽毛球", "网球"].find((w) => q.includes(w));
      if (sub && list.some((s) => s.name.includes(sub))) list = list.filter((s) => s.name.includes(sub));
    }
    return { cat: cat || (named[0] && LZ.cats.find((c) => c.id === named[0].cat)), list, any: LEISURE_ANY.test(q) };
  }
  function actionsFor(q, answer) {
    if (GEN_Q.test(q)) { const t = genText(q); return [{ label: t ? `去生成「${t}」角色` : "去生成我的角色", run: () => goGenerate(t) }]; }
    const acts = [];
    // 问的是文创、历史、企业、政策、新闻、夜校时，回答里顺带提到的地名不算
    const topic = [MERCH_Q, HISTORY_Q, POLICY_Q, NEWS_Q, COMPANY_Q, YOUTH_Q].some((r) => r.test(q));
    if (topic) answer = "";
    const p = findPoint(q) || findPoint(answer || "", true);
    if (p) acts.push({ label: `在地图上看「${p.tag}」`, run: () => { switchTab("route"); journey.goTo(p.id); } });
    // 认休闲地点前先去掉已认出的站点名，免得「九峰山实验室」又匹配到「九峰山（景区线）」
    const strip = (t) => (p ? [p.name, p.tag, ...(p.aliases || [])].sort((a, b) => b.length - a.length).reduce((x, w) => x.split(w).join(" "), t || "") : t || "");
    const lz = findLeisure(strip(q), strip(answer));
    if (lz.list.length === 1) {
      const s = lz.list[0];
      acts.push({ label: `在吃喝玩乐里看「${plainName(s.name)}」`, run: () => openLeisure({ cat: s.cat, code: s.code }) });
    } else if (lz.cat) acts.push({ label: `在吃喝玩乐里看「${lz.cat.name}」`, run: () => openLeisure({ cat: lz.cat.id }) });
    else if (lz.any) acts.push({ label: "去吃喝玩乐看看", run: () => openLeisure() });
    if (MERCH_Q.test(q)) {
      const m = findMerch(q);
      acts.unshift(m ? { label: `看「${m.name}」`, run: () => openMerchTab(m.id) } : { label: "去文创页看看", run: () => openMerchTab() });
    }
    if (HISTORY_Q.test(q)) {
      const past = /历届|往届|上一届|去年/.test(q), yr = YEAR_Q.exec(q);
      acts.push({ label: past ? "打开历届回顾" : yr ? `在时间轴里看 ${yr[1]} 年` : "打开追光五十年", run: () => openHistory(past ? "hx-editions" : "hx-timeline", yr && yr[1]) });
      // 这一年对应的地图站点
      const ent = yr && H.timeline.find((x) => x.y === +yr[1]);
      const sp = ent && stationOf(ent);
      if (sp) acts.unshift({ label: `在地图上看「${sp.tag}」`, run: () => goStation(sp.id) });
    }
    const co = findCompany(q);
    if (co) acts.unshift({ label: `看「${co.name}」`, run: () => openIndustry("co", { company: co.id }) });
    else if (COMPANY_Q.test(q)) { const c = findInCat(q); acts.unshift({ label: c ? `看光谷${c.name}企业` : "去产业页看企业", run: () => openIndustry("co", { cat: c ? c.id : null }) }); }
    if (POLICY_Q.test(q)) acts.unshift({ label: "看政策发布", run: () => openIndustry("policy") });
    if (NEWS_Q.test(q)) acts.unshift({ label: "看新闻报道", run: () => openIndustry("news") });
    if (YOUTH_Q.test(q)) acts.unshift({ label: "看青年夜校", run: goYouth });
    return acts.slice(0, 2);
  }

  function recordsText() {
    return [...state.records].sort((a, b) => a.date.localeCompare(b.date))
      .map((r) => `${r.date} ${r.race} ${r.category} ${r.time}${r.sample ? "（示例记录）" : ""}`).join("；");
  }

  function contextText() {
    const r = D.race;
    const lines = points.map((p) =>
      `${p.idx + 1}. ${p.role ? p.role + "·" : ""}${p.name}（${p.chapter}）｜约 ${fmtKm(p.km)} km${p.confirmed ? "" : "（位置为示意，待确认）"}｜${p.tags.join("、")}｜${coOf(p) ? "这一站的地标是" + coOf(p).name + "｜" : ""}${p.story}${p.service ? "｜" + p.service : ""}｜${state.checked[p.id] ? "用户已打卡" : "用户未打卡"}`
    );
    return `赛事：${r.edition} ${r.name}，主题「${r.theme}」，${r.date} 起跑，${r.runners}参赛，${r.category} ${r.distanceKm} km（另有半程），起点华中科技大学南大门，一路向东，终点未来科技城「马蹄莲」。\n主题故事：${r.story}\n产业地图站点（「产业地图」页的横向长卷，按赛道里程排列）：\n${lines.join("\n")}\n「我的」页「生活」板块里「吃喝玩乐」的光谷休闲指南地点（编号 名称）：\n${LZ.cats.map((c) => c.name + "：" + LZ.spots.filter((s) => s.cat === c.id).map((s) => s.code + " " + s.name).join("、")).join("\n")}\n追光五十年大事记：${H.timeline.map((x) => x.y + " " + x.t).join("；")}\n历届赛事：目前只有本届资料，往届资料还没录入。\n本届纪念文创（「我的」页里的纪念文创入口）：${D.merch.items.filter((m) => m.real).map((m) => m.name + "（" + m.size + "）").join("、")}；购买：${D.merch.where.map((w) => w[0] + "，" + w[1]).join("；")}；价格资料里没有。另有 NFC 跑者卡可印用户形象定制（示意，不是报道里的售卖品）。\n${industryText()}\n用户昵称：${state.nickname}${state.persona ? `；用户生成的角色「${state.persona.name}」，人设：${state.persona.bio}（人设类型：${themeName(AV.normalize(state.look))}）` : "；还没生成角色"}；已打卡 ${checkedCount()}/${points.length}。\n用户的跑马记录：${recordsText() || "暂无"}`;
  }

  // 产业页、新闻、夜校的资料
  function industryText() {
    const I = D.industry, Y = D.youth;
    return `光谷企业名录（「产业」页，目前只收录了部分，完整名录待接入）：${I.companies.map((c) => `${c.name}（${catOf(c).name}）：${c.intro}`).join("；")}\n` +
      `产业政策（「产业」页的「政策发布」）：${I.policies.filter((x) => !x.sample).map((x) => `${x.y} ${x.title}：${x.text}`).join("；")}；最新发布的政策需接入后台，现在没有资料。\n` +
      `新闻报道（「产业」页的「新闻报道」）：${H.news.map((n) => `${n.source} ${n.date}《${n.title}》：${n.summary}`).join("；")}；产业快讯：${industryNews().map((n) => n.y + " " + n.t).join("；")}；企业动态是示例。\n` +
      `青年活动（「我的」页）：${Y.name}，${Y.intro}具体课程和报名以「${Y.name}」小程序为准，这里没有真实课表。`;
  }

  function buildPrompt(q) {
    const past = history.slice(-8).map((m) => (m.role === "user" ? "用户：" : "我：") + m.content).join("\n");
    return [
      "你在扮演「马拉松世界的我」：用户在光谷马拉松小程序里的跑者分身。",
      "规则：用中文，口语、亲切、简短（一般不超过 150 字，不用 Markdown 标题和表格）；称呼用户为「你」，自称「我」。",
      "能回答马拉松训练、装备、饮食、配速、伤病预防等常识，以及下方赛道与沿途企业信息；能根据用户的跑马记录分析成绩、给出建议。企业信息和标了示例的记录是演示数据，提到时说明是示例。",
      "中间点位的具体位置还是方案；被问到资料里没有的事实（具体企业、补给站位置、关门时间等）时，直接说「这部分资料还没录入」，不要编造。",
      "被问到某个地方在哪、是干什么的时，说清它是产业地图第几站、在赛道约多少公里，或是「我的 · 生活」里吃喝玩乐（光谷休闲指南）的哪个编号；地图站点只讲这一站自己的地标和企业，不要把大事记里别的企业、别的年份硬说成和这一站有关；界面会在你的回答下面自动加跳转按钮，不用教用户怎么操作。",
      "用户想生成自己的角色或形象时，用一句话回应，界面会加一个去生成的按钮；问到纪念文创、历史、企业、政策、新闻、青年夜校时同样会加跳转按钮。用户有角色时，可以偶尔用角色的口吻打趣。",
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
    if (GEN_Q.test(q)) {
      const t = genText(q);
      return `好呀！${t ? `「${t}」听起来很酷，` : "说说你想成为什么样的跑者，"}点下面的按钮，我一次画 4 个候选给你挑，选好再起个名字。生成后产业地图里就换成你在跑，文创也能印上你的形象。`;
    }
    if (MERCH_Q.test(q)) {
      const m = findMerch(q);
      if (m) return `「${m.name}」（${m.size}）：${m.text}${m.detail}\n购买：${D.merch.where.map((w) => w[0] + "，" + w[1]).join("；")}。`;
      return `本届有「追光五十年」纪念文创：${D.merch.items.filter((x) => x.real).map((x) => `${x.name}（${x.size}）`).join("、")}。\n${D.merch.where.map((w) => w[0] + "：" + w[1]).join("\n")}\n在「我的」页的纪念文创里，还能把你的形象印到跑者卡、帆布袋、徽章上看效果。`;
    }
    if (YOUTH_Q.test(q)) {
      const Y = D.youth;
      return `${Y.name}：${Y.intro}\n「我的」页里有夜校入口，课程和报名以夜校小程序为准。那里列的 ${Y.courses.length} 门是示例，比如${Y.courses.slice(0, 3).map((c) => "「" + c.name + "」").join("、")}。`;
    }
    if (POLICY_Q.test(q)) {
      const list = D.industry.policies.filter((x) => !x.sample);
      return `光谷历年的产业政策：\n${list.map((x) => `${x.y} 年 ${x.title}：${x.text}`).join("\n")}\n最新发布的政策会在「产业」页的「政策发布」里置顶，正式版由发布单位在后台维护。`;
    }
    if (NEWS_Q.test(q)) {
      const n = H.news[0];
      return `${n.source} ${n.date.slice(5).replace("-", " 月 ")} 日的报道《${n.title}》：${n.summary}\n产业快讯：\n${industryNews().slice(0, 4).map((x) => x.y + " " + x.t).join("\n")}\n都在「产业」页的「新闻报道」里。`;
    }
    const co = findCompany(q);
    if (COMPANY_Q.test(q) && !co) {
      const c = findInCat(q), list = D.industry.companies.filter((x) => !c || x.cat === c.id);
      return `光谷${c ? c.name : ""}企业（目前收录 ${list.length} 家，完整名录待接入）：\n${list.map((x) => `${x.name}：${x.intro}`).join("\n")}`;
    }
    const hit = findPoint(q);
    // 点名了企业：除非问的就是站点本身（站名或地标名，如「九峰山实验室」），否则按企业回答
    if (co && !(hit && (q.includes(hit.tag) || q.includes(hit.name)))) {
      const ms = coMilestones(co);
      return `「${co.name}」（${catOf(co).name}）：${co.intro}` + (ms.length ? `\n光谷大事记里：\n${ms.map((m) => m.y + " " + m.t).join("\n")}` : "");
    }
    if (hit) {
      const next = points[hit.idx + 1];
      return `「${hit.name}」是产业地图第 ${hit.idx + 1} 站「${hit.chapter}」，在赛道约 ${fmtKm(hit.km)} km 处${hit.confirmed ? "" : "（位置为示意）"}。\n${hit.story}` +
        (next ? `\n从这里到下一站「${next.name}」还有约 ${fmtKm(next.km - hit.km)} km。` : "\n这里就是终点，恭喜你跑完五十年追光路！");
    }
    const lz = findLeisure(q);
    if (lz.list.length || lz.any) {
      const list = lz.list.length ? lz.list : LZ.spots;
      return `${lz.cat ? `想去「${lz.cat.name}」，` : ""}「我的 · 生活」里的吃喝玩乐（光谷休闲指南）可以看看：\n` +
        list.slice(0, 5).map((s) => `${s.code} ${s.name}`).join("\n") + (list.length > 5 ? `\n……一共 ${list.length} 处` : "") +
        "\n跑完马拉松，正好在光谷逛逛。";
    }
    if (/历届|往届|上一届|去年/.test(q))
      return `往届光谷马拉松的资料还没录进来，主办方提供后会在「产业地图」页的「追光五十年」回顾里展示。本届是 ${H.editions[0].name}，${H.editions[0].date}，${H.editions[0].runners}参赛，主题「${H.editions[0].theme}」。`;
    const yr = /(19[7-9]\d|20[0-2]\d)\s*年/.exec(q);
    const yrItems = yr ? H.timeline.filter((x) => x.y === +yr[1]) : [];
    if (yrItems.length) return `${yr[1]} 年：${yrItems.map((x) => x.t).join("；")}。`;
    if (/大事记|历史|回顾/.test(q))
      return `光谷五十年，从 1976 年第一根光纤，到 1984 年 5 个人的规划办公室，2001 年「武汉·中国光谷」获批，2010 年扩到 518 平方公里，再到今天的「光芯屏端网」万亿级产业。完整的时间轴在「产业地图」页右上角的「追光五十年」里。`;
    if (/追光|五十年|50年|故事|光芯屏端网/.test(q))
      return r.story + "\n这次赛道上的「光、芯、屏、端、网」五站，就是按这条产业链设计的，集齐有专属徽章。";
    if (/多长|全程|线路|路线|赛道|起点|终点|从哪/.test(q))
      return `${r.edition} ${r.name}${r.date.slice(5, 10).replace("-", " 月 ")} 日早上 8 点起跑，${r.runners}参赛。全程 ${r.distanceKm} km，从${points[0].name}出发，一路向东，终点是${points[points.length - 1].name}。沿途 ${points.length} 个打卡点位，去「产业地图」页可以看到每一站。`;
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
    addActions(actionsFor(q, answer));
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
  initJourney();
  renderHistory();
  renderYouth();
  renderRoute();
  renderMe();
  initAI();
})();
