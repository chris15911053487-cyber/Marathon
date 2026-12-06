# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## 项目现状

- `docs/mascot-concepts.html`：吉祥物 5 个方向的提案页（含 AI 绘图提示词），已选定 A「追光仔」。
- `docs/后天开跑！武汉这场“马拉松”，跑了50年.html`：长江日报文章网页存档（图片未存下），赛事真实信息来源。
- `docs/马拉松NFC小程序开发专项推进会-20261201.md`：甲方需求会议转写稿（语音转文字，有错字，如「光伏」应为「光谷」、「ir」为口头语）及甲方补充说明。需求以此为准。
- `h5/`：V0 H5 可点击原型，纯静态页面，无构建步骤、无依赖、无测试。

## 部署

Docker（nginx 静态服务）：`docker compose up -d --build`，访问 `:3301/`，健康检查 `/healthz`。`Dockerfile` 在构建时给 `h5/*.html` 补上 `<!doctype>` 和 `<head>`（源文件按 Artifact 约定不写），nginx 配置在 `deploy/nginx.conf`。新增页面要同时加进 Dockerfile 的 for 循环。独立部署没有 `window.claude`，智能体走 `localReply` 本地回答。

代码仓库：git@github.com:chris15911053487-cyber/Marathon.git（公开仓库，main 分支）。

## H5 原型（h5/）

本地运行：`python3 -m http.server 8000 -d h5`，手机宽度打开 http://localhost:8000 。语法检查：`node --check h5/app.js h5/journey.js h5/avatar.js`。

在线预览发布为 claude.ai Artifact：https://claude.ai/artifact/1ttuSA4gq2ASRSNvzPkmT8 。改完后用 Artifact 工具重新发布 `h5/index.html`，并把 `style.css`、`journey.css`、`data.js`、`mascot.js`、`avatar.js`、`journey.js`、`app.js` 和 `assets/journey/`（含 `history/`）下的图片放进 `files`，能力声明 `capabilities: {sample: {}}`。`index.html` 按 Artifact 约定不写 `<!doctype>/<html>/<head>/<body>`（发布时自动包裹）。

- `data.js`：全部业务数据。赛事信息、起终点和「追光五十年」主题来自 `docs/` 里的长江日报文章（2026-11-15 开跑，全程 42.195 km，华科南大门 → 未来科技城「马蹄莲」）。
  - `points`：长卷沿途 14 站，按里程排列，含「光芯屏端网」五站。`confirmed: true` 的位置（起点、光谷广场、生态大走廊、半程大悦城、终点）取自官方赛道图，其余为示意，待甲方确认。`milestones`（大事记）和 `stats`（滚动数字）摘自甲方《追光 50 年》长卷；企业冠名位（`sponsor`）、企业信息和跑马记录是示例。`aliases` 供智能体识别地点。
  - `course`：按官方赛道图描的折线 `[x, y, km]`，用于长卷顶部小地图。
  - `history`：「回顾」页。`editions` 历届赛事目前只有本届（往届资料待主办方提供，按同样字段加入即可显示）；`timeline` 是 1976–2026 追光五十年大事记，摘自甲方长卷，略去了领导考察类条目，`img` 对应 `assets/journey/history/` 的照片（从长卷裁出），`point` 对应长卷站点；`news`、`merch`（纪念文创）来自长江日报文章。
  - `leisure`：长卷背面的光谷休闲指南（甲方《城市休闲指南图》去掉图例），`spots` 的 `xy` 是底图缩放到 1600×465 时的像素，对准图上原有的编号标记。
- 视觉为「夜色追光」版（`index.html` + `style.css`）。曾有「号码布 · 追光护照」日间版（`bib.html` + `bib.css`）和竖版 SVG 闯关地图，已删除，需要时可从 git 历史找回。
- `journey.js` + `journey.css`：「跑进光谷长卷」引擎（对应 12-03 会议的「长轴地图」），`GGM_JOURNEY.mount(root, opt)` 在 root 里画出正面长卷和背面休闲指南，返回 `goTo(km|站点id)`、`showLeisure({cat, code})`、`showScroll()`、`refresh()`。原型线路页和 `journey.html` 共用。类名、CSS 变量都带 `jr-` 前缀，避免和 `style.css` 冲突。
  - 正面：追光仔固定在画面左侧，远景/中景/赛道/前景按 `F` 里的系数视差移动，天色随里程变化。跑进区域时地标从灰色「长」出来（`reveal`），大事记路牌逐块立起（`.jr-bb`），卡片数字滚动（`countUp`）。自动跑速度 `AUTO_V`，到站停留 `STOP_MS` + 每条大事记 `STOP_PER`。
  - 背面：底图横向滑动，类别筛选，点标记弹出地点卡片。正反面翻转在翻到一半时切换可见性，不用 `backface-visibility`。
  - 尺寸跟随 root（`ResizeObserver` 重建），root 不可见时主循环跳过；`bottomInset` 给原型的悬浮 Tab 栏让位。
  - 换人跑：传了 `runner`（返回用户形象的跑步 SVG）就显示切换按钮，`runAsMe` / `setRunAsMe` 读写选择。用户形象的手脚类名是 `pa1/pa2/pl1/pl2`，动画在 `journey.css`。
- `avatar.js`：用户卡通形象。不想上传照片时，「一句话」（`fromText` 关键词规则；有大模型时 `app.js` 的 `lookFromText` 让模型转 JSON）或「做题」（`QUIZ`）得到外观参数 `look`（发型、发色、肤色、眼镜、跑衣颜色、头饰），`svg`/`dataURL` 画头像，`runner` 画长卷里的跑步全身像（也支持 `{photo}` 用拍照头像）。
- `journey.html`：长卷独立演示页（全屏、带开场页），地址加 `#km=21` 直接跳到某里程。**只在本地维护，不发布/更新到 claude.ai 在线 Artifact。**
- `mascot.js`：吉祥物「追光仔」，一滴向上燃起的光、戴蓝色跑步发带，用 SVG 直接绘制（定稿方向见 `docs/mascot-concepts.html` 的 A 版）。`data.js` 的 `mascot.images` 填图片路径可覆盖 SVG。姿势：idle / wave / cheer / point。`GGM_MASCOT.html()` 用于页面。长卷里奔跑的追光仔是 `journey.js` 里单独画的跑步版（`RUNNER`）。
- `app.js`：单个 IIFE，原生 JS + DOM，无框架。状态（卡号、昵称、头像、打卡记录）存 `localStorage` 的 `ggm-proto-v0`，仅原型用。
  - 碰卡激活：`#splash`，未绑定卡时显示；正式版由 NFC 链接直达并完成绑定。
  - 智能体：在 Artifact 里通过 `window.claude.use("sample")` 调大模型（提示词在 `buildPrompt`，把长卷站点和休闲指南地点拼进去）；拿不到能力时（本地打开、用户拒绝）退回 `localReply` 关键词规则。回答后 `actionsFor` 从问题和回答里认出站点（`findPoint`）或休闲地点/类别（`findLeisure`），在回答下面加跳转按钮：跑到长卷某站，或翻到背面选中地点——对应会上「智能体能指出内容在画卷中的位置」。
  - 形象：「我的」页三种方式——拍照（`flatten` 在本机 canvas 里按亮度量化成 4 色，正式版替换为 AI 形象生成接口）、一句话、做题（`setLook` 写入 `state.look` 并把 SVG 头像存进 `state.avatar`）。生成后长卷里默认是用户自己在跑（`state.runAsMe`）。
  - 回顾页（第 4 个 Tab）：`renderHistory` 按 `data.js` 的 `history` 渲染本届、历届、追光五十年时间轴（年代筛选、照片、跳到长卷站点）、新闻、文创、展望；`openHistory(sectionId)` 供智能体按钮跳转。智能体能答年份（「2001 年发生了什么」）、历届、文创问题。
  - 线路页：`initJourney` 挂载长卷，打卡、详情、问追光仔通过回调接到 `checkIn` / `openPoint` / `ask`。
  - 打卡：在长卷区域卡片上点「打卡点亮」，原型直接打卡，正式版需校验定位。点位详情未打卡时只显示引子和「打卡后解锁」清单（`lockedPanel`），打卡后显示故事、大事记、企业介绍、本届参赛、企业动态（`pointDetail`）——对应甲方「打卡之后显示详细介绍」。
  - 跑马记录：存在 `state.records`，首次加载用 `data.js` 的示例记录（`sample: true`）初始化，可添加/删除，按项目标「个人最好」；记录会拼进智能体提示词（`recordsText`）。

## 项目概要

光谷马拉松 NFC 小程序：用户用手机触碰 NFC 卡片，打开（微信）小程序。

核心模块（甲方原话整理）：
1. **马拉松智能体**：「马拉松世界的我」，可问答各类马拉松问题；远期记录用户跑马过程。
2. **线路图与点位**：光谷马拉松线路，每个点位介绍沿线企业与产业，打卡后显示详情，显示到下一点位的距离；企业动态需后续可更新（需要内容管理能力）。
3. **用户信息**：个人页；拍照生成个人形象作为小程序内的角色。

远期目标：导入市面上所有马拉松赛事数据，全国推广。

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
