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
  // avatar：头像图片（照片处理结果或 look 画出的 SVG）；look：一句话/做题得到的外观参数；runAsMe：长卷里用自己的形象跑
  const freshState = () => ({ card: null, nickname: "跑者", avatar: null, look: null, runAsMe: true, checked: {}, records: sampleRecords() });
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
  }
  $("tabbar").addEventListener("click", (e) => {
    const b = e.target.closest(".tab");
    if (b) switchTab(b.dataset.tab);
  });

  // ---------- 线路页：journey.js 画长卷（正面）和光谷休闲指南（背面） ----------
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
    if (p.milestones) items.push("大事记");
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
      p.milestones ? el("div", { class: "block" }, [
        el("p", { class: "block-h", text: "大事记" }),
        ...p.milestones.map((m) => el("div", { class: "year-row" }, [el("span", { class: "year-num", text: m.y }), el("span", { text: m.t })])),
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

  // ---------- 回顾：本届、历届、追光五十年、报道、文创 ----------
  const H = D.history;
  const goStation = (id) => { switchTab("route"); journey.goTo(id); };
  function renderHistory() {
    const cur = H.editions.find((e) => e.current) || H.editions[0];
    const past = H.editions.filter((e) => !e.current);
    const decades = [...new Set(H.timeline.map((x) => Math.floor(x.y / 10) * 10))];
    const section = (id, title, sub, children) => el("section", { class: "hx-section", id }, [
      el("div", { class: "hx-head" }, [el("h2", { class: "section-h", text: title }), sub ? el("span", { class: "hx-sub", text: sub }) : null].filter(Boolean)),
      ...children,
    ]);
    const tlList = el("ol", { class: "tl" });
    const fillTimeline = (dec) => tlList.replaceChildren(...H.timeline.filter((x) => dec == null || Math.floor(x.y / 10) * 10 === dec).map((x) => {
      const p = x.point && points.find((q) => q.id === x.point);
      return el("li", { class: "tl-item" + (x.race ? " is-race" : "") }, [
        el("span", { class: "tl-year", text: String(x.y) }),
        el("div", { class: "tl-body" }, [
          el("p", { text: x.t }),
          x.img ? el("img", { src: `assets/journey/history/${x.img}.jpg`, alt: `${x.y} 年历史照片`, loading: "lazy" }) : null,
          p ? el("button", { type: "button", class: "tl-go", text: `在长卷里看「${p.tag}」 →`, onclick: () => goStation(p.id) }) : null,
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
        el("button", { type: "button", class: "btn btn-primary btn-sm", text: "在长卷里从头跑一遍", onclick: () => goStation("start") }),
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
      section("hx-merch", "纪念文创", "「追光五十年」系列", [
        el("div", { class: "hx-merch" }, H.merch.items.map((m) => el("div", { class: "hx-merch-item" }, [
          el("span", { class: "hx-merch-size", text: m.size }), el("b", { text: m.name }), el("span", { text: m.text }),
        ]))),
        el("p", { class: "hint", text: H.merch.where }),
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
  function openHistory(sectionId) {
    switchTab("history");
    const t = sectionId && $(sectionId);
    if (t) requestAnimationFrame(() => t.scrollIntoView({ behavior: "smooth", block: "start" }));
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

  // ---------- 不想上传照片：一句话生成 / 做题生成 ----------
  const AV = window.GGM_AVATAR;
  function setLook(look) {
    state.look = AV.normalize(look);
    state.avatar = AV.dataURL(state.look);
    state.runAsMe = true;
    save();
    renderAvatars();
    renderQuiz();
    if (journey) journey.refresh();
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
        onclick: () => setLook({ ...cur, [q.key]: v }),
      }))),
    ])));
  }
  // 有大模型时让它把描述转成外观参数，否则用本地关键词规则
  async function lookFromText(text) {
    if (!aiReady) await initAI();
    if (sampleFn) {
      try {
        const spec = AV.QUIZ.map((q) => `${q.key}: ${q.opts.map((o) => o[0] + "(" + o[1] + ")").join(" | ")}`).join("\n");
        const res = await sampleFn(`把用户对自己样子的描述转成 JSON，只能用下面的字段和取值，没提到的字段不要输出，只输出 JSON。\n${spec}\n描述：${text}`, { modelTier: "quick", cache: false });
        const m = /\{[\s\S]*\}/.exec(res.text || "");
        if (m) {
          const raw = JSON.parse(m[0]), look = AV.normalize(raw);
          const hits = AV.QUIZ.filter((q) => raw[q.key] === look[q.key]).map((q) => q.opts.find((o) => o[0] === look[q.key])[1]);
          return { look, hits };
        }
      } catch (e) { /* 失败就用本地规则 */ }
    }
    return AV.fromText(text);
  }
  $("lookForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const text = $("lookText").value.trim();
    if (!text) { $("lookHint").textContent = "先写一句，比如「短发、戴眼镜、穿蓝色跑衣」。"; return; }
    $("lookHint").textContent = "生成中…";
    const { look, hits } = await lookFromText(text);
    setLook(look);
    $("lookHint").textContent = hits.length
      ? `认出了：${hits.join("、")}。去「线路」看看你在长卷里跑起来的样子。`
      : "没认出具体特征，先给你一个默认形象，可以到「做题」里细调。";
    toast("你的跑者形象已生成");
  });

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
  const CHIPS = ["九峰山实验室是干什么的？", "附近哪里可以打篮球？", "什么是「追光五十年」？", "帮我分析一下我的成绩", "下一个该去哪个点位？", "全马跑进 4 小时要什么配速？", "赛前一天吃什么？", "第一次跑全马怎么准备？"];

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

  // 回答下面的跳转按钮：在长卷里跑到某一站，或翻到背面休闲指南看某个地点
  function addActions(acts) {
    if (!acts.length) return;
    $("chatLog").append(el("div", { class: "msg-actions" }, acts.map((a) =>
      el("button", { type: "button", class: "chip chip-go", text: a.label + " →", onclick: a.run }))));
    $("chatLog").scrollTop = $("chatLog").scrollHeight;
  }

  // ---------- 智能体「指位置」：认出长卷站点、休闲指南里的地点和类别 ----------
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
  const HISTORY_Q = /历届|往届|上一届|去年|回顾|大事记|哪一年|哪年|历史/;
  const MERCH_Q = /文创|绘本|卷轴|纪念品|周边|徽章|帆布袋/;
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
    const acts = [];
    // 问的是文创、历史时，回答里顺带提到的地名不算
    if (MERCH_Q.test(q) || HISTORY_Q.test(q)) answer = "";
    const p = findPoint(q) || findPoint(answer || "", true);
    if (p) acts.push({ label: `在长卷里看「${p.tag}」`, run: () => { switchTab("route"); journey.goTo(p.id); } });
    // 认休闲地点前先去掉已认出的站点名，免得「九峰山实验室」又匹配到「九峰山（景区线）」
    const strip = (t) => (p ? [p.name, p.tag, ...(p.aliases || [])].sort((a, b) => b.length - a.length).reduce((x, w) => x.split(w).join(" "), t || "") : t || "");
    const lz = findLeisure(strip(q), strip(answer));
    if (lz.list.length === 1) {
      const s = lz.list[0];
      acts.push({ label: `在地图背面看「${plainName(s.name)}」`, run: () => { switchTab("route"); journey.showLeisure({ cat: s.cat, code: s.code }); } });
    } else if (lz.cat) acts.push({ label: `翻到地图背面看「${lz.cat.name}」`, run: () => { switchTab("route"); journey.showLeisure({ cat: lz.cat.id }); } });
    else if (lz.any) acts.push({ label: "翻到地图背面看吃喝玩乐", run: () => { switchTab("route"); journey.showLeisure(); } });
    if (HISTORY_Q.test(q)) acts.push({ label: "去看历届回顾", run: () => openHistory(/历届|往届|上一届|去年/.test(q) ? "hx-editions" : "hx-timeline") });
    if (MERCH_Q.test(q)) acts.push({ label: "看纪念文创", run: () => openHistory("hx-merch") });
    return acts.slice(0, 2);
  }

  function recordsText() {
    return [...state.records].sort((a, b) => a.date.localeCompare(b.date))
      .map((r) => `${r.date} ${r.race} ${r.category} ${r.time}${r.sample ? "（示例记录）" : ""}`).join("；");
  }

  function contextText() {
    const r = D.race;
    const lines = points.map((p) =>
      `${p.idx + 1}. ${p.role ? p.role + "·" : ""}${p.name}（${p.chapter}）｜约 ${fmtKm(p.km)} km${p.confirmed ? "" : "（位置为示意，待确认）"}｜${p.tags.join("、")}｜${p.story}${p.milestones ? "｜大事记：" + p.milestones.map((m) => m.y + " " + m.t).join("；") : ""}${p.service ? "｜" + p.service : ""}｜${state.checked[p.id] ? "用户已打卡" : "用户未打卡"}`
    );
    return `赛事：${r.edition} ${r.name}，主题「${r.theme}」，${r.date} 起跑，${r.runners}参赛，${r.category} ${r.distanceKm} km（另有半程），起点华中科技大学南大门，一路向东，终点未来科技城「马蹄莲」。\n主题故事：${r.story}\n长卷站点（线路页的横向长卷，按赛道里程排列）：\n${lines.join("\n")}\n长卷背面「光谷休闲指南」的地点（编号 名称）：\n${LZ.cats.map((c) => c.name + "：" + LZ.spots.filter((s) => s.cat === c.id).map((s) => s.code + " " + s.name).join("、")).join("\n")}\n追光五十年大事记：${H.timeline.map((x) => x.y + " " + x.t).join("；")}\n历届赛事：目前只有本届资料，往届资料还没录入。\n本届纪念文创：${H.merch.items.map((m) => m.name + "（" + m.size + "）").join("、")}；${H.merch.where}\n用户昵称；已打卡 ${checkedCount()}/${points.length}。\n用户的跑马记录：${recordsText() || "暂无"}`;
  }

  function buildPrompt(q) {
    const past = history.slice(-8).map((m) => (m.role === "user" ? "用户：" : "我：") + m.content).join("\n");
    return [
      "你在扮演「马拉松世界的我」：用户在光谷马拉松小程序里的跑者分身。",
      "规则：用中文，口语、亲切、简短（一般不超过 150 字，不用 Markdown 标题和表格）；称呼用户为「你」，自称「我」。",
      "能回答马拉松训练、装备、饮食、配速、伤病预防等常识，以及下方赛道与沿途企业信息；能根据用户的跑马记录分析成绩、给出建议。企业信息和标了示例的记录是演示数据，提到时说明是示例。",
      "中间点位的具体位置还是方案；被问到资料里没有的事实（具体企业、补给站位置、关门时间等）时，直接说「这部分资料还没录入」，不要编造。",
      "被问到某个地方在哪、是干什么的时，说清它是长卷第几站、在赛道约多少公里，或是长卷背面休闲指南里的哪个编号；界面会在你的回答下面自动加跳转按钮，不用教用户怎么操作。",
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
    const hit = findPoint(q);
    if (hit) {
      const next = points[hit.idx + 1], last = hit.milestones && hit.milestones[hit.milestones.length - 1];
      return `「${hit.name}」是长卷第 ${hit.idx + 1} 站「${hit.chapter}」，在赛道约 ${fmtKm(hit.km)} km 处${hit.confirmed ? "" : "（位置为示意）"}。\n${hit.story}` +
        (last ? `\n${last.y} 年，${last.t}。` : "") +
        (next ? `\n从这里到下一站「${next.name}」还有约 ${fmtKm(next.km - hit.km)} km。` : "\n这里就是终点，恭喜你跑完五十年追光路！");
    }
    const lz = findLeisure(q);
    if (lz.list.length || lz.any) {
      const list = lz.list.length ? lz.list : LZ.spots;
      return `${lz.cat ? `想去「${lz.cat.name}」，` : ""}长卷背面的光谷休闲指南里可以看看：\n` +
        list.slice(0, 5).map((s) => `${s.code} ${s.name}`).join("\n") + (list.length > 5 ? `\n……一共 ${list.length} 处` : "") +
        "\n跑完马拉松，正好在光谷逛逛。";
    }
    if (MERCH_Q.test(q))
      return `本届有「追光五十年」纪念文创：${H.merch.items.map((m) => `${m.name}（${m.size}）`).join("、")}。\n${H.merch.where}`;
    if (/历届|往届|上一届|去年/.test(q))
      return `往届光谷马拉松的资料还没录进来，主办方提供后会在「回顾」页展示。本届是 ${H.editions[0].name}，${H.editions[0].date}，${H.editions[0].runners}参赛，主题「${H.editions[0].theme}」。`;
    const yr = /(19[7-9]\d|20[0-2]\d)\s*年/.exec(q);
    const yrItems = yr ? H.timeline.filter((x) => x.y === +yr[1]) : [];
    if (yrItems.length) return `${yr[1]} 年：${yrItems.map((x) => x.t).join("；")}。`;
    if (/大事记|历史|回顾/.test(q))
      return `光谷五十年，从 1976 年第一根光纤，到 1984 年 5 个人的规划办公室，2001 年「武汉·中国光谷」获批，2010 年扩到 518 平方公里，再到今天的「光芯屏端网」万亿级产业。完整的时间轴在「回顾」页。`;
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
  renderRoute();
  renderMe();
  initAI();
})();
