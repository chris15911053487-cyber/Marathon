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

本地运行：`python3 -m http.server 8000 -d h5`，手机宽度打开 http://localhost:8000 。语法检查：`node --check h5/app.js`。

在线预览发布为 claude.ai Artifact：https://claude.ai/artifact/1ttuSA4gq2ASRSNvzPkmT8 。改完后用 Artifact 工具重新发布 `h5/index.html`，并把 `style.css`、`data.js`、`mascot.js`、`app.js` 放进 `files`（以后加了 `assets/` 图片也要一并放进去），能力声明 `capabilities: {sample: {}}`。`index.html` 按 Artifact 约定不写 `<!doctype>/<html>/<head>/<body>`（发布时自动包裹）。

- `data.js`：全部业务数据（赛事、点位、跑马记录）。赛事信息、起终点和「追光五十年」主题来自 `docs/` 里的长江日报文章（2026-11-15 开跑，全程 42.195 km，华科南大门 → 未来科技城「马蹄莲」，一路向东经高新大道）。中间 7 个点位是按「光芯屏端网」设计的主题章节，`confirmed` 不为 true 的点位里程是方案，待甲方按真实赛道确认；企业冠名位（`sponsor`）和跑马记录是示例。`xy` 是闯关地图的世界坐标（360×1240，自下而上 = 自西向东，不按比例）。
- 视觉为「夜色追光」版（`index.html` + `style.css`）。曾有「号码布 · 追光护照」日间版（`bib.html` + `bib.css`），已于 2026-12-05 删除，需要时可从 git 历史找回。`app.js` 里地图配色仍可通过在其之前设置的 `window.GGM_THEME.map` 覆盖，可配置项见 `const C`。
- `journey.html`：「跑进光谷长卷」沉浸式地图效果演示（对应 12-03 会议的「长轴地图」），独立页面，不依赖 `data.js`/`app.js`，数据写在页内 `ZONES`（沿途区域）和 `COURSE`（按官方赛道图描的折线）。追光仔固定在画面左侧，远景/中景/赛道/前景按 `F` 里的系数视差移动，天色随里程变化；自动跑速度 `AUTO_V`、每站停留 `STOP_MS`；地址加 `#km=21` 直接跳到某里程。地标图片在 `assets/journey/`，来自甲方长卷素材。**只在本地维护，不发布/更新到 claude.ai 在线 Artifact。**
- `mascot.js`：吉祥物「追光仔」，一滴向上燃起的光、戴蓝色跑步发带，用 SVG 直接绘制（定稿方向见 `docs/mascot-concepts.html` 的 A 版）。`data.js` 的 `mascot.images` 填图片路径可覆盖 SVG。姿势：idle / wave / cheer / point。`GGM_MASCOT.html()` 用于页面，`svgGroup()` 用于地图。
- `app.js`：单个 IIFE，原生 JS + DOM，无框架。状态（卡号、昵称、头像、打卡记录）存 `localStorage` 的 `ggm-proto-v0`，仅原型用。
  - 碰卡激活：`#splash`，未绑定卡时显示；正式版由 NFC 链接直达并完成绑定。
  - 智能体：在 Artifact 里通过 `window.claude.use("sample")` 调大模型（提示词在 `buildPrompt`，把赛道资料拼进去）；拿不到能力时（本地打开、用户拒绝）退回 `localReply` 关键词规则。
  - 拍照形象：`flatten` 在本机 canvas 里按亮度量化成 4 色，正式版替换为 AI 形象生成接口。
  - 追光地图（线路页）：全屏，SVG 通过改 `viewBox` 实现拖动、惯性、双指/滚轮缩放（`clampView` 按屏幕比例限制范围）。相邻站点用 S 形三次曲线连接，`segEls` 是隐藏的分段路径，`pointAtKm` 靠它把里程换算成曲线上的坐标（里程标、吉祥物行走都用它）。静态底图在 `initMap` 里只画一次，`renderMap` 只重画「点亮」的赛道和站点；吉祥物站在 `currentStation()`（选中站 > 最后打卡站 > 起点），换站时沿曲线走过去。底部 `rail` 是站点卡片条。
  - 打卡：原型直接打卡，正式版需校验定位。点位详情未打卡时只显示引子和「打卡后解锁」清单（`lockedPanel`），打卡后显示故事、企业介绍、本届参赛、企业动态（`pointDetail`）——对应甲方「打卡之后显示详细介绍」。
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
