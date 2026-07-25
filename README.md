<div align="center">

# Tonight, We Call for Peace

### 今夜我们呼唤和平

**A poetic interactive 3D globe where voices for peace heal the scars of conflict and bloom into flowers.**

让每一段和平呼声化作花朵，在可交互的 3D 地球上疗愈战争伤痕。

[![Live Demo](https://img.shields.io/badge/Live_Demo-Explore_the_Globe-5B5CF6?style=for-the-badge)](https://124-156-177-91.sslip.io/)
[![CI](https://github.com/cghj7324-lab/tonight-we-call-for-peace/actions/workflows/ci.yml/badge.svg)](https://github.com/cghj7324-lab/tonight-we-call-for-peace/actions/workflows/ci.yml)
[![Code License: MIT](https://img.shields.io/badge/Code_License-MIT-22C55E?style=flat-square)](LICENSE)
[![Artwork: All Rights Reserved](https://img.shields.io/badge/Artwork-All_Rights_Reserved-E879F9?style=flat-square)](ASSET_LICENSE.md)

<a href="https://124-156-177-91.sslip.io/">
  <img src="docs/images/tonight-we-call-for-peace-hero.png" alt="Tonight, We Call for Peace — interactive 3D peace globe" width="100%" />
</a>

**[Enter the live experience / 在线体验](https://124-156-177-91.sslip.io/)**

</div>

## Why this project / 创作初衷

*Tonight, We Call for Peace* began with a simple wish: to make distant conflicts feel like more than numbers on a screen. Each recorded voice for peace becomes a flower blooming across the globe, transforming individual whispers into a visible, shared hope.

《今夜我们呼唤和平》诞生于一个简单的愿望：让遥远的战争不再只是屏幕上的数字。项目以声音作为参与媒介，将每一次真实的和平呼唤转化为地球上生长的花朵，让个体微小的声音汇聚成可以被看见、被听见的共同愿景。

## From scars to bloom / 从伤痕到绽放

<img src="docs/images/from-scars-to-bloom.png" alt="Visual concept showing a wounded globe transforming through voices, doves and flowers" width="100%" />

The experience turns participation into a visual transformation:

1. **Explore** — rotate and zoom across a low-poly globe shaped by conflict.
2. **Speak** — record a voice calling for peace.
3. **Transform** — wounds recede as flowers, messages and collective memory grow.

这不是一张被动观看的地图，而是一个由声音共同改变的和平沙盘。

## Design language / 设计语言

### Visual translation & interaction / 视觉符号与交互

<img src="docs/images/visual-translation-and-interaction.png" alt="Visual translation system and interaction design for the peace globe" width="100%" />

Conflict is translated into wounds, embers and muted terrain; peace is expressed through doves, sound waves and flowers. The interaction connects these symbols through a four-step journey from observation to voice, transformation and memory.

### From spec to web / 从设计规范到可运行网页

<img src="docs/images/development-process.png" alt="SDD-driven development process from specification to the final interactive web experience" width="100%" />

The project follows an SDD-driven process: define the experience and state flow, implement the 3D and service layers, validate each interaction, and iterate from an early WebGL prototype into the voice-driven final system.

## Core experience / 核心体验

- 🌍 Explore an interactive low-poly 3D globe and narrative locations.
- 🎙️ Record a voice for peace and turn conflict scars into flowers.
- 🔎 Match locations locally through Chinese, English and Pinyin speech.
- 🌱 Watch individual voices accumulate into a shared living archive.
- 📱 Use the experience across desktop and mobile layouts.
- ↻ Reset the peace sandbox and begin a new collective narrative.

## Built with

React 19 · TypeScript · Three.js · WebGL · Vite · Express · Tailwind CSS

## Quick start

Requires Node.js 20 or newer.

```bash
git clone https://github.com/cghj7324-lab/tonight-we-call-for-peace.git
cd tonight-we-call-for-peace
npm ci
npm run dev
```

Open `http://localhost:3000`.

Production build:

```bash
npm run build
NODE_ENV=production npm start
```

Microphone interaction requires browser permission and works best over HTTPS.

## Project structure

```text
src/components/   3D globe, voice controls and interface components
src/utils/        Globe geometry, materials and animation utilities
public/           Original earth, flower and effect assets
server.ts         Express API and production static server
```

## Data note / 数据说明

Locations and conflict narratives in this portfolio project are demonstrative storytelling data, not real-time news or an authoritative conflict database. Peace messages are held in server memory and reset when the service restarts.

项目中的地点与局势内容用于作品集叙事演示，并非实时新闻或权威冲突数据库。和平留言暂存于服务器内存，服务重启后会恢复初始状态。

## Contributing

Thoughtful issues and pull requests are welcome. Please read [CONTRIBUTING.md](CONTRIBUTING.md) and our [Code of Conduct](CODE_OF_CONDUCT.md) before contributing.

欢迎围绕可访问性、性能、国际化、视觉表达与和平叙事提出建议或贡献代码。

## Author

Created and designed by **sonnygirl**<br />
Contact: [1819541276@qq.com](mailto:1819541276@qq.com)

## License

- Software source code is released under the [MIT License](LICENSE).
- Original artwork, visual design and media assets are **not** included in the MIT License. See [ASSET_LICENSE.md](ASSET_LICENSE.md).

© 2026 sonnygirl.