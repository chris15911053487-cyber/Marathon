// 「跑进光谷长卷」3D 版：镜头跟在追光仔身后，沿 data.js 的 course 赛道往前跑（Three.js）。
// 独立演示页 journey3d.html 用；只在本地维护，原型里的产业地图 Tab 和 journey.js 都不动。
// 数据同 2D 版：points（站点）/ course（赛道折线）/ history.timeline 里带 km 的年份小路标。
// 样式复用 journey.css（HUD、区域卡片、年份卡片、按钮、开场页）。
//
// opt:
//   data         window.GGM_DATA
//   standalone   true 时显示开场页、空格键自动跑
//   bottomInset  底部被页面其他元素盖住的高度，按钮让位
//   onYear       (year) => 年份小路标卡片上点「在回顾里看」；不传则不显示这个按钮
// 返回 { goTo(km|站点id), showYear(年份), refresh() }
// 这一版不做：背面休闲指南、换成用户形象跑、打卡/详情/问追光仔回调（接口留着）。
(function () {
  "use strict";

  const ICON = {
    play: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M7 5v14l12-7z"/></svg>',
    pause: '<svg viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="5" width="4" height="14" rx="1"/><rect x="14" y="5" width="4" height="14" rx="1"/></svg>',
    reset: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 1 0 3-6.7"/><path d="M3 4v5h5"/></svg>',
  };

  const TEMPLATE = `
    <div class="jr-flip">
      <div class="jr-face jr-front">
        <div class="jr-scene" data-r="scene" aria-label="光谷马拉松 3D 长卷，拖动画面奔跑">
          <canvas data-r="cv" style="position:absolute;left:0;top:0;width:100%;height:100%;display:block"></canvas>
        </div>
        <div class="jr-bubble" data-r="bubble"></div>
        <div class="jr-hud" data-r="hud">
          <div class="jr-km"><span data-r="km">0.0</span><small data-r="kmSub"></small></div>
          <div class="jr-mm">
            <svg class="jr-minimap" data-r="minimap" aria-hidden="true"></svg>
            <div class="jr-mm-cap"><span>赛道示意 · 据官方赛道图</span><span data-r="zoneName"></span></div>
          </div>
        </div>
        <div class="jr-ymcard" data-r="ym" hidden aria-live="polite">
          <button type="button" class="jr-x" data-r="ymX" aria-label="关闭">✕</button>
          <b data-r="ymY"></b><span data-r="ymT"></span>
          <button type="button" class="jr-ym-go" data-r="ymGo">在回顾里看 →</button>
        </div>
        <div class="jr-card" data-r="card" aria-live="polite">
          <div class="jr-card-top"><span data-r="cChapter"></span><span class="jr-chip" data-r="cChip"></span></div>
          <div class="jr-card-mid"><h3 data-r="cTitle"></h3><div class="jr-stats" data-r="cStats"></div></div>
          <p data-r="cText" hidden></p>
        </div>
        <div class="jr-controls">
          <button type="button" class="jr-btn primary" data-r="autoBtn" aria-pressed="false"></button>
          <button type="button" class="jr-btn" data-r="resetBtn" aria-label="回到起点">${ICON.reset}</button>
        </div>
      </div>
    </div>`;

  const INTRO = `
    <div class="jr-intro" data-r="intro">
      <div class="jr-intro-box">
        <div class="jr-intro-kicker">2026 光谷马拉松 · 追光五十年</div>
        <h1>跑进光谷长卷 · 3D</h1>
        <p>镜头跟在追光仔身后，沿真实赛道从华科南大门一路向东，追着日出跑完 42.195 公里。<br>自动跑会在每一站停一下；也可以左拖或上滑画面自己跑，点路边的地标直接跑过去。</p>
        <button type="button" class="jr-btn primary" data-r="startBtn">出发</button>
      </div>
    </div>`;

  // 天色：随里程从黎明到白天。p, 天顶, 地平线, 远景, 远景2, 草地, 路面（和 journey.js 同一张表）
  const SKY = [
    [0.00, "#0b1838", "#3a2f6b", "#1c2a55", "#26386b", "#2e5146", "#323e57"],
    [0.12, "#1d2c6e", "#ff9a6b", "#3a3f78", "#51548c", "#4b7a5c", "#46506a"],
    [0.30, "#3f7fe0", "#ffd8a8", "#7f95c9", "#9fb0d8", "#7fb069", "#5c6780"],
    [0.65, "#3d97ef", "#d4ecff", "#9db8de", "#bccde8", "#86c06f", "#626d86"],
    [1.00, "#5b86e6", "#ffe0ad", "#9fb0dc", "#c3c9e6", "#8cbf6c", "#5f6a84"],
  ];
  const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const mix = (a, b, t) => "#" + hex(a).map((v, i) => Math.round(v + (hex(b)[i] - v) * t).toString(16).padStart(2, "0")).join("");
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const wrapPI = (a) => { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; };
  const easeBack = (p) => 1 + 2.70158 * Math.pow(p - 1, 3) + 1.70158 * Math.pow(p - 1, 2);

  const K = 0.34;        // 赛道图像素 → 世界单位
  const AUTO_V = 0.42;   // 自动跑：km/秒
  const STOP_MS = 3000;  // 自动跑到站停留
  const ROAD_W = 2.8, WALK_W = 4.2; // 路面、人行道半宽
  const GREEN = [17, 20.8]; // 生态大走廊：这一段换成树林
  const FONT = '"PingFang SC","Noto Sans SC","Microsoft YaHei",sans-serif';

  function fail(root, msg) {
    root.classList.add("jr");
    root.innerHTML = `<div style="position:absolute;inset:0;display:grid;place-items:center;padding:24px;text-align:center;line-height:1.8;font-size:14px">` +
      `<div>${esc(msg)}<br><a href="journey.html" style="color:#ffc65a;font-weight:700">改看 2D 版长卷 →</a></div></div>`;
    return { goTo() {}, showYear() { return false; }, refresh() {} };
  }

  function mount(root, opt) {
    const TH = window.THREE;
    if (!TH) return fail(root, "3D 组件没有加载出来（需要联网加载 Three.js）。");
    const D = opt.data, P = D.points, TOTAL = D.race.distanceKm;
    const YM = ((D.history && D.history.timeline) || []).filter((x) => x.km != null).map((x) => ({ y: x.y, t: x.t, km: x.km }));
    root.classList.add("jr");
    root.style.setProperty("--jr-inset", (opt.bottomInset || 0) + "px");
    root.innerHTML = TEMPLATE + (opt.standalone ? INTRO : "");
    const R = {};
    root.querySelectorAll("[data-r]").forEach((n) => (R[n.dataset.r] = n));

    let renderer;
    try { renderer = new TH.WebGLRenderer({ canvas: R.cv, antialias: true }); } catch (e) { return fail(root, "这个浏览器打不开 WebGL，3D 版没法显示。"); }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));

    // ---------- 赛道：折线补齐里程 → 平滑曲线 ----------
    const COURSE = D.course.map((p) => p.slice());
    for (let i = 0; i < COURSE.length - 1;) {
      let j = i + 1;
      while (COURSE[j][2] == null) j++;
      const seg = [];
      let total = 0;
      for (let k = i; k < j; k++) { const d = Math.hypot(COURSE[k + 1][0] - COURSE[k][0], COURSE[k + 1][1] - COURSE[k][1]); seg.push(d); total += d; }
      let acc = 0;
      for (let k = i + 1; k < j; k++) { acc += seg[k - i - 1]; COURSE[k][2] = COURSE[i][2] + (COURSE[j][2] - COURSE[i][2]) * acc / total; }
      i = j;
    }
    function courseAt(km) { // 小地图用：赛道图平面坐标
      for (let i = 1; i < COURSE.length; i++) {
        const a = COURSE[i - 1], b = COURSE[i];
        if (km <= b[2]) { const t = (km - a[2]) / ((b[2] - a[2]) || 1); return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; }
      }
      const l = COURSE[COURSE.length - 1];
      return [l[0], l[1]];
    }
    const curve = new TH.CatmullRomCurve3(COURSE.map((p) => new TH.Vector3(p[0] * K, 0, p[1] * K)), false, "centripetal");
    // 里程 → 曲线参数：先找到相邻的赛道点，再在曲线上插值，站点里程和位置一一对应
    function uAt(km) {
      km = clamp(km, 0, TOTAL);
      let i = 1;
      while (i < COURSE.length - 1 && km > COURSE[i][2]) i++;
      const a = COURSE[i - 1], b = COURSE[i];
      return (i - 1 + clamp((km - a[2]) / ((b[2] - a[2]) || 1), 0, 1)) / (COURSE.length - 1);
    }
    const posAt = (km, out) => curve.getPoint(uAt(km), out || new TH.Vector3());
    function tanAt(km, out) {
      const t = posAt(Math.min(TOTAL, km + 0.03)).sub(posAt(Math.max(0, km - 0.03)));
      t.y = 0;
      if (t.lengthSq() < 1e-9) t.set(1, 0, 0); else t.normalize();
      return out ? out.copy(t) : t;
    }
    const rightOf = (t) => new TH.Vector3(-t.z, 0, t.x);
    // 面朝赛道后方（镜头方向）摆放：局部 +Z 朝向跑来的方向，局部 +X 是赛道右手边
    const orient = (g, t) => { g.rotation.y = Math.atan2(-t.x, -t.z); };

    const DS = []; // 赛道密采样：路面、路边布景用
    for (let km = -0.4; km <= TOTAL + 0.4; km += 0.04) {
      const p = posAt(km), t = tanAt(km);
      DS.push({ km, p, t, r: rightOf(t) });
    }
    const cell = (x, z) => Math.floor(x / 20) + "," + Math.floor(z / 20);
    const grid = new Map();
    DS.forEach((s) => { const k = cell(s.p.x, s.p.z); (grid.get(k) || grid.set(k, []).get(k)).push(s.p); });
    function nearRoad(x, z, d) { // (x,z) 到赛道的距离是否小于 d
      const cx = Math.floor(x / 20), cz = Math.floor(z / 20);
      for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
        const a = grid.get((cx + i) + "," + (cz + j));
        if (a) for (const p of a) if ((p.x - x) * (p.x - x) + (p.z - z) * (p.z - z) < d * d) return true;
      }
      return false;
    }

    // ---------- 场景、灯光、天空 ----------
    const scene = new TH.Scene();
    scene.fog = new TH.Fog("#3a2f6b", 40, 175);
    const camera = new TH.PerspectiveCamera(55, 1, 0.3, 2500);
    const hemi = new TH.HemisphereLight("#ffffff", "#8aa08a", 0.8);
    const sunLight = new TH.DirectionalLight("#ffd8a8", 0.5);
    scene.add(hemi, sunLight);

    const skyMat = new TH.ShaderMaterial({
      side: TH.BackSide, depthWrite: false, fog: false,
      uniforms: { top: { value: new TH.Color() }, bot: { value: new TH.Color() } },
      vertexShader: "varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader: "uniform vec3 top; uniform vec3 bot; varying vec3 vP; void main(){ float h = normalize(vP).y; gl_FragColor = vec4(mix(bot, top, smoothstep(0.0, 0.5, h)), 1.0); }",
    });
    const sky = new TH.Mesh(new TH.SphereGeometry(900, 24, 14), skyMat);
    sky.frustumCulled = false; sky.renderOrder = -10;
    scene.add(sky);

    const starGeo = new TH.BufferGeometry(), sp = [];
    for (let i = 0; i < 520; i++) {
      const a = Math.random() * Math.PI * 2, e = Math.asin(0.06 + Math.random() * 0.94);
      sp.push(Math.cos(a) * Math.cos(e) * 700, Math.sin(e) * 700, Math.sin(a) * Math.cos(e) * 700);
    }
    starGeo.setAttribute("position", new TH.Float32BufferAttribute(sp, 3));
    const stars = new TH.Points(starGeo, new TH.PointsMaterial({ color: "#ffffff", size: 2.2, sizeAttenuation: false, transparent: true, fog: false, depthWrite: false }));
    stars.frustumCulled = false; stars.renderOrder = -9;
    scene.add(stars);

    function canvasTex(w, h, draw) {
      const c = document.createElement("canvas");
      c.width = w; c.height = h;
      draw(c.getContext("2d"), w, h);
      const t = new TH.CanvasTexture(c);
      t.anisotropy = 4;
      return t;
    }
    const roundRect = (g, x, y, w, h, r) => { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); };
    const sunTex = canvasTex(256, 256, (g) => {
      const gr = g.createRadialGradient(128, 128, 0, 128, 128, 128);
      gr.addColorStop(0, "rgba(255,247,220,1)"); gr.addColorStop(0.2, "rgba(255,247,220,1)");
      gr.addColorStop(0.24, "rgba(255,210,122,0.95)"); gr.addColorStop(0.5, "rgba(255,170,80,0.3)"); gr.addColorStop(1, "rgba(255,150,60,0)");
      g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
    });
    const sun = new TH.Sprite(new TH.SpriteMaterial({ map: sunTex, transparent: true, depthWrite: false, fog: false }));
    sun.scale.set(230, 230, 1); sun.frustumCulled = false; sun.renderOrder = -8;
    scene.add(sun);

    // ---------- 地面、人行道、路面、中线 ----------
    const ground = new TH.Mesh(new TH.PlaneGeometry(4000, 4000).rotateX(-Math.PI / 2), new TH.MeshLambertMaterial({ color: "#2e5146", depthWrite: false }));
    ground.renderOrder = -4; ground.frustumCulled = false;
    scene.add(ground);
    function ribbon(halfW, y, vLen) {
      const pos = [], uv = [], idx = [];
      let acc = 0;
      DS.forEach((s, i) => {
        if (i) acc += s.p.distanceTo(DS[i - 1].p);
        const v = acc / vLen;
        pos.push(s.p.x - s.r.x * halfW, y, s.p.z - s.r.z * halfW, s.p.x + s.r.x * halfW, y, s.p.z + s.r.z * halfW);
        uv.push(0, v, 1, v);
        if (i) { const a = (i - 1) * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
      });
      const g = new TH.BufferGeometry();
      g.setAttribute("position", new TH.Float32BufferAttribute(pos, 3));
      g.setAttribute("uv", new TH.Float32BufferAttribute(uv, 2));
      g.setIndex(idx);
      g.computeVertexNormals();
      return g;
    }
    const walkMat = new TH.MeshLambertMaterial({ color: "#c9d3e3", side: TH.DoubleSide, depthWrite: false });
    const roadMat = new TH.MeshLambertMaterial({ color: "#323e57", side: TH.DoubleSide, depthWrite: false });
    const dashTex = canvasTex(8, 64, (g) => { g.fillStyle = "#fff"; g.fillRect(0, 0, 8, 34); });
    dashTex.wrapS = dashTex.wrapT = TH.RepeatWrapping;
    const edgeTex = canvasTex(64, 4, (g) => { g.fillStyle = "rgba(255,255,255,0.9)"; g.fillRect(0, 0, 3, 4); g.fillRect(61, 0, 3, 4); });
    const mkLayer = (geo, mat, order) => { const m = new TH.Mesh(geo, mat); m.renderOrder = order; m.frustumCulled = false; scene.add(m); return m; };
    mkLayer(ribbon(WALK_W, 0, 10), walkMat, -3);
    mkLayer(ribbon(ROAD_W, 0, 10), roadMat, -2);
    mkLayer(ribbon(0.11, 0.02, 3.2), new TH.MeshBasicMaterial({ map: dashTex, transparent: true, depthWrite: false, opacity: 0.85 }), 1);
    mkLayer(ribbon(ROAD_W - 0.05, 0.02, 10), new TH.MeshBasicMaterial({ map: edgeTex, transparent: true, depthWrite: false, opacity: 0.6, side: TH.DoubleSide }), 1);

    // ---------- 里程牌、拱门 ----------
    const poleMat = new TH.MeshLambertMaterial({ color: "#8d97b0" });
    function kmSign(k) {
      const big = k % 5 === 0, g = new TH.Group();
      const tex = canvasTex(160, 80, (c) => {
        c.fillStyle = big ? "#ff7a3d" : "#16254a"; roundRect(c, 4, 4, 152, 72, 14); c.fill();
        c.fillStyle = "#fff"; c.font = `700 ${big ? 50 : 44}px "Barlow Condensed","Arial Narrow",sans-serif`; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(k + "K", 80, 42);
      });
      const h = big ? 3.4 : 2.2, w = big ? 2.4 : 1.5;
      const pole = new TH.Mesh(new TH.CylinderGeometry(0.06, 0.06, h, 6), poleMat);
      pole.position.y = h / 2;
      const plate = new TH.Mesh(new TH.PlaneGeometry(w, w / 2), new TH.MeshBasicMaterial({ map: tex, transparent: true }));
      plate.position.set(0, h + w * 0.2, 0.05);
      g.add(pole, plate);
      return g;
    }
    for (let k = 1; k < TOTAL; k++) {
      const t = tanAt(k), p = posAt(k).addScaledVector(rightOf(t), WALK_W + 0.9);
      const m = kmSign(k);
      m.position.copy(p); orient(m, t);
      scene.add(m);
    }
    const archMat = new TH.MeshLambertMaterial({ color: "#2f5bff" }), archTrim = new TH.MeshLambertMaterial({ color: "#ff7a3d" });
    function arch(z) {
      const g = new TH.Group(), t = tanAt(z.km), half = WALK_W + 0.6;
      [-1, 1].forEach((s) => {
        const pl = new TH.Mesh(new TH.BoxGeometry(0.8, 7.2, 0.8), archMat);
        pl.position.set(s * half, 3.6, 0);
        const ft = new TH.Mesh(new TH.BoxGeometry(1.1, 0.5, 1.1), archTrim);
        ft.position.set(s * half, 0.25, 0);
        g.add(pl, ft);
      });
      const beam = new TH.Mesh(new TH.BoxGeometry(half * 2 + 1.6, 2.1, 0.8), archMat);
      beam.position.y = 7.2;
      const trim = new TH.Mesh(new TH.BoxGeometry(half * 2 + 1.8, 0.3, 0.9), archTrim);
      trim.position.y = 8.35;
      const tex = canvasTex(1024, 160, (c) => {
        c.fillStyle = "#0b1838"; c.fillRect(0, 0, 1024, 160);
        c.fillStyle = "#ffc65a"; c.font = `900 84px ${FONT}`; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(z.arch, 512, 86);
      });
      const face = new TH.Mesh(new TH.PlaneGeometry(half * 2 + 0.6, 1.8), new TH.MeshBasicMaterial({ map: tex }));
      face.position.set(0, 7.2, 0.42);
      g.add(beam, trim, face);
      g.position.copy(posAt(z.km)); orient(g, t);
      scene.add(g);
    }
    P.forEach((z) => { if (z.arch) arch(z); });

    // ---------- 城市：楼群（夜里亮窗）、树 ----------
    let seed = 11;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const nightU = { value: 1 };
    const bMat = new TH.MeshLambertMaterial({ color: "#26386b" });
    bMat.onBeforeCompile = (sh) => {
      sh.uniforms.uNight = nightU;
      sh.vertexShader = "varying vec3 vWp;\n" + sh.vertexShader.replace("#include <begin_vertex>",
        "#include <begin_vertex>\n vec4 wp4 = vec4(transformed, 1.0);\n #ifdef USE_INSTANCING\n wp4 = instanceMatrix * wp4;\n #endif\n vWp = (modelMatrix * wp4).xyz;");
      sh.fragmentShader = "varying vec3 vWp; uniform float uNight;\n" + sh.fragmentShader.replace("#include <emissivemap_fragment>",
        `#include <emissivemap_fragment>
        vec3 fn = normalize(cross(dFdx(vWp), dFdy(vWp)));
        float wall = 1.0 - step(0.5, abs(fn.y));
        vec2 fh = normalize(vec2(-fn.z, fn.x) + vec2(1e-4));
        vec2 gc = vec2(dot(vWp.xz, fh) / 2.4, vWp.y / 3.0);
        vec2 gi = floor(gc), gf = fract(gc);
        float win = step(0.2, gf.x) * step(gf.x, 0.8) * step(0.3, gf.y) * step(gf.y, 0.74) * step(1.2, vWp.y);
        float rn = fract(sin(dot(gi, vec2(12.9898, 78.233))) * 43758.5453);
        float m = wall * win;
        diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * 0.55 + vec3(0.05, 0.1, 0.2), m * 0.8);
        totalEmissiveRadiance += mix(vec3(1.0, 0.78, 0.42), vec3(0.7, 0.85, 1.0), step(0.8, rn)) * m * step(0.45, rn) * uNight * 1.15;`);
    };
    const spots = P.map((z) => ({ x: posAt(z.km).x, z: posAt(z.km).z }));
    const blds = [], trees = [];
    for (let km = -0.6; km < TOTAL + 0.8; km += 0.06) {
      const s = DS[Math.round((km + 0.4) / 0.04)] || DS[DS.length - 1];
      const dens = Math.max(Math.exp(-Math.pow((km - 1.5) / 2.6, 2)), 0.85 * Math.exp(-Math.pow((km - 41.5) / 3.2, 2)), 0.5 * Math.exp(-Math.pow((km - 21.1) / 1.6, 2)));
      const inGreen = km > GREEN[0] && km < GREEN[1];
      for (const side of [-1, 1]) for (let layer = 0; layer < 2; layer++) {
        const off = 16 + rnd() * 12 + layer * 17;
        const x = s.p.x + s.r.x * side * off + s.t.x * (rnd() - 0.5) * 4, z = s.p.z + s.r.z * side * off + s.t.z * (rnd() - 0.5) * 4;
        if (nearRoad(x, z, 14.5) || spots.some((q) => Math.hypot(q.x - x, q.z - z) < 24)) continue;
        if (inGreen && rnd() < 0.85) continue; // 生态走廊：留给树
        const w = 3 + rnd() * 5, d = 3 + rnd() * 5;
        const h = (5 + rnd() * 13) * (1 + dens * 2.4) * (layer ? 1.35 : 1) * (rnd() < 0.12 ? 1.7 : 1);
        blds.push({ x, z, w, d, h, ry: Math.atan2(s.t.x, s.t.z) + (rnd() - 0.5) * 0.25 });
      }
      // 树：路边零星，生态大走廊成林
      const n = inGreen ? 5 : (rnd() < 0.5 ? 1 : 0);
      for (let i = 0; i < n; i++) {
        const side = rnd() < 0.5 ? -1 : 1, off = inGreen ? 7 + rnd() * 32 : 7 + rnd() * 6;
        const x = s.p.x + s.r.x * side * off + s.t.x * (rnd() - 0.5) * 3, z = s.p.z + s.r.z * side * off + s.t.z * (rnd() - 0.5) * 3;
        if (nearRoad(x, z, 5.6)) continue;
        trees.push({ x, z, s: 0.8 + rnd() * 0.9 });
      }
    }
    const dummy = new TH.Object3D(), col = new TH.Color();
    const bIm = new TH.InstancedMesh(new TH.BoxGeometry(1, 1, 1), bMat, blds.length);
    blds.forEach((b, i) => {
      dummy.position.set(b.x, b.h / 2, b.z); dummy.rotation.set(0, b.ry, 0); dummy.scale.set(b.w, b.h, b.d); dummy.updateMatrix();
      bIm.setMatrixAt(i, dummy.matrix);
      const v = 0.82 + rnd() * 0.32;
      bIm.setColorAt(i, col.setRGB(v, v * (0.97 + rnd() * 0.06), v * (1 + rnd() * 0.08)));
    });
    bIm.frustumCulled = false;
    scene.add(bIm);
    const leafMat = new TH.MeshLambertMaterial({ color: "#3f9b6a" });
    const leafIm = new TH.InstancedMesh(new TH.ConeGeometry(1.1, 2.8, 7).translate(0, 2.4, 0), leafMat, trees.length);
    const trunkIm = new TH.InstancedMesh(new TH.CylinderGeometry(0.14, 0.18, 1.2, 5).translate(0, 0.6, 0), new TH.MeshLambertMaterial({ color: "#6b5844" }), trees.length);
    trees.forEach((tr, i) => {
      dummy.position.set(tr.x, 0, tr.z); dummy.rotation.set(0, rnd() * 6, 0); dummy.scale.setScalar(tr.s); dummy.updateMatrix();
      leafIm.setMatrixAt(i, dummy.matrix); trunkIm.setMatrixAt(i, dummy.matrix);
      const v = 0.8 + rnd() * 0.45;
      leafIm.setColorAt(i, col.setRGB(v * 0.9, v, v * (0.85 + rnd() * 0.2)));
    });
    leafIm.frustumCulled = trunkIm.frustumCulled = false;
    scene.add(leafIm, trunkIm);

    // ---------- 站点地标：路边立牌，跑近时从地面长出来 ----------
    const loader = new TH.TextureLoader();
    function tagSprite(z, big) {
      const tex = canvasTex(400, 112, (c) => {
        c.fillStyle = "rgba(11,24,56,0.82)"; roundRect(c, 4, 4, 392, 104, 52); c.fill();
        c.strokeStyle = "rgba(255,255,255,0.25)"; c.lineWidth = 3; c.stroke();
        c.fillStyle = "#ffc65a"; c.beginPath(); c.arc(58, 56, 40, 0, 7); c.fill();
        c.fillStyle = "#2a1200"; c.font = `900 46px ${FONT}`; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(z.glyph, 58, 60);
        c.fillStyle = "#fff"; c.font = `700 42px ${FONT}`; c.textAlign = "left"; c.fillText(z.tag, 112, 60, 270);
      });
      const s = new TH.Sprite(new TH.SpriteMaterial({ map: tex, transparent: true, depthWrite: false }));
      const w = big ? 8.4 : 6.6;
      s.scale.set(w, w * 112 / 400, 1);
      return s;
    }
    const LM = []; // 有地标插画的站点
    P.forEach((z, i) => {
      if (!z.img) return;
      const L = { z, i, alive: false, t0: 0, k: 0, H: z.h * 60, W: 0 };
      const mat = new TH.MeshBasicMaterial({ transparent: false, alphaTest: 0.5, side: TH.DoubleSide });
      L.mesh = new TH.Mesh(new TH.PlaneGeometry(1, 1).translate(0, 0.5, 0), mat);
      L.mesh.scale.set(L.H, L.H, 1);
      L.tag = tagSprite(z, true);
      L.ring = new TH.Mesh(new TH.RingGeometry(0.7, 1, 48).rotateX(-Math.PI / 2), new TH.MeshBasicMaterial({ color: "#ffc65a", transparent: true, opacity: 0, depthWrite: false }));
      L.ring.renderOrder = 2;
      loader.load("assets/journey/" + z.img + ".png", (tex) => {
        tex.anisotropy = 4;
        mat.map = tex; mat.needsUpdate = true;
        L.W = L.H * tex.image.width / tex.image.height;
        L.mesh.scale.set(L.W, L.H, 1);
        place(L);
      });
      scene.add(L.mesh, L.tag, L.ring);
      L.mesh.userData.km = z.km;
      LM.push(L);
    });
    function place(L) { // 站点放在路的一侧，左右交替；宽度加载后再算偏移
      const t = tanAt(L.z.km), side = L.i % 2 ? 1 : -1, off = WALK_W + 6 + (L.W || L.H * 0.8) * 0.5;
      const p = posAt(L.z.km).addScaledVector(rightOf(t), side * off);
      L.mesh.position.copy(p); L.ring.position.set(p.x, 0.06, p.z); L.ring.userData.base = Math.max(L.W, 8) * 0.7;
      L.tag.position.set(p.x, L.H + 1.6, p.z);
    }
    LM.forEach(place);
    // 起点/半程/终点只有拱门，没有地标插画，加一块文字牌立在路边
    P.forEach((z) => {
      if (z.img) return;
      const t = tanAt(z.km), p = posAt(z.km).addScaledVector(rightOf(t), WALK_W + 3.2);
      const s = tagSprite(z, false);
      s.position.set(p.x, 3.6, p.z);
      scene.add(s);
    });

    // ---------- 年份小路标 ----------
    const ymTex = (lit, y) => canvasTex(256, 128, (c) => {
      c.fillStyle = lit ? "#ff9a3d" : "rgba(40,52,84,0.9)"; roundRect(c, 10, 22, 236, 84, 22); c.fill();
      c.strokeStyle = "rgba(255,255,255,0.5)"; c.lineWidth = 4; c.stroke();
      c.fillStyle = lit ? "#2a1200" : "#dfe6f7"; c.font = `700 62px "Barlow Condensed","Arial Narrow",sans-serif`; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(y, 128, 66);
    });
    const ymHit = [], YS = 2.4;
    YM.forEach((m, i) => {
      const t = tanAt(m.km), p = posAt(m.km).addScaledVector(rightOf(t), (i % 2 ? 1 : -1) * (WALK_W + 2.6));
      const pole = new TH.Mesh(new TH.CylinderGeometry(0.05, 0.05, 2.8, 5), poleMat);
      pole.position.set(p.x, 1.4, p.z);
      m.off = ymTex(false, m.y); m.on = ymTex(true, m.y);
      m.sprite = new TH.Sprite(new TH.SpriteMaterial({ map: m.off, transparent: true, depthWrite: false }));
      m.sprite.scale.set(YS, YS / 2, 1); m.sprite.position.set(p.x, 3.6, p.z);
      m.sprite.userData.ym = i;
      scene.add(pole, m.sprite);
      ymHit.push(m.sprite);
    });

    // ---------- 追光仔（低多边形 3D 版） ----------
    function makeRunner() {
      const g = new TH.Group(), body = new TH.Group();
      const prof = [], BR = 0.56, cy = 0.56;
      for (let a = -90; a <= 22; a += 8) { const r = a * Math.PI / 180; prof.push(new TH.Vector2(Math.max(0.001, BR * Math.cos(r)), cy + BR * Math.sin(r))); }
      const p0 = prof[prof.length - 1].clone(), c1 = new TH.Vector2(p0.x - 0.26, p0.y + 0.65), p2 = new TH.Vector2(0.001, 2.15);
      for (let i = 1; i <= 9; i++) { const t = i / 9, u = 1 - t; prof.push(new TH.Vector2(u * u * p0.x + 2 * u * t * c1.x + t * t * p2.x, u * u * p0.y + 2 * u * t * c1.y + t * t * p2.y)); }
      const radiusAt = (y) => { for (let i = 1; i < prof.length; i++) if (prof[i].y >= y) { const a = prof[i - 1], b = prof[i]; return a.x + (b.x - a.x) * (y - a.y) / ((b.y - a.y) || 1); } return 0; };
      const geo = new TH.LatheGeometry(prof, 28), pa = geo.attributes.position, cols = [];
      const cB = new TH.Color("#ff7a3d"), cM = new TH.Color("#ffc65a"), cT = new TH.Color("#fff6d6"), cc = new TH.Color();
      for (let i = 0; i < pa.count; i++) {
        const t = clamp(pa.getY(i) / 2.15, 0, 1);
        (t < 0.5 ? cc.copy(cB).lerp(cM, t / 0.5) : cc.copy(cM).lerp(cT, (t - 0.5) / 0.5));
        cols.push(cc.r, cc.g, cc.b);
      }
      geo.setAttribute("color", new TH.Float32BufferAttribute(cols, 3));
      body.add(new TH.Mesh(geo, new TH.MeshLambertMaterial({ vertexColors: true, emissive: "#ff7a3d", emissiveIntensity: 0.4 })));
      const dark = new TH.MeshBasicMaterial({ color: "#0b1838" }), white = new TH.MeshBasicMaterial({ color: "#fff" });
      [-1, 1].forEach((s) => {
        const e = new TH.Mesh(new TH.SphereGeometry(0.085, 10, 8), dark);
        e.scale.set(1, 1.35, 0.55); e.position.set(s * 0.2, 0.74, Math.sqrt(Math.pow(radiusAt(0.74), 2) - 0.04) - 0.01);
        const h = new TH.Mesh(new TH.SphereGeometry(0.03, 6, 5), white);
        h.position.set(s * 0.2 + 0.025, 0.78, e.position.z + 0.045);
        const ch = new TH.Mesh(new TH.CircleGeometry(0.075, 10), new TH.MeshBasicMaterial({ color: "#ff5d6c", transparent: true, opacity: 0.45 }));
        ch.position.set(s * 0.37, 0.58, Math.sqrt(Math.pow(radiusAt(0.58), 2) - 0.137) + 0.01); ch.rotation.y = s * 0.6;
        body.add(e, h, ch);
      });
      const band = new TH.Mesh(new TH.TorusGeometry(radiusAt(1.18) + 0.015, 0.05, 8, 32).rotateX(Math.PI / 2), new TH.MeshLambertMaterial({ color: "#2f5bff", emissive: "#2f5bff", emissiveIntensity: 0.3 }));
      band.position.y = 1.18;
      body.add(band);
      const tails = [-1, 1].map((s) => {
        const t = new TH.Group(), m = new TH.Mesh(new TH.BoxGeometry(0.09, 0.02, 0.55).translate(0, 0, -0.27), new TH.MeshLambertMaterial({ color: "#2f5bff", emissive: "#2f5bff", emissiveIntensity: 0.3 }));
        t.add(m); t.position.set(s * 0.08, 1.18, -radiusAt(1.18)); t.userData.s = s;
        body.add(t);
        return t;
      });
      body.position.y = 0.24;
      g.add(body);
      const orange = new TH.MeshLambertMaterial({ color: "#ff7a3d" });
      const arms = [-1, 1].map((s) => {
        const a = new TH.Group();
        a.add(new TH.Mesh(new TH.CapsuleGeometry(0.075, 0.32, 4, 8).translate(0, -0.22, 0), orange));
        a.position.set(s * 0.56, 0.98, 0.02);
        body.add(a);
        return a;
      });
      const shoes = [-1, 1].map((s) => {
        const sh = new TH.Mesh(new TH.SphereGeometry(0.2, 12, 8).scale(0.85, 0.5, 1.35), new TH.MeshLambertMaterial({ color: s < 0 ? "#e8642c" : "#ff7a3d" }));
        sh.position.set(s * 0.22, 0.12, 0);
        g.add(sh);
        return sh;
      });
      const shadow = new TH.Mesh(new TH.CircleGeometry(1, 24).rotateX(-Math.PI / 2), new TH.MeshBasicMaterial({
        map: canvasTex(64, 64, (c) => { const gr = c.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, "rgba(0,0,0,0.5)"); gr.addColorStop(1, "rgba(0,0,0,0)"); c.fillStyle = gr; c.fillRect(0, 0, 64, 64); }),
        transparent: true, depthWrite: false }));
      shadow.position.y = 0.05; shadow.renderOrder = 2;
      const root3 = new TH.Group();
      g.scale.setScalar(1.45);
      shadow.scale.setScalar(1.1);
      root3.add(g, shadow);
      return { group: root3, body, arms, shoes, tails, shadow };
    }
    const hero = makeRunner();
    scene.add(hero.group);

    // ---------- 尺寸 ----------
    let W = 0, H = 0, PPK = 130;
    function resize() {
      const w = root.clientWidth, h = root.clientHeight;
      if (!w || !h || (w === W && h === H)) return;
      W = w; H = h; PPK = Math.max(90, W / 3);
      renderer.setSize(W, H, false);
      camera.aspect = W / H;
      camera.fov = W / H < 1 ? 68 : 52;
      camera.updateProjectionMatrix();
    }

    // ---------- 小地图（同 2D 版） ----------
    let mmLens = [], mmLen = 0;
    function buildMinimap() {
      const xs = COURSE.map((p) => p[0]), ys = COURSE.map((p) => p[1]);
      const minX = Math.min(...xs) - 14, maxX = Math.max(...xs) + 14, minY = Math.min(...ys) - 14, maxY = Math.max(...ys) + 14;
      R.minimap.setAttribute("viewBox", `${minX} ${minY} ${maxX - minX} ${maxY - minY}`);
      const d = "M" + COURSE.map((p) => p[0] + " " + p[1]).join(" L");
      R.minimap.innerHTML =
        `<path d="${d}" fill="none" stroke="rgba(255,255,255,0.25)" stroke-width="11" stroke-linejoin="round" stroke-linecap="round"/>` +
        `<path data-mm="lit" d="${d}" fill="none" stroke="#ff9a3d" stroke-width="11" stroke-linejoin="round" stroke-linecap="round"/>` +
        P.map((z) => { const [x, y] = courseAt(z.km); return `<circle cx="${x}" cy="${y}" r="9" fill="#9fb0d6"/>`; }).join("") +
        `<g data-mm="dot"><circle r="20" fill="#ffc65a" opacity="0.35"/><circle r="11" fill="#ffc65a" stroke="#fff" stroke-width="4"/></g>`;
      mmLens = [0];
      for (let i = 1; i < COURSE.length; i++) mmLens.push(mmLens[i - 1] + Math.hypot(COURSE[i][0] - COURSE[i - 1][0], COURSE[i][1] - COURSE[i - 1][1]));
      mmLen = mmLens[mmLens.length - 1];
      R.mmLit = R.minimap.querySelector('[data-mm="lit"]');
      R.mmDot = R.minimap.querySelector('[data-mm="dot"]');
      R.mmLit.style.strokeDasharray = mmLen + " " + mmLen;
    }
    function lenAt(km) {
      for (let i = 1; i < COURSE.length; i++) if (km <= COURSE[i][2]) {
        const a = COURSE[i - 1], b = COURSE[i], t = (km - a[2]) / ((b[2] - a[2]) || 1);
        return mmLens[i - 1] + (mmLens[i] - mmLens[i - 1]) * t;
      }
      return mmLen;
    }
    buildMinimap();

    // ---------- 天色 ----------
    const skyCols = { top: new TH.Color(), bot: new TH.Color() };
    function paintSky(p) {
      let i = 1;
      while (i < SKY.length - 1 && p > SKY[i][0]) i++;
      const a = SKY[i - 1], b = SKY[i], t = clamp((p - a[0]) / (b[0] - a[0]), 0, 1);
      const c = (k) => mix(a[k], b[k], t);
      skyMat.uniforms.top.value.set(c(1)); skyMat.uniforms.bot.value.set(c(2));
      scene.fog.color.set(c(2));
      ground.material.color.set(c(5));
      roadMat.color.set(c(6));
      walkMat.color.set(mix(c(6), "#e8edf6", 0.55));
      bMat.color.set(mix(c(4), "#ffffff", 0.12));
      leafMat.color.set(mix(c(5), "#3f9b6a", 0.5));
      const day = smooth(0, 0.3, p);
      nightU.value = 1 - smooth(0.04, 0.3, p);
      hemi.color.set(mix("#9fb0e8", "#ffffff", day)); hemi.groundColor.set(c(5)); hemi.intensity = 0.62 + 0.3 * day;
      sunLight.color.set(mix("#ff9a6b", "#fff1d6", day)); sunLight.intensity = 0.25 + 0.6 * day;
      stars.material.opacity = Math.max(0, 1 - p / 0.16);
      const rise = Math.min(1, p / 0.4), el = (5 + 52 * rise) * Math.PI / 180;
      sunDir.set(Math.cos(el), Math.sin(el), 0.25).normalize();
      sun.material.opacity = 1 - 0.25 * day;
    }
    const sunDir = new TH.Vector3();

    // ---------- 运动状态 ----------
    let km = 0, v = 0, auto = false, dragging = false, lastX = 0, lastY = 0, lastT = 0, dragV = 0, wheelUntil = 0, still = 0, finished = false;
    let stopIdx = 0, pauseUntil = 0, travel = null, zoneIdx = -2, countId = 0;
    let phase = 0, hyaw = 0, cyaw = 0, snap = true;
    const camPos = new TH.Vector3(), camLook = new TH.Vector3();
    const nextStop = () => { stopIdx = P.findIndex((z) => z.km > km + 0.01); if (stopIdx < 0) stopIdx = P.length; };

    // ---------- 区域卡片、数字滚动 ----------
    function currentZone() {
      let best = -1, bd = 1e9;
      P.forEach((z, i) => { const d = km - z.km; if (d > -0.9 && d < 2.4 && Math.abs(d) < bd) { bd = Math.abs(d); best = i; } });
      return best;
    }
    function updateZone() {
      const zi = currentZone();
      if (zi === zoneIdx) return;
      zoneIdx = zi;
      R.card.classList.remove("show");
      if (zi < 0) { R.zoneName.textContent = "向东奔跑中"; return; }
      const z = P[zi];
      R.zoneName.textContent = z.name;
      setTimeout(() => { if (zoneIdx === zi) fillCard(z); }, 160);
    }
    function fillCard(z) {
      R.cChapter.textContent = `第 ${P.indexOf(z) + 1} 站 · ${z.chapter}`;
      R.cChip.textContent = z.confirmed ? "官方赛道位置" : "示意位置";
      R.cChip.className = "jr-chip" + (z.confirmed ? " ok" : "");
      R.cTitle.textContent = z.name;
      const stats = (z.stats || []).slice(0, W < 440 ? 1 : 2);
      R.cStats.innerHTML = stats.map((s) => `<div class="jr-stat"><b>0</b>${s.unit ? `<i>${esc(s.unit)}</i>` : ""}<span>${esc(s.label)}</span></div>`).join("");
      countUp(stats);
      R.cText.hidden = !!stats.length;
      R.cText.textContent = z.story.split("。")[0] + "。";
      R.card.classList.add("show");
    }
    function countUp(stats) {
      const id = ++countId, t0 = performance.now(), els = R.cStats.querySelectorAll("b");
      const step = (t) => {
        if (id !== countId) return;
        const p = Math.min(1, (t - t0) / 1200), e = 1 - Math.pow(1 - p, 3);
        stats.forEach((s, k) => {
          const dec = (String(s.n).split(".")[1] || "").length, year = !dec && s.n > 1900 && s.n < 2100;
          const from = year ? s.n - 40 : 0;
          els[k].textContent = (from + (s.n - from) * e).toFixed(dec);
        });
        if (p < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    }

    // ---------- 年份小路标卡片：跑过时一闪而过，点路标卡片停住 ----------
    let ymIdx = -1, ymUntil = 0, ymPending = null;
    function showYearCard(i, pinned) {
      if (ymIdx >= 0) YM[ymIdx].sprite.scale.set(YS, YS / 2, 1);
      const m = YM[i];
      ymIdx = i;
      ymUntil = pinned ? Infinity : performance.now() + 2600;
      R.ymY.textContent = m.y;
      R.ymT.textContent = m.t;
      R.ymGo.hidden = !opt.onYear;
      R.ym.classList.toggle("is-pinned", pinned);
      R.ym.hidden = false;
      R.ym.style.animation = "none"; void R.ym.offsetWidth; R.ym.style.animation = "";
      m.sprite.scale.set(YS * 1.2, YS * 0.6, 1);
    }
    function hideYearCard() {
      if (ymIdx >= 0) YM[ymIdx].sprite.scale.set(YS, YS / 2, 1);
      ymIdx = -1;
      R.ym.hidden = true;
    }
    R.ymX.addEventListener("click", hideYearCard);
    R.ymGo.addEventListener("click", () => { if (ymIdx >= 0 && opt.onYear) opt.onYear(YM[ymIdx].y); });
    const restoreYM = () => YM.forEach((m) => { m.lit = m.km <= km; m.sprite.material.map = m.lit ? m.on : m.off; });
    function showYear(y) {
      const i = YM.findIndex((m) => m.y === +y);
      if (i < 0) return false;
      goTo(YM[i].km);
      ymPending = i;
      return true;
    }

    // ---------- 地标生长 ----------
    function updateLandmarks(now) {
      LM.forEach((L) => {
        const want = km > L.z.km - 1.3;
        if (want && !L.alive) { L.alive = true; L.t0 = L.instant ? -1e9 : now; if (!L.instant) L.ring.userData.t0 = now; }
        const p = L.alive ? clamp((now - L.t0) / 900, 0, 1) : 0;
        L.k = p;
        const day = 0.72 + 0.28 * smooth(0, 0.3, km / TOTAL);
        const sy = 0.78 + 0.22 * easeBack(p), gray = 0.4 + 0.6 * p;
        L.mesh.scale.y = L.H * sy;
        L.mesh.material.color.setRGB(gray * day, gray * day, gray * day * (1 + 0.1 * (1 - p)));
        L.mesh.rotation.y = Math.atan2(camera.position.x - L.mesh.position.x, camera.position.z - L.mesh.position.z);
        L.tag.position.y = L.H * sy + 1.6;
        L.tag.material.opacity = 0.55 + 0.45 * p;
        const rt = L.ring.userData.t0 != null ? (now - L.ring.userData.t0) / 1400 : 2;
        L.ring.material.opacity = rt < 1 ? (1 - rt) * 0.8 : 0;
        L.ring.scale.setScalar(2 + Math.min(1, Math.max(0, rt)) * (L.ring.userData.base || 8));
      });
    }
    function settleLandmarks() { LM.forEach((L) => { L.instant = true; L.alive = false; L.ring.userData.t0 = null; }); updateLandmarks(performance.now()); LM.forEach((L) => (L.instant = false)); }

    // ---------- 镜头与追光仔 ----------
    const tmp = new TH.Vector3(), fwdV = new TH.Vector3();
    function updateCamera(dt, now) {
      const rp = posAt(km), t = tanAt(km);
      // 镜头朝向：取前方一小段切线的加权平均，再平滑，避免过急弯时甩头
      fwdV.set(0, 0, 0);
      for (let i = 0; i < 5; i++) fwdV.addScaledVector(tanAt(km + i * 0.15, tmp), 1 - i * 0.18);
      if (fwdV.length() < 0.25) fwdV.copy(t);
      const targetYaw = Math.atan2(fwdV.x, fwdV.z);
      if (snap) { cyaw = targetYaw; hyaw = Math.atan2(t.x, t.z); } else cyaw += wrapPI(targetYaw - cyaw) * (1 - Math.exp(-3.4 * dt));
      const fw = new TH.Vector3(Math.sin(cyaw), 0, Math.cos(cyaw)), rt = new TH.Vector3(-fw.z, 0, fw.x);
      const wantPos = rp.clone().addScaledVector(fw, -10.5).addScaledVector(rt, 2.4); wantPos.y = 4.8;
      const wantLook = rp.clone().addScaledVector(fw, 9); wantLook.y = 1.8;
      const k = snap ? 1 : 1 - Math.exp(-7 * dt);
      camPos.lerp(wantPos, k); camLook.lerp(wantLook, k);
      camera.position.copy(camPos); camera.lookAt(camLook);
      snap = false;

      // 追光仔：沿赛道跑，停下来时转过身朝向镜头打招呼
      const moving = Math.abs(v) > 0.04 || now < wheelUntil;
      let target = Math.atan2(t.x, t.z) + (v < -0.04 ? Math.PI : 0);
      if (still > 0.5) target = Math.atan2(camera.position.x - rp.x, camera.position.z - rp.z);
      hyaw += wrapPI(target - hyaw) * (1 - Math.exp(-8 * dt));
      hero.group.position.copy(rp); hero.group.rotation.y = hyaw;
      if (moving) phase += dt * (9 + 15 * Math.min(1, Math.abs(v) / AUTO_V));
      const run = moving ? 1 : 0, sw = Math.sin(phase) * run;
      hero.body.position.y = 0.24 + (moving ? Math.abs(Math.cos(phase)) * 0.13 : Math.sin(now / 420) * 0.025);
      hero.body.rotation.x = moving ? 0.14 : 0;
      hero.shoes.forEach((s, i) => { const q = i ? -sw : sw; s.position.z = q * 0.4; s.position.y = 0.12 + Math.max(0, Math.cos(phase + (i ? Math.PI : 0))) * 0.2 * run; });
      hero.arms.forEach((a, i) => { a.rotation.x = (i ? sw : -sw) * 0.95 + (moving ? 0 : (i ? -0.12 : -0.12)); a.rotation.z = (i ? -1 : 1) * (0.12 + (moving ? 0 : 0.1)); });
      hero.tails.forEach((tl) => { tl.rotation.y = tl.userData.s * (0.22 + Math.sin(now / 160 + tl.userData.s) * 0.14); tl.rotation.x = -0.1 + Math.sin(now / 130) * 0.12 * (moving ? 1 : 0.4); });
      hero.shadow.scale.set(1.1 - Math.abs(Math.cos(phase)) * 0.12 * run, 1, 1.1 - Math.abs(Math.cos(phase)) * 0.12 * run);

      // 天空跟着镜头走
      sky.position.copy(camera.position); stars.position.copy(camera.position);
      sun.position.copy(camera.position).addScaledVector(sunDir, 700);
      sunLight.position.copy(sunDir).multiplyScalar(100);
      ground.position.set(camera.position.x, -0.01, camera.position.z);
    }
    const pv = new TH.Vector3();
    function screenOf(x, y, z) { pv.set(x, y, z).project(camera); return [(pv.x * 0.5 + 0.5) * W, (-pv.y * 0.5 + 0.5) * H]; }

    // ---------- 主循环 ----------
    function render(now) {
      R.km.textContent = km.toFixed(1);
      const [mx, my] = courseAt(km);
      R.mmDot.setAttribute("transform", `translate(${mx} ${my})`);
      R.mmLit.style.strokeDashoffset = mmLen - lenAt(km);
      updateZone();
    }
    function frame(t) {
      requestAnimationFrame(frame);
      const dt = Math.min(0.05, (t - (frame.t || t)) / 1000);
      frame.t = t;
      if (document.hidden || !root.offsetParent || !W) return;

      if (travel) {
        const p = Math.min(1, (t - travel.t0) / travel.dur), e = p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
        km = travel.from + (travel.to - travel.from) * e;
        v = p < 1 ? Math.sign(travel.to - travel.from) * 0.5 : 0;
        if (p >= 1) travel = null;
      } else if (dragging) v = dragV;
      else if (auto) {
        const z = P[stopIdx];
        if (t < pauseUntil) v = 0;
        else if (z && km >= z.km) { pauseUntil = t + STOP_MS; v = 0; km = z.km; stopIdx++; }
        else {
          const target = AUTO_V * (z ? Math.max(0.3, Math.min(1, (z.km - km) / 0.4)) : 1);
          v += (target - v) * Math.min(1, dt * 2.5);
        }
      } else v *= Math.pow(0.12, dt);
      if (!dragging && !travel) km += v * dt;
      if (km <= 0) { km = 0; if (v < 0) v = 0; }
      if (km >= TOTAL) { km = TOTAL; if (v > 0) v = 0; if (!finished) finish(); }
      if (km < TOTAL - 0.3 && finished) finished = false;

      const moving = Math.abs(v) > 0.04 || t < wheelUntil;
      still = moving ? 0 : still + dt;

      YM.forEach((m, i) => {
        if (m.lit || m.km > km) return;
        m.lit = true;
        m.sprite.material.map = m.on;
        if (!travel && v > 0 && ymUntil !== Infinity) showYearCard(i, false);
      });
      if (ymPending != null && !travel) { showYearCard(ymPending, true); ymPending = null; }
      if (ymIdx >= 0 && (t > ymUntil || Math.abs(YM[ymIdx].km - km) > 1.2)) hideYearCard();

      paintSky(km / TOTAL);
      updateCamera(dt, t);
      updateLandmarks(t);
      render(t);

      // 年份卡片、气泡跟着追光仔
      const hp = hero.group.position;
      if (!R.ym.hidden) {
        const [sx, sy] = screenOf(hp.x, 3.2, hp.z), left = clamp(sx + 26, 8, Math.max(8, W - 200));
        Object.assign(R.ym.style, { left: left + "px", bottom: Math.round(H - sy) + "px", maxWidth: Math.max(160, Math.min(260, W - left - 12)) + "px" });
      }
      if (still > 0.5 && zoneIdx >= 0 && R.ym.hidden) {
        const [sx, sy] = screenOf(hp.x, 3.6, hp.z);
        R.bubble.textContent = P[zoneIdx].say;
        R.bubble.style.left = clamp(sx, 90, W - 90) + "px";
        R.bubble.style.top = sy + "px";
        R.bubble.classList.add("show");
      } else R.bubble.classList.remove("show");

      renderer.render(scene, camera);
    }

    function finish() {
      finished = true;
      setAuto(false);
      const colors = ["#ff7a3d", "#ffc65a", "#2f5bff", "#10b47f", "#ffffff", "#e84a8a"];
      for (let i = 0; i < 90; i++) {
        const c = document.createElement("i");
        c.className = "jr-confetti";
        c.style.left = Math.random() * 100 + "%";
        c.style.background = colors[i % colors.length];
        c.style.setProperty("--dx", (Math.random() * 120 - 60) + "px");
        c.style.animationDuration = (2.2 + Math.random() * 2) + "s";
        c.style.animationDelay = Math.random() * 0.8 + "s";
        R.scene.append(c);
        setTimeout(() => c.remove(), 5200);
      }
    }

    // ---------- 输入：左拖/上滑往前跑，轻点地标跑过去，轻点年份路标看卡片 ----------
    const ray = new TH.Raycaster(), ndc = new TH.Vector2();
    let downX = 0, downY = 0, downT = 0;
    R.scene.addEventListener("pointerdown", (e) => {
      dragging = true; travel = null; dragV = 0; lastX = e.clientX; lastY = e.clientY; lastT = performance.now();
      downX = e.clientX; downY = e.clientY; downT = lastT;
      R.scene.classList.add("is-dragging");
      R.scene.setPointerCapture(e.pointerId);
      setAuto(false);
    });
    R.scene.addEventListener("pointermove", (e) => {
      if (!dragging) return;
      const now = performance.now(), d = (e.clientX - lastX) + (e.clientY - lastY), dts = Math.max(0.008, (now - lastT) / 1000);
      const dk = -d / PPK;
      km = clamp(km + dk, 0, TOTAL);
      dragV = dragV * 0.6 + (dk / dts) * 0.4;
      lastX = e.clientX; lastY = e.clientY; lastT = now;
    });
    const endDrag = (e) => {
      if (!dragging) return;
      dragging = false;
      if (e && e.type === "pointerup" && Math.hypot(e.clientX - downX, e.clientY - downY) < 6 && performance.now() - downT < 400) {
        const r = R.scene.getBoundingClientRect();
        ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
        ray.setFromCamera(ndc, camera);
        const ys = ray.intersectObjects(ymHit, false)[0], ls = ray.intersectObjects(LM.map((L) => L.mesh), false)[0];
        if (ys && (!ls || ys.distance < ls.distance)) showYearCard(ys.object.userData.ym, true);
        else if (ls) goTo(ls.object.userData.km);
      }
      R.scene.classList.remove("is-dragging");
      if (performance.now() - lastT > 80) dragV = 0;
      v = clamp(dragV, -1.2, 1.2);
    };
    R.scene.addEventListener("pointerup", endDrag);
    R.scene.addEventListener("pointercancel", endDrag);
    R.scene.addEventListener("wheel", (e) => {
      e.preventDefault();
      const d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
      km = clamp(km + d / PPK * 0.9, 0, TOTAL);
      v = d > 0 ? 0.05 : -0.05;
      wheelUntil = performance.now() + 180;
      travel = null;
      setAuto(false);
    }, { passive: false });
    addEventListener("keydown", (e) => {
      if (!root.offsetParent || /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
      if (e.key === "ArrowRight" || e.key === "ArrowUp") { v = 1.2; setAuto(false); }
      else if (e.key === "ArrowLeft" || e.key === "ArrowDown") { v = -1.2; setAuto(false); }
      else if (e.key === " " && opt.standalone && R.intro.classList.contains("hide")) { e.preventDefault(); setAuto(!auto); }
    });

    function setAuto(on) {
      if (on && !auto) { nextStop(); pauseUntil = 0; travel = null; }
      auto = on;
      R.autoBtn.setAttribute("aria-pressed", String(on));
      R.autoBtn.innerHTML = on ? ICON.pause + "暂停" : ICON.play + (km >= TOTAL ? "再跑一次" : "自动跑");
    }
    function resetRun() {
      km = 0; v = 0; travel = null; setAuto(false);
      LM.forEach((L) => { L.alive = false; L.ring.userData.t0 = null; });
      restoreYM();
      hideYearCard();
      zoneIdx = -2; snap = true;
    }
    R.autoBtn.addEventListener("click", () => {
      if (km >= TOTAL) resetRun();
      setAuto(!auto);
    });
    R.resetBtn.addEventListener("click", resetRun);
    if (R.startBtn) R.startBtn.addEventListener("click", () => { R.intro.classList.add("hide"); setAuto(true); });

    function goTo(target) {
      const z = typeof target === "string" ? P.find((p) => p.id === target) : null;
      const to = clamp(z ? z.km : +target, 0, TOTAL);
      if (R.intro) R.intro.classList.add("hide");
      setAuto(false);
      travel = { from: km, to, t0: performance.now(), dur: Math.max(700, Math.min(2600, Math.abs(to - km) * 110)) };
    }

    // ---------- 启动 ----------
    const jump = /km=([\d.]+)/.exec(location.hash);
    if (jump && opt.standalone) { km = Math.min(TOTAL, +jump[1]); R.intro.classList.add("hide"); }
    R.kmSub.innerHTML = `/ ${TOTAL} km`;
    setAuto(false);
    restoreYM();
    resize();
    if (window.ResizeObserver) new ResizeObserver(resize).observe(root);
    else addEventListener("resize", resize);
    paintSky(km / TOTAL);
    settleLandmarks();
    requestAnimationFrame(frame);

    return { goTo, showYear, refresh() {} };
  }

  window.GGM_JOURNEY3D = { mount };
})();
