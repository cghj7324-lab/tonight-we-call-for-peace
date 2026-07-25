<div align="center">

# 今夜我们呼唤和平

### Tonight, We Call for Peace

**让每一段和平呼声化作花朵，在可交互的 3D 地球上疗愈战争伤痕。**

*A poetic interactive 3D globe where voices for peace heal the scars of conflict and bloom into flowers.*

[![Live Demo](https://img.shields.io/badge/Live_Demo-Explore_the_Globe-5B5CF6?style=for-the-badge)](https://124-156-177-91.sslip.io/)
[![CI](https://github.com/cghj7324-lab/tonight-we-call-for-peace/actions/workflows/ci.yml/badge.svg)](https://github.com/cghj7324-lab/tonight-we-call-for-peace/actions/workflows/ci.yml)
[![Code License: MIT](https://img.shields.io/badge/Code_License-MIT-22C55E?style=flat-square)](LICENSE)
[![Artwork: All Rights Reserved](https://img.shields.io/badge/Artwork-All_Rights_Reserved-E879F9?style=flat-square)](ASSET_LICENSE.md)
[![GitHub stars](https://img.shields.io/github/stars/cghj7324-lab/tonight-we-call-for-peace?style=flat-square&logo=github)](https://github.com/cghj7324-lab/tonight-we-call-for-peace/stargazers)
[![Latest release](https://img.shields.io/github/v/release/cghj7324-lab/tonight-we-call-for-peace?style=flat-square&logo=github)](https://github.com/cghj7324-lab/tonight-we-call-for-peace/releases/latest)

<a href="https://124-156-177-91.sslip.io/">
  <img src="docs/images/tonight-we-call-for-peace-hero.png" alt="今夜我们呼唤和平——可交互的 3D 和平地球" width="100%" />
</a>

**[在线体验 / Live Demo](https://124-156-177-91.sslip.io/)** · **[最新版本 / Latest release](https://github.com/cghj7324-lab/tonight-we-call-for-peace/releases/latest)** · **[参与贡献 / Contribute](https://github.com/cghj7324-lab/tonight-we-call-for-peace/issues)**

</div>

## 创作初衷 / Why this project

《今夜我们呼唤和平》诞生于一个简单的愿望：让遥远的战争不再只是屏幕上的数字。项目以声音作为参与媒介，将每一次真实的和平呼唤转化为地球上生长的花朵，让个体微小的声音汇聚成可以被看见、被听见的共同愿景。

*Tonight, We Call for Peace* began with a simple wish: to make distant conflicts feel like more than numbers on a screen. Each recorded voice for peace becomes a flower blooming across the globe, transforming individual whispers into a visible, shared hope.

## 从伤痕到绽放 / From scars to bloom

<img src="docs/images/from-scars-to-bloom.png" alt="从战争伤痕到和平花朵的视觉概念" width="100%" />

体验将每一次参与转化为可见的改变：

1. **探索**——旋转、缩放并观察被冲突影响的低多边形地球。
2. **发声**——录制一段呼唤和平的声音。
3. **转化**——伤痕逐渐退去，花朵、留言与共同记忆开始生长。

这不是一张被动观看的地图，而是一个由声音共同改变的和平沙盘。

The experience turns every act of participation into a visible transformation:

1. **Explore** — rotate, zoom and observe a low-poly globe shaped by conflict.
2. **Speak** — record a voice calling for peace.
3. **Transform** — wounds recede as flowers, messages and collective memory grow.

This is not a map to be watched passively, but a peace sandbox reshaped by collective voices.

## 设计语言 / Design language

### 视觉符号与交互 / Visual translation & interaction

<img src="docs/images/visual-translation-and-interaction.png" alt="和平地球的视觉符号转译与交互设计" width="100%" />

项目将冲突转译为伤痕、余烬与低饱和地貌，将和平表达为白鸽、声波与花朵。交互通过“观察—发声—转化—留存”四个阶段，把这些视觉符号连接成完整的参与旅程。

Conflict is translated into wounds, embers and muted terrain, while peace is expressed through doves, sound waves and flowers. A four-stage journey—observation, voice, transformation and memory—connects these symbols into a complete participatory experience.

### 从设计规范到可运行网页 / From spec to web

<img src="docs/images/development-process.png" alt="从设计规范到可运行交互网页的 SDD 开发过程" width="100%" />

项目采用 SDD（规范驱动开发）流程：先定义体验目标、状态与交互规则，再实现 3D 场景和服务层，逐项验证功能，并从早期 WebGL 原型迭代为完整的声音驱动系统。

The project follows an SDD-driven process: define the experience goals, states and interaction rules; implement the 3D scene and service layers; validate each function; and iterate from an early WebGL prototype into a complete voice-driven system.

## 核心体验 / Core experience

- 🌍 旋转、缩放并探索低多边形 3D 地球与叙事地点。<br />Explore an interactive low-poly 3D globe and narrative locations.
- 🎙️ 录制和平呼声，让冲突伤痕转化为花朵。<br />Record a voice for peace and turn conflict scars into flowers.
- 🔎 通过中文、英文与拼音进行本地语音地点匹配。<br />Match locations locally through Chinese, English and Pinyin speech.
- 🌱 看见个体声音汇聚成持续生长的共同档案。<br />Watch individual voices accumulate into a shared living archive.
- 📱 适配桌面端与移动端体验。<br />Use the experience across desktop and mobile layouts.
- ↻ 一键重置和平沙盘，开启新的共同叙事。<br />Reset the peace sandbox and begin a new collective narrative.

## 技术栈 / Built with

React 19 · TypeScript · Three.js · WebGL · Vite · Express · Tailwind CSS

## 本地运行 / Quick start

需要 Node.js 20 或更高版本。

Requires Node.js 20 or newer.

```bash
git clone https://github.com/cghj7324-lab/tonight-we-call-for-peace.git
cd tonight-we-call-for-peace
npm ci
npm run dev
```

打开 `http://localhost:3000`。

Open `http://localhost:3000`.

生产环境构建：

Production build:

```bash
npm run build
NODE_ENV=production npm start
```

语音交互需要浏览器麦克风权限，并建议通过 HTTPS 使用。

Microphone interaction requires browser permission and works best over HTTPS.

## 项目结构 / Project structure

```text
src/components/   3D 地球、语音控制与界面组件 / 3D globe, voice controls and UI
src/utils/        地球几何、材质与动画工具 / Globe geometry, materials and animation
public/           原创地球、花朵与特效素材 / Original earth, flower and effect assets
server.ts         Express API 与生产静态服务 / Express API and production server
```

## 数据说明 / Data note

项目中的地点与局势内容用于作品集叙事演示，并非实时新闻或权威冲突数据库。和平留言暂存于服务器内存，服务重启后会恢复初始状态。

Locations and conflict narratives in this portfolio project are demonstrative storytelling data, not real-time news or an authoritative conflict database. Peace messages are held in server memory and reset when the service restarts.

## 参与贡献 / Contributing

欢迎围绕可访问性、性能、国际化、视觉表达与和平叙事提出建议或贡献代码。参与前请阅读 [贡献指南](CONTRIBUTING.md) 与 [行为准则](CODE_OF_CONDUCT.md)。

Thoughtful issues and pull requests are welcome. Please read [CONTRIBUTING.md](CONTRIBUTING.md) and our [Code of Conduct](CODE_OF_CONDUCT.md) before contributing.

## 作者 / Author

创作与设计：**sonnygirl**<br />
联系方式：[1819541276@qq.com](mailto:1819541276@qq.com)

Created and designed by **sonnygirl**<br />
Contact: [1819541276@qq.com](mailto:1819541276@qq.com)

## 帮助项目被看见 / Help this project reach more people

如果这个项目触动了你，欢迎用真实的方式支持它：

- ⭐ [为仓库点亮 Star](https://github.com/cghj7324-lab/tonight-we-call-for-peace)
- 🔗 [分享在线体验](https://124-156-177-91.sslip.io/)
- 🧩 [认领一个适合首次贡献的任务](https://github.com/cghj7324-lab/tonight-we-call-for-peace/issues?q=is%3Aissue%20state%3Aopen%20label%3A%22good%20first%20issue%22)
- 💬 [提出建议或新的和平叙事想法](https://github.com/cghj7324-lab/tonight-we-call-for-peace/issues/new/choose)

If this project resonates with you, you can support it in an authentic way:

- ⭐ [Star the repository](https://github.com/cghj7324-lab/tonight-we-call-for-peace)
- 🔗 [Share the live experience](https://124-156-177-91.sslip.io/)
- 🧩 [Pick a good first issue](https://github.com/cghj7324-lab/tonight-we-call-for-peace/issues?q=is%3Aissue%20state%3Aopen%20label%3A%22good%20first%20issue%22)
- 💬 [Suggest an improvement or a new peace narrative](https://github.com/cghj7324-lab/tonight-we-call-for-peace/issues/new/choose)

## 授权 / License

- 软件源代码采用 [MIT License](LICENSE) 开源。
- 原创艺术、视觉设计与媒体素材不包含在 MIT 授权中，详见 [ASSET_LICENSE.md](ASSET_LICENSE.md)。

- Software source code is released under the [MIT License](LICENSE).
- Original artwork, visual design and media assets are **not** included in the MIT License. See [ASSET_LICENSE.md](ASSET_LICENSE.md).

© 2026 sonnygirl.