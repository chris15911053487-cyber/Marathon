# 光谷马拉松 NFC 跑者卡 H5 原型：纯静态页面，用 nginx 提供服务
FROM nginx:1.27-alpine

COPY deploy/nginx.conf /etc/nginx/conf.d/default.conf
COPY h5/ /usr/share/nginx/html/
# 「数字光谷」改版原型，访问 /digital/
COPY digital/ /usr/share/nginx/html/digital/

# h5/*.html 按 claude.ai Artifact 约定没有写 <!doctype>/<head>，这里补上标准文档头，
# 让页面在普通浏览器里以标准模式渲染（页面自己的 <title>/<link>/<style> 会进入 <head>）
RUN cd /usr/share/nginx/html && for f in index.html journey.html journey3d.html digital/index.html; do \
      { printf '%s\n' '<!doctype html>' '<html lang="zh-CN">' '<head>' \
          '<meta charset="utf-8">' \
          '<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">'; \
        cat "$f"; } > "$f.tmp" && mv "$f.tmp" "$f"; \
    done

EXPOSE 80
HEALTHCHECK --interval=30s --timeout=3s CMD wget -qO- http://127.0.0.1/healthz || exit 1
