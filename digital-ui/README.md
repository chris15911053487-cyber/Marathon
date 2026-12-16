# 数字光谷 UI · 2026.12.16

从 GitHub 克隆后进入 digital-ui 目录，执行 `docker compose up -d --build`。仓库不包含离线镜像，使用源码部署可跳过下一节。需要 Docker 和 Compose v2。单独使用 3302 端口，容器内 Nginx 监听 8080。无需数据库。

## Linux x86-64 离线部署（仅限另附镜像的部署包）

```sh
docker load -i digital-ui-2026.12.16-linux-amd64.tar
docker compose up -d --no-build --pull never
docker compose ps
curl -fsS http://127.0.0.1:3302/healthz
```

浏览器访问 http://服务器IP:3302/ 。默认绑定所有网卡，请按部署需求设置防火墙。仅本机或本机反向代理访问时，在本目录 .env 中写入 DIGITAL_UI_BIND=127.0.0.1。端口冲突时增加一行 DIGITAL_UI_PORT=3303，重新执行启动命令。

## ARM64 或从源码构建

```sh
docker compose up -d --build
```

构建需要能获取 nginx:alpine 或已有本地缓存。镜像自带页面和静态资源，修改代码后需要重新构建。

## 运维

```sh
docker compose logs --tail=100
docker compose down
```

健康检查 /healthz 正常返回 ok。部署在网站根路径。无文字长卷和街道地图可离线使用，720 云全景及高德地图跳转需要联网。全景观看时限由平台设置。此版本为 UI 演示，路线和位置为示意，打卡、AI 等未接入生产后台。
