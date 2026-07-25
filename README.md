<div align="center">

# Tonight, We Call for Peace · 今夜我们呼唤和平

**让每一段和平呼声化作花朵，在可交互的 3D 地球上疗愈战争伤痕。**

A poetic interactive 3D globe where voices for peace heal the scars of conflict and bloom into flowers.

[在线体验](https://124-156-177-91.sslip.io/) · [部署说明](DEPLOYMENT_GUIDE.md)

<br />
<a href="https://124-156-177-91.sslip.io/">
  <img src="peaceful-earth-qr.svg" width="150" alt="扫描体验今夜我们呼唤和平" />
</a>

</div>

## 核心体验

- 🌍 旋转、缩放并探索 Low-poly 3D 地球与局势节点
- 🎙️ 录制和平声波，让地表伤痕转化为立体花朵
- 🔎 支持中文、英文与拼音的本地语音地点匹配
- 📱 桌面端和移动端自适应，可一键重置和平沙盘

## 技术栈

React 19 · TypeScript · Three.js · Vite · Express · Tailwind CSS

## 本地运行

需要 Node.js 20 或更高版本。

```bash
npm ci
npm run dev
```

打开 `http://localhost:3000`。

生产构建：

```bash
npm run build
NODE_ENV=production npm start
```

## 项目结构

```text
src/components/   3D 地球、语音控制台和界面组件
src/utils/        地球几何、材质与动画工具
public/           地球纹理、花朵与特效素材
server.ts         Express API 与生产静态服务
```

## 数据说明

项目中的局势与地点内容是用于作品集叙事的演示数据，并非实时新闻或权威冲突数据库。和平留言暂存于服务器内存，服务重启后会恢复初始状态。

## 参与改进

欢迎提交 Issue 或 Pull Request，一起改善可访问性、性能、视觉表现和和平叙事体验。
