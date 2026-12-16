// Port of digital's industry map. Keep its stylesheet and dialogs local to this tab.
function star(topic=""){
  const host=document.createElement('div')
  host.className='star-host'
  main.replaceChildren(host)
  const root=host.attachShadow({mode:'open'})
  root.innerHTML=`<link rel="stylesheet" href="star.css">
    <div class="app">
      <section id="v-star" class="view"></section>
      <div id="page" class="page" hidden></div>
      <div id="sheetMask" class="sheet-mask" hidden></div>
      <div id="sheet" class="sheet" role="dialog" aria-modal="true" hidden>
        <div class="sheet-grip"></div><div class="sheet-body" id="sheetBody"></div>
      </div>
      <div id="toast" class="toast" role="status" hidden></div>
    </div>`
  const $=s=>root.querySelector(s)
  const S=star.state??={favs:[]}
  const save=()=>{star.state=S}
  function openPoi(id){
    const index=places.findIndex(p=>p.id===id)
    if(index<0)return toast('该地点暂无地图坐标')
    place=index;filter=0;go(2)
  }
  function openAI(q){
    const co=D.companies.find(c=>q.startsWith(c.name))
    const node=D.nodes.find(n=>q.startsWith(n.y+' 年'))
    const answer=node?.t || (q.includes('做什么')?co?.intro:'目前没有公开的预约或招聘信息，请以企业发布的信息为准。')
    openSheet([closeX(),el('small',{text:'光谷 AI · 示例问答'}),el('h2',{text:q}),el('p',{text:answer})])
  }
  // ---------- 小工具 ----------
  function add(n, kids) {
    if (kids == null || kids === false) return;
    if (Array.isArray(kids)) kids.forEach((k) => add(n, k));
    else n.append(kids instanceof Node ? kids : document.createTextNode(String(kids)));
  }
  // replaceChildren 会把 null 变成文字「null」，统一走 add
  function fill(n, ...kids) { n.replaceChildren(); add(n, kids); }
  function el(tag, a, kids) {
    const n = document.createElement(tag);
    if (a) for (const k in a) {
      const v = a[k];
      if (v == null || v === false) continue;
      if (k === "class") n.className = v;
      else if (k === "text") n.textContent = v;
      else if (k === "html") n.innerHTML = v;
      else if (k === "style") n.style.cssText = v;
      else if (k.startsWith("on")) n.addEventListener(k.slice(2), v);
      else n.setAttribute(k, v === true ? "" : v);
    }
    add(n, kids);
    return n;
  }
  const P = {
    home: "M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z",
    book: "M4 4h6a2 2 0 0 1 2 2v14a2 2 0 0 0-2-2H4zM20 4h-6a2 2 0 0 0-2 2v14a2 2 0 0 1 2-2h6z",
    compass: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM15.5 8.5l-2 5-5 2 2-5z",
    stars: "M12 3l1.8 4.2L18 9l-4.2 1.8L12 15l-1.8-4.2L6 9l4.2-1.8zM18 15l.9 2.1L21 18l-2.1.9L18 21l-.9-2.1L15 18l2.1-.9z",
    user: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21a8 8 0 0 1 16 0",
    right: "M9 6l6 6-6 6", left: "M15 6l-6 6 6 6", x: "M6 6l12 12M18 6L6 18",
    plus: "M12 5v14M5 12h14", minus: "M5 12h14",
    search: "M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM20 20l-4-4",
    send: "M4 12l16-8-6 16-2-7z",
    sound: "M4 9h4l5-4v14l-5-4H4zM16 9a4 4 0 0 1 0 6M19 6a8 8 0 0 1 0 12",
    stop: "M7 7h10v10H7z",
    heart: "M12 20s-7-4.5-7-10a4 4 0 0 1 7-2.5A4 4 0 0 1 19 10c0 5.5-7 10-7 10z",
    pin: "M12 21s-6-5.5-6-11a6 6 0 0 1 12 0c0 5.5-6 11-6 11zM12 12a2 2 0 1 0 0-4 2 2 0 0 0 0 4z",
    locate: "M12 2v3M12 19v3M2 12h3M19 12h3M12 17a5 5 0 1 0 0-10 5 5 0 0 0 0 10z",
    nav: "M3 11l18-8-8 18-2-8z",
    check: "M5 12l5 5 9-10",
    share: "M12 3v12M7 8l5-5 5 5M5 14v5a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-5",
    trash: "M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13",
    chat: "M4 5h16v11H9l-5 4z",
    eye: "M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z",
    building: "M4 21V5l8-2v18M12 8h8v13M8 8h.01M8 12h.01M8 16h.01M16 12h.01M16 16h.01",
    briefcase: "M3 8h18v12H3zM8 8V5h8v3",
    calendar: "M4 6h16v15H4zM4 10h16M8 3v4M16 3v4",
    edit: "M4 20h4L19 9l-4-4L4 16zM14 6l4 4",
    copy: "M8 8h12v12H8zM4 16V4h12",
  };
  function ico(name) {
    return el("span", { class: "ico", "aria-hidden": "true", html: `<svg viewBox="0 0 24 24"><path d="${P[name] || ""}"/></svg>` });
  }
  let toastT;
  function toast(msg) {
    const t = $("#toast");
    t.textContent = msg;
    t.hidden = false;
    clearTimeout(toastT);
    toastT = setTimeout(() => { t.hidden = true; }, 2600);
  }
  // ---------- 数据索引 ----------
  const NODE = Object.fromEntries(D.nodes.map((n) => [n.y, n]));
  const CAT = Object.fromEntries(D.cats.map((c) => [c.id, c]));
  const CO = Object.fromEntries(D.companies.map((c) => [c.id, c]));
  const POI = Object.fromEntries(D.pois.map((p) => [p.id, p]));
  const KIND = Object.fromEntries(D.kinds.map((k) => [k.id, k]));
  const COLOR = { opto: "#e47f24", ic: "#8560e9", display: "#257deb", terminal: "#099eaa", health: "#c2477a", future: "#2bad83" };
  const coInText = (t) => D.companies.filter((c) => c.keys.some((k) => t.includes(k)));
  const isFav = (t, id) => S.favs.some((f) => f.t === t && f.id == id);
  function toggleFav(t, id, label, btn) {
    if (isFav(t, id)) S.favs = S.favs.filter((f) => !(f.t === t && f.id == id));
    else S.favs.unshift({ t, id, label });
    save();
    if (btn) btn.setAttribute("aria-pressed", String(isFav(t, id)));
    toast(isFav(t, id) ? "已收藏" : "已取消收藏");
  }
  function favBtn(t, id, label) {
    const b = el("button", { type: "button", class: "btn ghost small", "aria-pressed": String(isFav(t, id)) }, [ico("heart"), "收藏"]);
    b.onclick = () => toggleFav(t, id, label, b);
    return b;
  }

  // ---------- 语音讲述（浏览器合成语音；正式版换真人旁白或云端合成） ----------
  let speakingBtn = null;
  function speak(text, btn) {
    const ss = window.speechSynthesis;
    if (!ss || typeof SpeechSynthesisUtterance === "undefined") { toast("这个浏览器放不了语音，正式版用真人旁白或合成语音"); return; }
    const was = speakingBtn === btn && ss.speaking;
    ss.cancel();
    if (speakingBtn) speakingBtn.setAttribute("aria-pressed", "false");
    speakingBtn = null;
    if (was) return;
    const u = new SpeechSynthesisUtterance(text);
    u.lang = "zh-CN";
    u.rate = 1.02;
    u.onend = u.onerror = () => { if (btn) btn.setAttribute("aria-pressed", "false"); if (speakingBtn === btn) speakingBtn = null; };
    if (btn) { btn.setAttribute("aria-pressed", "true"); speakingBtn = btn; }
    ss.speak(u);
  }
  function stopSpeak() { if (window.speechSynthesis) window.speechSynthesis.cancel(); if (speakingBtn) speakingBtn.setAttribute("aria-pressed", "false"); speakingBtn = null; }
  const speakBtn = (text, label = "听讲述") => { const b = el("button", { type: "button", class: "btn ghost small", "aria-pressed": "false" }, [ico("sound"), label]); b.onclick = () => speak(text, b); return b; };

  // ---------- 弹层、子页 ----------
  function openSheet(kids, tall) {
    const body = $("#sheetBody");
    body.replaceChildren();
    add(body, kids);
    $("#sheet").classList.toggle("is-tall", !!tall);
    $("#sheet").hidden = $("#sheetMask").hidden = false;
    body.scrollTop = 0;
  }
  function closeSheet() { $("#sheet").hidden = $("#sheetMask").hidden = true; stopSpeak(); }
  $("#sheetMask").onclick = closeSheet;
  const closeX = () => el("button", { type: "button", class: "icon-btn sheet-close", "aria-label": "关闭", onclick: closeSheet }, ico("x"));

  let pageClose = null;
  function openPage(title, sub, body, opt = {}) {
    closeSheet();
    const pg = $("#page");
    const back = el("button", { type: "button", class: "icon-btn", "aria-label": "返回" }, ico("left"));
    back.onclick = closePage;
    fill(pg, 
      el("header", { class: "page-h" }, [back, opt.face || null, el("div", { class: "t" }, [el("b", { text: title }), sub ? el("small", { text: sub }) : null]), opt.tools || null]),
      opt.before || null,
      el("div", { class: "page-body" }, body),
      opt.after || null
    );
    pg.hidden = false;
    pageClose = opt.onClose || null;
  }
  function closePage() { $("#page").hidden = true; stopSpeak(); if (pageClose) pageClose(); pageClose = null; }
  const vh = (title, sub, tools) => el("header", { class: "vh" }, [el("div", null, [el("h1", { text: title }), sub ? el("div", { class: "vh-sub", text: sub }) : null]), tools ? el("div", { class: "vh-tools" }, tools) : null]);
  const secH = (title, more, onMore) => el("div", { class: "sec-h" }, [el("h2", { text: title }), more ? el("button", { type: "button", class: "more", onclick: onMore }, [more, ico("right")]) : null]);
  function openStory(y) {
    const n = NODE[y];
    const idx = D.nodes.indexOf(n);
    const prev = D.nodes[idx - 1], next = D.nodes[idx + 1];
    const cos = coInText(n.t);
    const pois = cos.map((co) => co.poi && POI[co.poi]).filter(Boolean);
    openSheet([
      closeX(),
      el("div", { class: "story-head" }, [el("span", { class: "story-year", text: y }), el("span", { class: "story-ch", text: "光谷大事记" })]),
      n.img ? el("img", { class: "story-photo", src: `assets/history/${n.img}.jpg`, alt: `${y} 年的照片` }) : null,
      el("p", { class: "story-text", text: n.t }),
      el("div", { class: "actions" }, [
        speakBtn(`${y} 年。${n.t}`),
        favBtn("node", y, `${y} · ${n.t.slice(0, 18)}…`),
        el("button", { type: "button", class: "btn ghost small", onclick: () => openAI(`${y} 年发生了什么？`) }, [ico("chat"), "问 AI"]),
      ]),
      cos.length || pois.length ? el("div", { class: "sec" }, [
        el("div", { class: "cites-h", text: "延伸阅读" }),
        el("div", { class: "co-list" }, [
          ...cos.map((co) => coItem(co)),
          ...pois.map((p) => el("button", { type: "button", class: "co-item", onclick: () => openPoi(p.id) }, [
            el("span", { class: "badge small is-on", style: "--b:#257deb", text: p.tag }), el("div", null, [el("b", { text: `地图上的${p.name}` }), el("small", { text: `赛道 ${p.km} km · 光谷漫游` })]), ico("right"),
          ])),
        ]),
      ]) : null,
      el("div", { class: "pager" }, [
        el("button", { type: "button", class: "btn ghost", disabled: !prev, onclick: () => openStory(prev.y) }, [ico("left"), prev ? prev.y : "已是开头"]),
        el("button", { type: "button", class: "btn", disabled: !next, onclick: () => openStory(next.y) }, [next ? next.y : "已是结尾", ico("right")]),
      ]),
      el("div", { class: "src" }, [el("span", { text: "来源：甲方《追光 50 年》长卷原文" }), el("span", { text: "历史事实 · 已核对原文" })]),
    ]);
  }
  function coItem(co) {
    return el("button", { type: "button", class: "co-item", onclick: () => openHall(co.id) }, [
      el("span", { class: "badge small is-on", style: `--b:${COLOR[co.cat]}`, text: CAT[co.cat].glyph }),
      el("div", { style: "min-width:0" }, [el("b", { text: co.name }), el("small", { text: `${co.type} · ${co.role}` })]),
      ico("right"),
    ]);
  }
  const ST = { cat: topic, q: "" };
  function renderStar() {
    const v = $("#v-star");
    const cx = 200, cy = 172, Rr = 88;
    let svg = "";
    D.cats.forEach((c, i) => {
      const a = -Math.PI / 2 + (i * Math.PI * 2) / D.cats.length;
      c._x = cx + Rr * Math.cos(a); c._y = cy + Rr * Math.sin(a); c._a = a;
    });
    const on = (c) => !ST.cat || ST.cat === c;
    D.cats.forEach((c) => { svg += `<line x1="${cx}" y1="${cy}" x2="${c._x}" y2="${c._y}" stroke="#79bcff" stroke-opacity="${on(c.id) ? 0.8 : 0.17}" stroke-width="1.5"/>`; });
    D.cats.forEach((c) => {
      const cos = D.companies.filter((x) => x.cat === c.id);
      cos.forEach((x, j) => {
        const a = c._a + (j - (cos.length - 1) / 2) * 0.5;
        x._x = c._x + 52 * Math.cos(a); x._y = c._y + 52 * Math.sin(a); x._cos = Math.cos(a);
      });
    });
    D.links.forEach((l) => {
      const a = CO[l.from], b = CO[l.to];
      svg += `<path d="M${a._x} ${a._y} Q${(a._x + b._x) / 2 + 20} ${(a._y + b._y) / 2 - 20} ${b._x} ${b._y}" fill="none" stroke="#eec443" stroke-width="1.2" stroke-dasharray="3 3" opacity="${on(a.cat) ? 0.9 : 0.25}"/>`;
    });
    D.cats.forEach((c) => {
      D.companies.filter((x) => x.cat === c.id).forEach((x) => {
        svg += `<line x1="${c._x}" y1="${c._y}" x2="${x._x}" y2="${x._y}" stroke="#79bcff" stroke-opacity="${on(c.id) ? 0.65 : 0.12}"/>`;
        const short = x.name.replace("（武汉）", "").replace("武汉总部", "").replace(/^武汉|^湖北/, "");
        const side = Math.abs(x._cos)>0.3;
        const left = x._cos<0;
        const labelX = side ? Math.max(10+short.length*10, Math.min(390-short.length*10,x._x+(left?-8:8))) : x._x;
        const nearEdge = side && (left ? labelX>x._x-7 : labelX<x._x+7);
        const topPair = !side && x._y < cy;
        const anchor = side || topPair ? (left?'end':'start') : 'middle';
        const labelY = x._y + (topPair ? 26 : side && !nearEdge ? 3 : nearEdge ? -10 : 16);
        svg += `<g class="sm-node" data-co="${x.id}" opacity="${on(c.id) ? 1 : 0.25}"><circle cx="${x._x}" cy="${x._y}" r="10" fill="transparent"/><circle cx="${x._x}" cy="${x._y}" r="${x.type === "企业" ? 3.2 : 4}" fill="#e1f3ff"${x.type === "企业" ? "" : ` stroke="${COLOR[c.id]}" stroke-width="2"`}/>` +
          (ST.cat===c.id ? `<text x="${topPair?x._x+(left?-3:3):labelX}" y="${labelY}" text-anchor="${anchor}" font-size="10" fill="#e1f3ff">${short}</text>` : "") + `</g>`;
      });
    });
    D.cats.forEach((c) => {
      svg += `<g class="sm-node${ST.cat===c.id?" active":""}" style="--glow:${COLOR[c.id]}" data-cat="${c.id}" opacity="${on(c.id) ? 1 : 0.4}"><circle cx="${c._x}" cy="${c._y}" r="${ST.cat === c.id ? 22 : 18}" fill="${COLOR[c.id]}"/>` +
        `<text x="${c._x}" y="${c._y + 5.5}" text-anchor="middle" font-size="15" font-weight="900" fill="#fff" style="font-family:var(--f-display)">${c.glyph}</text>` +
        `<text x="${c._x}" y="${c._y + (c._y > cy + 5 ? -27 : 35)}" text-anchor="middle" font-size="11" fill="#e1f3ff">${c.name}</text></g>`;
    });
    svg += `<circle class="sm-halo" cx="${cx}" cy="${cy}" r="48" fill="url(#warm)"/><circle cx="${cx}" cy="${cy}" r="26" fill="url(#smg)"/><text x="${cx}" y="${cy + 6}" text-anchor="middle" font-size="16" font-weight="900" fill="#433013" style="font-family:var(--f-display)">光谷</text>`;
    const box = el("div", { class: "starmap" }, [
      el("div", { class: "sm-cap" }, [el("b", { text: ST.cat ? CAT[ST.cat].name : "光谷产业结构" }), ST.cat ? "点星星看企业展厅" : "点产业看专题 · 实线为分类，虚线为长卷写明的关系"]),
    ]);
    // Stable sky across filter changes. Keep the small decorative dots behind the hit targets.
    const sky=Array.from({length:108},(_,i)=>{
      const x=(i*137+17)%400, y=52+(i*i*13+i*53)%318
      return `<circle cx="${x}" cy="${y}" r="${.45+i%4*.18}" opacity="${.16+i%5*.083}"/>`
    }).join("")
    box.insertAdjacentHTML("beforeend", `<svg viewBox="0 0 400 372" role="img" aria-label="产业星图"><defs><radialGradient id="smg" cx="36%" cy="28%" r="76%"><stop stop-color="#ffe597"/><stop offset="1" stop-color="#ffae42"/></radialGradient><radialGradient id="warm"><stop stop-color="#ffbe48"/><stop offset="1" stop-color="#ffbe48" stop-opacity="0"/></radialGradient></defs><g fill="#b8deff" pointer-events="none">${sky}</g><g transform="translate(0 28)">${svg}</g></svg>`);
    box.querySelectorAll(".sm-node").forEach((g) => {
      g.addEventListener("click", () => { if (g.dataset.cat) { ST.cat = ST.cat === g.dataset.cat ? "" : g.dataset.cat; renderStar(); } else openHall(g.dataset.co); });
    });

    const c = ST.cat && CAT[ST.cat];
    const search = el("input", { type: "search", placeholder: "搜企业、技术、产业", value: ST.q, "aria-label": "搜索企业" });
    search.addEventListener("input", () => { ST.q = search.value.trim(); renderList(); });
    const coList = el("div", { class: "co-list" });
    function renderList() {
      const l = D.companies.filter((x) => (!ST.cat || x.cat === ST.cat) && (!ST.q || (x.name + x.role + x.intro + CAT[x.cat].name).includes(ST.q)));
      fill(coList, ...(l.length ? l.map(coItem) : [el("p", { class: "note", text: "没有找到。完整企业名录接入内容管理后台后补齐。" })]));
    }
    const top = v.scrollTop;
    fill(v, 
      vh("产业星图", "光谷产业结构 · 企业档案 · 数字展厅"),
      el("div", { class: "chips", style: "padding:0 var(--gut) 12px" }, [["", "全部"], ...D.cats.map((x) => [x.id, x.name])].map(([id, t]) =>
        el("button", { type: "button", class: "chip", "aria-pressed": String(ST.cat === id), onclick: () => { ST.cat = id; renderStar(); } }, t))),
      box,
      el("div", { class: "view-pad", style: "padding-top:18px" }, [
        c ? el("div", { class: "cat-card" }, [
          el("header", null, [el("span", { class: "badge is-on", style: `--b:${COLOR[c.id]}`, text: c.glyph }), el("b", { text: c.name + " 专题" })]),
          el("dl", null, [
            el("dt", { text: "展示内容" }), el("dd", { text: c.show }),
            el("dt", { text: "发展脉络" }), el("dd", { text: c.story }),
            el("dt", { text: "长卷节点" }), el("dd", null, el("div", { class: "actions" }, c.years.map((y) => el("button", { type: "button", class: "btn soft small", onclick: () => openStory(y) }, String(y))))),
          ]),
          el("p", { class: "note", text: "产业分类按甲方方案的 6 个方向组织，正式版以官方产业规划和企业资料为准。" }),
        ]) : el("p", { class: "note", text: "产业星图不只是企业名录：中心是光谷，6 颗大星是产业方向，小星是代表企业和科研平台（空心为平台）。点一颗看专题。" }),
        el("section", { class: "sec" }, [secH(c ? `${c.name} · 企业与平台` : "企业档案"), el("label", { class: "search" }, [ico("search"), search]), coList]),
        el("section", { class: "sec", id: "join" }, [
          el("div", { class: "join" }, [
            el("span", { class: "eyebrow", style: "color:#102a43", text: "FOR ENTERPRISES" }),
            el("b", { text: "光谷企业，来长卷里讲你的故事" }),
            el("p", { text: "公众基础体验免费；企业侧提供明确、可交付、可衡量的服务。" }),
            el("button", { type: "button", class: "btn", style: "justify-self:start;background:#1463e6;color:#fff", onclick: openJoin }, "提交合作意向"),
          ]),
          el("div", { class: "svc" }, [
            ["企业数字展厅", "档案、故事、多媒体，以及招聘、活动、咨询、参观预约入口"],
            ["长卷故事共创", "把企业故事画进长卷，做成绘本里的专题节点"],
            ["企业 AI 问答", "只用企业审核过的资料，回答产品、技术、招聘和参观问题"],
            ["产业专题与数据", "专题曝光、阅读和到访数据，按月给企业报告"],
          ].map(([t, d], i) => el("div", { class: "svc-item" }, [el("span", { class: "n", text: "0" + (i + 1) }), el("div", null, [el("b", { text: t }), el("p", { text: d })])]))),
          el("p", { class: "note", text: "服务内容为方案建议，价格和权益待定。" }),
        ]),
      ])
    );
    renderList();
    v.scrollTop = top;
    const selected = v.querySelector('.chips [aria-pressed="true"]');
    if (selected) selected.parentElement.scrollLeft = selected.offsetLeft - (v.clientWidth-selected.offsetWidth)/2;
  }
  function openJoin() {
    const picked = new Set();
    const name = el("input", { class: "search", style: "width:100%;padding:0 12px", placeholder: "企业名称", required: true });
    const who = el("input", { class: "search", style: "width:100%;padding:0 12px", placeholder: "联系人和电话" });
    const f = el("form", { class: "sec" }, [
      el("h2", { class: "chapter-title", style: "font-size:22px", text: "提交合作意向" }),
      name, who,
      el("div", { class: "note", text: "感兴趣的服务（可多选）" }),
      el("div", { class: "actions" }, ["企业数字展厅", "长卷故事共创", "企业 AI 问答", "产业专题与数据"].map((t) => {
        const b = el("button", { type: "button", class: "chip", "aria-pressed": "false", text: t });
        b.onclick = () => { picked.has(t) ? picked.delete(t) : picked.add(t); b.setAttribute("aria-pressed", String(picked.has(t))); };
        return b;
      })),
      el("button", { type: "submit", class: "btn" }, "提交"),
      el("p", { class: "note", text: "原型不会真的发送。正式版提交给运营方，审核后联系企业。" }),
    ]);
    f.addEventListener("submit", (e) => { e.preventDefault(); if (!name.value.trim()) { name.focus(); return; } closeSheet(); toast(`已记下「${name.value.trim()}」的意向（原型，未发送）`); });
    openSheet([closeX(), f]);
  }
  function openHall(id) {
    const co = CO[id];
    const c = CAT[co.cat];
    const ys = D.nodes.filter((n) => co.keys.some((k) => n.t.includes(k)));
    const poi = co.poi && POI[co.poi];
    const body = [
      el("div", { class: "hall-hero", style: `--hall:${COLOR[co.cat]}`, "data-glyph": c.glyph }, [
        el("div", { class: "actions" }, [el("span", { class: "tag", text: co.type }), el("span", { class: "tag", text: c.name }), el("span", { class: "tag", text: "示例展厅" })]),
        el("h1", { text: co.name }),
        el("p", { text: co.role }),
      ]),
      el("div", { class: "hall-body" }, [
        el("section", { class: "sec" }, [secH("企业档案"), el("dl", { class: "kv" }, [
          el("dt", { text: "简介" }), el("dd", { text: co.intro }),
          el("dt", { text: "产业分类" }), el("dd", { text: `${c.name} · ${co.role}` }),
          el("dt", { text: "地理位置" }), el("dd", null, poi ? el("button", { type: "button", class: "more", style: "color:var(--pine)", onclick: () => { openPoi(poi.id); } }, [`${poi.name}（地图上看）`]) : "待企业提供"),
          el("dt", { text: "官方链接" }), el("dd", { text: "待企业提供" }),
        ])]),
        el("section", { class: "sec" }, [secH("企业故事 · 长卷里的它"), ys.length
          ? el("div", { class: "tl" }, ys.map((n) => el("button", { type: "button", onclick: () => openStory(n.y) }, [el("span", { class: "yr", text: n.y }), el("span", { text: n.t })])))
          : el("p", { class: "note", text: "长卷原文里还没有这家企业的节点，可通过「长卷故事共创」补充。" })]),
        el("section", { class: "sec" }, [secH("多媒体"), el("div", { class: "media-row" }, ["宣传片", "产品图片", "技术动画"].map((t) => el("div", { class: "media", text: `${t} · 待企业提供` })))]),
        el("section", { class: "sec" }, [secH("和企业连接"), el("div", { class: "connect" }, [["briefcase", "招聘"], ["calendar", "活动报名"], ["chat", "产品咨询"], ["building", "参观预约"]].map(([i, t]) =>
          el("button", { type: "button", onclick: () => toast(`「${t}」入口由企业开通后可用（示例）`) }, [ico(i), t])))]),
        el("section", { class: "sec" }, [secH("企业 AI 问答"), el("div", { class: "sugs" }, [`${co.name}是做什么的？`, `${co.name}能参观吗？`, `${co.name}在招聘吗？`].map((q) =>
          el("button", { type: "button", text: q, onclick: () => openAI(q) })))]),
        el("div", { class: "audit" }, [
          el("b", { text: "内容管理" }),
          el("span", { text: "资料来源：《追光 50 年》长卷原文 + 公开信息摘要" }),
          el("span", { text: `更新时间：${D.meta.kbDate}` }),
          el("span", { text: "审核状态：待企业确认。企业或运营方提交更新，平台审核后发布。" }),
        ]),
        el("div", { class: "actions" }, [favBtn("co", id, co.name)]),
      ]),
    ];
    openPage(co.name, "企业数字展厅 · 示例", body);
  }

  star.leave=()=>{clearTimeout(toastT);if(speakingBtn)stopSpeak();star.leave=null}
  renderStar()
}
