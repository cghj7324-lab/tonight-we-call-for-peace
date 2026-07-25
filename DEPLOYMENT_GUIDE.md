# 部署说明

项目名称：今夜我们呼唤和平 / Tonight, We Call for Peace

## 运行环境

- Node.js 20 或更高版本
- npm

## 本地或服务器部署

```bash
npm ci
npm run build
NODE_ENV=production npm start
```

默认监听 `http://服务器IP:3000`。部署平台需要指定端口时，可设置 `PORT` 环境变量：

```bash
PORT=3000 NODE_ENV=production npm start
```

常见平台配置：

```text
Build Command: npm ci && npm run build
Start Command: npm start
```

## 说明

- 这是一个 React + Vite + Express 项目。
- 前端与服务端构建产物输出到 `dist/`。
- 生产环境由 `dist/server.cjs` 提供静态页面和接口。
- 数据保存在内存中，服务重启后会恢复初始状态。
