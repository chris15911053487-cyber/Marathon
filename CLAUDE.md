# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## 项目现状

- `docs/mascot-concepts.html`：吉祥物 5 个方向的提案页（含 AI 绘图提示词），曾选定 A「追光仔」；2026-12-11 起追光仔改用项目方提供的「薄荷圆球 + 耳机」形象。
- `docs/后天开跑！武汉这场“马拉松”，跑了50年.html`：长江日报文章网页存档（图片未存下），赛事真实信息来源。
- `docs/马拉松NFC小程序开发专项推进会-20261201.md`：甲方需求会议转写稿（语音转文字，有错字，如「光伏」应为「光谷」、「ir」为口头语）及甲方补充说明。需求以此为准。
- `docs/待确认-地标与企业信息.md`：2026-12-11 核对地标名称和企业信息的结果，列出已改项和待向甲方确认项（34 km 插画写「电鹰科技」与「屏」站不符、4 张无文字插画待核、示例企业占位）。
- `docs/方案-文创与角色生成.md`：文创展示 + 用户描述生成角色的实施方案（2026-12-05 已实施）。2026-12-07 甲方调整：第三板块改为「产业」，文创挪进「我的」页。
- `digital/`：「数字光谷」改版原型（2026-12-14 起），按甲方《数字光谷_小程序产品框架.docx》（2026-12-11 讨论稿，在 `~/Documents/AI/过程讨论/武汉光谷马拉松/`）搭建，独立于 `h5/`，不改动 `h5/`。五块：首页（读长卷 / 问 AI / 去探索三条主路径）、01 数字绘本（2026-12-15 换成甲方给的光谷马拉松手绘长卷，当天又换成新版 `~/Documents/AI/过程讨论/武汉光谷马拉松/手绘长卷新.png`（52623×2501，文字改写、版面重排，去掉了 KM 路牌只剩路名牌），按高 1400 切成 `assets/scroll/s0–s14`；长卷按马拉松里程讲沿途地标，不再按年份：`data.js` 的 `stops` 是 32 段长卷文字（逐字抄录，`r` 为文字框位置；`seg` 和 `scroll.kms` 沿用上一版长卷的 KM 路牌换算，示意），`chapters` 按里程分 8 章（章名示意），已读进度按地标 id 记；4 档缩放、故事卡、浏览器合成语音讲述。旧长卷的 1976—2026 年份大事记保留在 `nodes`，只作「光谷大事记」故事卡，供光谷 AI 和产业星图引用）、02 光谷漫游（《城市休闲指南图》底图，附近/沿线/路线/打卡，模拟定位）、03 光谷 AI（全局浮动入口；`KB` 本地检索出编号资料，有 `sample` 能力时让模型只按资料回 JSON 并标来源，没有时本地拼答案；懂位置/懂需求/懂你（记忆）走本地规则；实时信息一律标「不确定」不编）、04 产业星图（6 个产业方向 + 企业星点，企业数字展厅子页，企业合作意向）、05 我的光谷（身份、兴趣、徽章、足迹、收藏、可改可删的 AI 记忆、分享卡）。数据全在 `data.js`（`window.DGG`），逻辑在 `app.js`，状态存 `localStorage` 的 `dgg-proto-v1`。`mascot.js` 从 `h5/` 复制。章节划分、路线、活动、共创专题、企业介绍为示意，待甲方确认。在线预览：https://claude.ai/artifact/M48rkMsahbPVUihvU1F5Ap ，改完后用 Artifact 工具重新发布 `digital/index.html`（`root` 设为 `digital/`，`files` 带上 css/js 和 `assets/` 下全部图片，`capabilities: {sample: {}}`）。
- `h5/`：V0 H5 可点击原型，纯静态页面，无构建步骤、无依赖、无测试。底部 Tab：你问我答（智能体）/ 产业地图（原「长卷」）/ 产业 / 我的；回顾面板在产业地图页里；「我的」分生活（吃喝玩乐 = 光谷休闲指南）/ 技能（青年夜校）/ 商城（纪念文创）三个板块，吃喝玩乐和文创是「我的」下面的二级页。

## 部署

Docker（nginx 静态服务）：`docker compose up -d --build`，访问 `:3301/`（数字光谷原型在 `:3301/digital/`），健康检查 `/healthz`。`Dockerfile` 在构建时给 `h5/*.html` 补上 `<!doctype>` 和 `<head>`（源文件按 Artifact 约定不写），nginx 配置在 `deploy/nginx.conf`。新增页面要同时加进 Dockerfile 的 for 循环。独立部署没有 `window.claude`，智能体走 `localReply` 本地回答。

代码仓库：git@github.com:chris15911053487-cyber/Marathon.git（公开仓库，main 分支）。

## H5 原型（h5/）

本地运行：`python3 -m http.server 8000 -d h5`，手机宽度打开 http://localhost:8000 。语法检查：`node --check h5/app.js h5/journey.js h5/journey3d.js h5/avatar.js`。

在线预览发布为 claude.ai Artifact：https://claude.ai/artifact/1ttuSA4gq2ASRSNvzPkmT8 。改完后用 Artifact 工具重新发布 `h5/index.html`，并把 `style.css`、`journey.css`、`data.js`、`mascot.js`、`avatar.js`、`journey.js`、`app.js` 和 `assets/journey/`（含 `history/`）、`assets/merch/` 下的图片放进 `files`，能力声明 `capabilities: {sample: {}}`。`index.html` 按 Artifact 约定不写 `<!doctype>/<html>/<head>/<body>`（发布时自动包裹）。

- `data.js`：全部业务数据。赛事信息、起终点和「追光五十年」主题来自 `docs/` 里的长江日报文章（2026-11-15 开跑，全程 42.195 km，华科南大门 → 未来科技城「马蹄莲」）。
  - `points`：长卷沿途 14 站，按里程排列，含「光芯屏端网」五站。`confirmed: true` 的位置（起点、光谷广场、生态大走廊、半程大悦城、终点）取自官方赛道图，其余为示意，待甲方确认。`milestones`（大事记）和 `stats`（滚动数字）摘自甲方《追光 50 年》长卷；企业冠名位（`sponsor`）、企业信息和跑马记录是示例。`aliases` 供智能体识别地点。
  - `course`：按官方赛道图描的折线 `[x, y, km]`，用于长卷顶部小地图。
  - `history`：长卷页里的回顾面板。`editions` 历届赛事目前只有本届（往届资料待主办方提供，按同样字段加入即可显示）；`timeline` 是 1976–2026 追光五十年大事记，按甲方长卷原文完整收录（含领导考察条目，不要删减），`img` 对应 `assets/journey/history/` 的照片（从长卷裁出），`point` 只有本届开跑那条（指向起点）；年份和地图站点的对应由 `app.js` 的 `stationOf` 按文字认（这一年的内容里提到了站点的地标名或 `co` 企业才算，2026-12-11 起不再手工按年份挂站点）；`km` 表示这一年没做成站点路牌，在长卷该里程的路边立年份小路标。49 条能在长卷上找到：31 条在站点路牌（`points[].milestones`，每站最多 3 块，文字是缩写），18 条是路边小路标；1976、1979、1982 三条光纤大事记只在回顾里（第一根光纤是武汉邮科院做的，和起点华科没有直接关系，2026-12-11 从起点移走，不要再挂回起点）（原型的产业地图不画这些，只有 `journey.html` 画）；`news` 来自长江日报文章。
  - `merch`：文创（「我的」页进入的二级页 `view-merch`，不占 Tab）。`items` 前四件（绘本、宣纸卷轴、徽章、帆布袋，`real: true`）和 `where` 购买渠道来自长江日报文章；「NFC 跑者卡」是示意（`real: false`）。`mock` 决定效果图画法（`app.js` 的 `MOCKS`），`photo` 填实拍图路径后替换效果图；`custom: true` 的可以叠用户形象做定制预览。价格文章没提，不要编。
  - `industry`：「产业」Tab。`cats` 产业类别（不再对应地图站点；企业和站点的对应只看 `points[].co`），`companies` 企业名录（先收《追光 50 年》长卷里出现的企业，介绍待企业确认；`keys` 用来在大事记里认出企业），`policies` 政策发布（`sample: true` 是示意「最新发布」，其余摘自长卷）。完整名录、最新政策、企业动态都要接内容管理后台。
  - `youth`：「我的」页的青年活动 · 武汉青年夜校。`link` 是甲方给的小程序短链；`courses` 是示例，真实课程待提供。
  - `leisure`：光谷休闲指南（「我的 · 生活」的吃喝玩乐；原型的地图上不再翻面，`journey.html` 仍在长卷背面）（甲方《城市休闲指南图》去掉图例），`spots` 的 `xy` 是底图缩放到 1600×465 时的像素，对准图上原有的编号标记。
- 视觉为「清新薄荷」版（`index.html` + `style.css`，2026-12-11 由「夜色追光」深蓝橙金改来，参照一张 AI 朗读助手的参考截图）：浅薄荷底、底部薄荷光（`--wash`），选中态和强调用薄荷绿 `--mint`，链接和数字用天蓝 `--brand`，品牌块用 `--hero`（变量名 `--night*` 沿用，现在是浅色块）；长卷起点天色改成清晨浅蓝。曾有「号码布 · 追光护照」日间版（`bib.html` + `bib.css`）和竖版 SVG 闯关地图，已删除，需要时可从 git 历史找回。
- `journey.js` + `journey.css`：「跑进光谷长卷」引擎（对应 12-03 会议的「长轴地图」，原型里叫「产业地图」）。原型传 `timeline: false`：甲方要求时间轴不放地图上，站点大事记路牌和年份小路标都不画（`journey.html` 仍然画）；`frontName` 改正面叫法，原型传 `leisure: false`：地图不翻面、不显示「吃喝玩乐」按钮。`GGM_JOURNEY.mount(root, opt)` 在 root 里画出正面长卷和背面休闲指南，返回 `goTo(km|站点id)`、`showYear(年份)`、`showLeisure({cat, code})`、`showScroll()`、`refresh()`；`GGM_JOURNEY.leisure(root, opt)` 单独挂载休闲指南（`leisureUI`，原型「我的」里的吃喝玩乐用），返回 `show({cat, code})`。区域卡片在站点有 `co` 时只介绍这家企业。原型线路页和 `journey.html` 共用。类名、CSS 变量都带 `jr-` 前缀，避免和 `style.css` 冲突。
  - 正面：追光仔固定在画面左侧，远景/中景/赛道/前景按 `F` 里的系数视差移动，天色随里程变化。跑进区域时地标从灰色「长」出来（`reveal`），大事记路牌逐块立起（`.jr-bb`），卡片数字滚动（`countUp`），区域卡片到站前 `ZONE_IN` 0.6 km 出现、过站 `ZONE_OUT` 0.4 km 收起。自动跑速度 `AUTO_V`，到站停留 `STOP_MS` + 每条大事记 `STOP_PER`。
  - 年份小路标（`YM`，来自 `history.timeline` 里带 `km` 的条目）：画在赛道层，往前跑过时点亮，并在追光仔右上方弹出卡片约 2.6 秒；轻点路标（`endDrag` 里按位移判断轻点，再用 `elementFromPoint` 找路标）卡片会停住，卡片上「在回顾里看」回调 `opt.onYear`。`showYear(y)` 跑到路标并打开卡片。
  - 背面：底图横向滑动，类别筛选，点标记弹出地点卡片。正反面翻转在翻到一半时切换可见性，不用 `backface-visibility`。
  - 尺寸跟随 root（`ResizeObserver` 重建），root 不可见时主循环跳过；`bottomInset` 给原型的悬浮 Tab 栏让位。
  - 换人跑：传了 `runner`（返回用户形象的跑步 SVG）就显示切换按钮，`runAsMe` / `setRunAsMe` 读写选择。用户形象的手脚类名是 `pa1/pa2/pl1/pl2`，动画在 `journey.css`。
- `avatar.js`：用户卡通形象。外观参数 `look` = 做题的 6 项（`QUIZ`：发型、发色、肤色、眼镜、跑衣颜色、头饰）+ `theme`（人设）+ `mouth`（表情）+ `seed`，`normalize` 负责合法化。`svg`/`dataURL` 画头像，`runner` 画长卷里的跑步全身像（也支持 `{photo}` 用拍照头像）。
  - `THEMES`：8 个人设（芯片工程师、光谷程序员、生物城医生、华科学生、宇航员、汉服跑者、光谷机器人、光之精灵），各有关键词 `words`、默认外观 `prefer`、名字/人设模板。头部配件画在 `head()`，服装在 `runDress()`（全身）/ `bustDress()`（头像）；披帛、翅膀这类会飘的带 `ribbon` 类，复用 `journey.css` 发带的飘动动画。
  - `generate(text, n=4, seed)`：描述 → 4 个候选 `{look, name, bio}`。第 1 个最贴描述（`fromText` 认出的外观 + 最匹配人设），2–3 个同人设、只换描述里没提到的外观，第 4 个换第二匹配的人设；同 seed 可复现。
- `journey.html`：长卷独立演示页（全屏、带开场页），地址加 `#km=21` 直接跳到某里程。**只在本地维护，不发布/更新到 claude.ai 在线 Artifact。**
- `journey3d.js` + `journey3d.html`：产业地图的 3D 追跑版独立演示页（Three.js 0.149，CDN 引入，无构建步骤）。**只在本地维护，不发布/更新到 claude.ai 在线 Artifact；原型 `index.html` 的产业地图 Tab 和 `journey.js` 不动。** 镜头跟在追光仔身后沿 `data.js` 的 `course` 赛道往前跑（`CatmullRomCurve3`，`posAt(km)` 保证站点里程和位置一一对应）；站点用 `assets/journey/` 的地标 PNG 立在路边（billboard，跑近时从地面长出来），楼群/树程序生成（楼的亮窗在 shader 里按世界坐标画，夜里发光，生态大走廊换成树林），天色复用 2D 版 `SKY` 表（黎明到白天）。卡片和地标名牌显示地标全名；点位的企业只认 `points[].co`（地标本身就是哪家企业，对应 `industry.companies` 的 id，目前只有华工科技、小米、九峰山实验室三站确认），卡片只介绍这一家，不按产业类别凑；没有 `co` 的点位只显示点位自己的一句话。`stats` 的数字也只放和这个点位本身有关的（起点、光谷广场、屏、终点上不相关的数字已去掉）。停在有地标的站（`still > 0.6`）时镜头转到追光仔斜后方对着地标（`focus` 0→1 平滑过渡），自动跑在有地标的站多停一会儿（`STOP_LM`）；停站时一拖就把镜头交还给用户（`noFocus`，换站后恢复）。地标位置由 `siteOf` 算出，楼和树会给地标让位（`onSite`），镜头才不会被挡。对着地标时用 `camera.setViewOffset` 把画面中心挪到卡片下沿和底部按钮之间（`viewDy`），地标和名牌不被顶部卡片挡住。操作：拖动画面转视角（左右绕追光仔转、上下抬高放低，跑起来 5 秒后慢慢回到身后），轻点地标跑过去；往前跑靠自动跑、「按住跑」按钮、滚轮、方向键。区域卡片（到站前 `ZONE_IN` 0.6 km 出现、过站 `ZONE_OUT` 0.4 km 收起，比 2D 版短）、小地图、自动跑沿用 2D 版逻辑和 `journey.css` 的类名；`#km=21` 直达。不画年份小路标和大事记（甲方：时间线不适合放在马拉松的路上，和产业地图一致）。不做：背面休闲指南、换人跑、打卡回调。拿不到 WebGL 或 Three.js 时显示提示并链到 `journey.html`。本地看：`python3 -m http.server 8000 -d h5` 后打开 `/journey3d.html`；页面里自带 `<meta charset>`，因为本地静态服务不带编码声明。
- `mascot.js`：吉祥物「追光仔」，2026-12-11 起换成项目方提供并已获授权的形象：薄荷色半透明圆球、蓝色头戴耳机、点眼弯笑、小圆手、薄荷半圆小脚，用 SVG 立体画法直接绘制（球面渐变、高光、柔影；`parts` 导出 `defs/ball/phones/feet`）。原来的「光滴 + 跑步发带」A 方向（`docs/mascot-concepts.html`）已弃用，可从 git 历史找回。`data.js` 的 `mascot.images` 填图片路径可覆盖 SVG。姿势：idle / wave / cheer / point。`GGM_MASCOT.html()` 用于页面。长卷里奔跑的追光仔是 `journey.js` 里单独画的跑步版（`RUNNER`）。
- `app.js`：单个 IIFE，原生 JS + DOM，无框架。状态（卡号、昵称、头像、打卡记录）存 `localStorage` 的 `ggm-proto-v0`，仅原型用。
  - 碰卡激活：`#splash`，未绑定卡时显示；正式版由 NFC 链接直达并完成绑定。
  - 产业页（`renderIndustry`，分页 `inSeg`：企业 `co` / 政策发布 `policy` / 新闻报道 `news`）：企业可搜索、按产业筛选，`openCompany` 弹层显示介绍、大事记里的它（`coMilestones`）、跳到地图站点（只有某站 `co` 是这家企业时才有，目前华工科技、小米、九峰山实验室）；新闻报道 = 长江日报报道 + 产业快讯（`industryNews`，大事记 2025–2026 拆条）+ 示例企业动态。`openIndustry(seg, {cat, company})` 供智能体和地图站点详情跳转（站点详情里有「这一站的光谷企业」）。
  - 青年夜校（`renderYouth`）：H5 打不开小程序，点按钮复制短链让用户到微信里打开；正式小程序用 `wx.navigateToMiniProgram({ shortLink })`。
  - 智能体（Tab 名「你问我答」）：在 Artifact 里通过 `window.claude.use("sample")` 调大模型（提示词在 `buildPrompt`，把长卷站点和休闲指南地点拼进去；站点资料不带大事记，只带这一站的地标企业，提示词要求不把别的企业、年份硬说成和这一站有关）；拿不到能力时（本地打开、用户拒绝）退回 `localReply` 关键词规则。回答后 `actionsFor` 从问题和回答里认出站点（`findPoint`）或休闲地点/类别（`findLeisure`），在回答下面加跳转按钮：跑到长卷某站，或打开「我的 · 生活」的吃喝玩乐（`openLeisure`）选中地点——对应会上「智能体能指出内容在画卷中的位置」。
  - 形象：「我的」页三种方式——拍照（`flatten` 在本机 canvas 里按亮度量化成 4 色，正式版替换为 AI 形象生成接口）、描述生成、做题（`setLook` 写入 `state.look` 并把 SVG 头像存进 `state.avatar`）。生成后长卷里默认是用户自己在跑（`state.runAsMe`）。
  - 描述生成：输入框 + 6 个示例想法（`IDEAS`）→ `openGen` 打开全屏层 `#genLayer`：先播约 1.6 秒「正在画」，同时 `genCandidates` 出 4 个候选（有大模型时让模型按人设列表回 JSON 数组并合法化，失败或不够就用 `AV.generate` 补齐）→ 2×2 选一个、可「换一批」→ 改名字和人设后确认，写入 `state.persona = {name, bio}`。人设显示在「我的」页，并拼进智能体提示词（`contextText`）。`goGenerate(text)` 供智能体、文创页跳转。
  - 回顾面板（长卷页内的 `#historyPanel`，由 HUD 右侧「追光五十年」按钮打开，HUD 用 `padding-right` 给按钮让位）：`renderHistory` 渲染本届、历届、追光五十年时间轴（年代筛选、照片、跳到长卷站点，跳转时自动关闭面板）、新闻、展望，以及去文创页的入口；`openHistory(sectionId, year)` 供智能体按钮跳转，带 `year` 时滚到时间轴的那一年。时间轴里有对应站点的条目（`stationOf`）可以跳到地图站点；新闻部分有去产业页的入口。
  - 文创页（`renderMerch`）：头图、产品网格（左上角标「效果图 / 示意 / 实拍」）、`openMerch(id)` 底部弹层（介绍、规格、购买渠道；绘本手风琴折页、卷轴展开有动画）、「用我的形象定制」（`renderCustom` 把 `state.avatar` + 昵称 + 卡号叠到跑者卡/帆布袋/徽章效果图上，没有形象时引导去生成；「生成同款效果图」原型只弹 toast）、购买渠道（线上商城是占位）。效果图用 CSS/SVG 拼，长卷横条是 `assets/merch/scroll.jpg`（甲方长卷压到高 600）。
  - 智能体联动：问企业（`COMPANY_Q` / `findCompany` / `findInCat`）、政策（`POLICY_Q`）、新闻（`NEWS_Q`）→ 跳产业页对应分页；问夜校（`YOUTH_Q`）→ 「我的」页夜校；问文创（`MERCH_Q`）→ 跳文创页，点名某件（`findMerch`）直接打开弹层；问历史或年份（`HISTORY_Q`）→ 打开回顾面板；想生成角色（`GEN_Q`）→ 按钮「去生成…」并预填描述（`genText`）。
  - 长卷页：`initJourney` 挂载长卷，打卡、详情、问追光仔通过回调接到 `checkIn` / `openPoint` / `ask`。
  - 打卡：在长卷区域卡片上点「打卡点亮」，原型直接打卡，正式版需校验定位。点位详情未打卡时只显示引子和「打卡后解锁」清单（`lockedPanel`），打卡后显示故事、企业冠名位（示例）（`pointDetail`）——对应甲方「打卡之后显示详细介绍」；站点有 `co` 时详情里有「这一站的地标」（`coOf`，只这一家企业，可跳产业页）。点位详情不再显示大事记（2026-12-11：点位只讲自己的地标和企业）。
  - 跑马记录：存在 `state.records`，首次加载用 `data.js` 的示例记录（`sample: true`）初始化，可添加/删除，按项目标「个人最好」；记录会拼进智能体提示词（`recordsText`）。

## 项目概要

2026-12-07 甲方调整：第三板块由「文创」改为「产业」（光谷企业 + 企业政策发布 + 新闻报道）；长卷改叫「产业地图」，时间轴不放地图上；智能体暂定叫「你问我答」；「我的」页加青年活动（武汉青年夜校小程序）。

光谷马拉松 NFC 小程序：用户用手机触碰 NFC 卡片，打开（微信）小程序。

核心模块（甲方原话整理）：
1. **马拉松智能体**：「马拉松世界的我」，可问答各类马拉松问题；远期记录用户跑马过程。
2. **线路图与点位**：光谷马拉松线路，每个点位介绍沿线企业与产业，打卡后显示详情，显示到下一点位的距离；企业动态需后续可更新（需要内容管理能力）。
3. **用户信息**：个人页；拍照生成个人形象作为小程序内的角色。

定位（12-03 会议结论）：紧扣光谷，不做全国通用型的马拉松平台；配套文创长期运营。第三板块定为「文创展示」。

## 对标产品

甲方提供的对标是一个武汉文旅小程序（IP 形象「豚豚」，「手机贴卡激活，领取武汉新生文旅权益」）：
- 底部三个 Tab：任务 / 地图 / 我的；首页为 AI 对话
- 地图为手绘风格，点位可打卡、查看详情（开放时间、位置、介绍）
- 「我的」页面：卡片绑定状态、等级经验值、成就徽章、权益、打卡记录

## 约束与已商定事项

- UI 风格：扁平、简洁。
- 节奏：先在 1–2 天内做出可点击的原型（网页或手机 H5 版）给甲方看，再迭代；甲方希望 2026 年内上线。
- 预算少，要求轻量、快速见效。
- 微信小程序的注册、备案、审核有周期，且生成式 AI 对话 / 拍照生成形象可能涉及审核资质，因此原型阶段优先用 H5；NFC 标签可先写 H5 的 https 链接，小程序上线后再改为小程序 scheme（NFC 专用 scheme 需在服务端调用微信 `generatenfcscheme` 接口生成）。
