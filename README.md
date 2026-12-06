# 光谷马拉松 NFC 跑者卡 · H5 原型

2026 光谷马拉松「追光五十年」：手机碰 NFC 跑者卡打开，沿 42.195 公里赛道打卡「光芯屏端网」，和「马拉松世界的我」智能体聊天。

视觉为「夜色追光」版（`h5/index.html` + `style.css`），访问 `/`。「线路」页是横向的「跑进光谷长卷」，背面是光谷休闲指南；长卷也可以单独全屏打开：`/journey.html`。「回顾」页有本届信息、追光五十年时间轴、报道和文创；「我的」页可以拍照、一句话或做题生成自己的形象，生成后在长卷里换成自己跑。

## Docker 部署

```bash
docker compose up -d --build     # 默认映射到 http://<服务器>:3301
```

或者：

```bash
docker build -t marathon-h5 .
docker run -d --name marathon-h5 -p 3301:80 --restart unless-stopped marathon-h5
```

健康检查：`GET /healthz` 返回 `ok`。

## 本地开发

```bash
python3 -m http.server 8000 -d h5
```

## 说明

- 纯静态页面，无构建步骤。数据在 `h5/data.js`，其中部分站点位置（标「示意」）、企业信息、跑马记录是示例数据；大事记、地标插画和休闲指南底图来自甲方素材。
- 智能体在 claude.ai 预览里调用 Claude；独立部署时没有大模型接口，会自动退回本地预设回答。接真实大模型需要另加后端服务。
- 打卡、头像、跑马记录目前存在用户浏览器本地（localStorage）。
