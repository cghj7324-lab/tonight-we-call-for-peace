import {
  Activity,
  Archive,
  AudioLines,
  Boxes,
  CircleDot,
  Flower2,
  Globe2,
  MapPin,
  Mic,
  MoveUpRight,
  Network,
  Orbit,
  Radio,
  ScanLine,
  Sparkles,
  Waves,
} from "lucide-react";
import "./portfolio.css";

const projectMeta = [
  "Speculative interaction design",
  "War-distance emotional interface",
  "Voice-only ritual prototype",
  "Three.js / Web Audio / React",
];

const thesisCards = [
  {
    label: "A",
    title: "远方的战争被压缩为文字",
    text: "社交网络把苦难变成可快速转发、评论和遗忘的信息。项目质疑：当我们只是在屏幕上打字时，情感是否已经被媒介降噪？",
  },
  {
    label: "B",
    title: "声音重新引入身体",
    text: "录音要求呼吸、停顿、语气和环境噪声进入系统。它把“表达立场”转化为一段可被听见的身体痕迹。",
  },
  {
    label: "C",
    title: "地球成为情感回路",
    text: "战争坐标不只是地图标记，而是等待回应的伤口。每一次声波呼唤都会把蘑菇云替换为透明花朵与光点扩散。",
  },
];

const mechanismRows = [
  ["01", "战场坐标", "用户选择处于危机中的地理点位，系统显示蘑菇云作为冲突符号。"],
  ["02", "声波采集", "界面移除文字祈言，仅保留麦克风录制、声波分析、试听与发送。"],
  ["03", "情感转换", "录音被编码为可保存的声波数据，同时触发对应地点的状态变化。"],
  ["04", "视觉回响", "蘑菇云消失，透明底花朵从地表生长，粒子向外扩散。"],
];

const journeySteps = [
  "定位战争坐标",
  "面对蘑菇云图像",
  "录下真实呼唤",
  "试听并确认发送",
  "鲜花从地面生长",
  "历史声波被合播",
];

const reflectionItems = [
  {
    title: "不是解决战争的工具",
    text: "项目不假装技术能直接终止冲突，而是把“无力感”设计成一个必须发声的行动仪式。",
  },
  {
    title: "拒绝轻量化同情",
    text: "删除文字输入，是为了阻断低成本姿态表达，让用户必须承担自己的声音、时间和犹豫。",
  },
  {
    title: "把网络情绪转译为空间经验",
    text: "地球、蘑菇云、花朵和声波共同构成一个可观看、可聆听、可被反复进入的反战情感装置。",
  },
];

function PageLabel({ index, title }: { index: string; title: string }) {
  return (
    <div className="folio-label">
      <span>{index}</span>
      <strong>{title}</strong>
    </div>
  );
}

function AxisDiagram() {
  return (
    <div className="axis-diagram" aria-label="speculative design axes">
      <div className="axis-line axis-x" />
      <div className="axis-line axis-y" />
      <span className="axis-note top">情感强度</span>
      <span className="axis-note right">媒介距离</span>
      <div className="axis-dot dot-a">
        <span>typing</span>
      </div>
      <div className="axis-dot dot-b">
        <span>voice</span>
      </div>
      <div className="axis-dot dot-c">
        <span>bloom</span>
      </div>
      <svg viewBox="0 0 420 280" className="axis-curve" aria-hidden="true">
        <path d="M60 210 C145 188 174 120 236 116 C292 112 315 74 360 42" />
      </svg>
    </div>
  );
}

function IsometricField() {
  return (
    <div className="iso-field" aria-label="isometric emotional feedback system">
      <div className="iso-grid" />
      <div className="iso-cube cube-a">
        <span>VOICE</span>
      </div>
      <div className="iso-cube cube-b">
        <span>EARTH</span>
      </div>
      <div className="iso-cube cube-c">
        <span>BLOOM</span>
      </div>
      <div className="iso-cube cube-d" />
      <img className="iso-earth" src="/earth-blue-marble.jpg" alt="blue earth texture" />
      <img className="iso-cloud" src="/effect-assets/mushroom-cloud.png" alt="mushroom cloud texture" />
      <img className="iso-flower" src="/flower-assets/flower-06.png" alt="transparent flower texture" />
      <div className="iso-callout callout-a">sound call input</div>
      <div className="iso-callout callout-b">war signifier removed</div>
      <div className="iso-callout callout-c">particle bloom feedback</div>
    </div>
  );
}

function WaveModule() {
  return (
    <div className="wave-module">
      {Array.from({ length: 42 }).map((_, index) => (
        <span
          key={index}
          style={{ height: `${18 + Math.sin(index * 0.72) * 14 + (index % 5) * 3}px` }}
        />
      ))}
    </div>
  );
}

function FlowMap() {
  return (
    <div className="flow-map">
      {journeySteps.map((step, index) => (
        <div className="flow-node" key={step}>
          <span>{String(index + 1).padStart(2, "0")}</span>
          <strong>{step}</strong>
        </div>
      ))}
      <svg viewBox="0 0 1000 420" className="flow-lines" aria-hidden="true">
        <path d="M95 90 C220 30 304 128 412 88 C542 38 628 92 762 58 C840 42 900 64 942 118" />
        <path d="M118 310 C232 256 330 334 452 286 C554 246 650 310 776 260 C850 230 900 250 944 310" />
        <path d="M150 132 C246 194 322 206 442 168 C590 122 720 162 850 120" />
      </svg>
    </div>
  );
}

function GlobePanel() {
  return (
    <div className="globe-panel">
      <div className="globe-orbit orbit-a" />
      <div className="globe-orbit orbit-b" />
      <div className="globe-orbit orbit-c" />
      <img src="/earth-blue-marble.jpg" alt="interactive earth surface" />
      <span className="hotspot spot-a" />
      <span className="hotspot spot-b" />
      <span className="hotspot spot-c" />
      <span className="route-line route-a" />
      <span className="route-line route-b" />
      <span className="route-label">sound routes across distance</span>
    </div>
  );
}

export default function PortfolioDeck() {
  return (
    <main className="portfolio-shell">
      <section className="folio-page cover-page">
        <PageLabel index="00" title="cover / system overview" />
        <div className="cover-grid">
          <div className="cover-title">
            <p className="eyebrow">SPECULATIVE DESIGN PORTFOLIO</p>
            <h1>声波和平地球</h1>
            <h2>以真实声音替代网络文字的远方战争呼唤系统</h2>
            <p className="cover-abstract">
              一个面向战争中人类同胞的思辨交互作品。项目把全球战场坐标、蘑菇云贴图、声波录制、
              透明鲜花生长与粒子扩散整合为一套情感反馈机制，追问数字时代的同情是否需要重新获得身体。
            </p>
            <div className="meta-strip">
              {projectMeta.map(item => (
                <span key={item}>{item}</span>
              ))}
            </div>
          </div>
          <IsometricField />
          <div className="cover-side-note">
            <strong>Design Question</strong>
            <p>
              如果打字无法抵达远方的人，我们能否用声音建立一种更缓慢、更有重量的公共哀悼与和平愿望？
            </p>
          </div>
        </div>
      </section>

      <section className="folio-page thesis-page">
        <PageLabel index="01" title="problem framing / design position" />
        <div className="page-heading">
          <p className="eyebrow">FROM TYPING TO CALLING</p>
          <h2>删除文字祈言：把低成本表达转化为必须发声的身体行动</h2>
        </div>
        <div className="three-column">
          {thesisCards.map(card => (
            <article className="info-card" key={card.label}>
              <span>{card.label}</span>
              <h3>{card.title}</h3>
              <p>{card.text}</p>
            </article>
          ))}
        </div>
        <div className="analysis-grid">
          <AxisDiagram />
          <div className="annotation-panel">
            <h3>思辨立场</h3>
            <p>
              本项目不是设计一个“帮助用户表达祝福”的效率工具，而是设计一个带有阻力的仪式：
              系统拒绝键盘输入，只允许用户以声音面对战争坐标。
            </p>
            <ul>
              <li>文字：快速、可复制、可撤回。</li>
              <li>声音：有颤动、有犹豫、有不可完全修饰的身体痕迹。</li>
              <li>花朵：不是胜利图标，而是对蘑菇云视觉暴力的暂时覆盖。</li>
            </ul>
          </div>
        </div>
      </section>

      <section className="folio-page mechanism-page">
        <PageLabel index="02" title="system mechanism / voice protocol" />
        <div className="split-layout">
          <div>
            <p className="eyebrow">VOICE-ONLY EMOTIONAL FEEDBACK DESIGN</p>
            <h2>从战场坐标到声波花园的转换协议</h2>
            <p className="lead">
              系统将战争热点理解为需要被回应的地理伤口。用户的声音被编码为一次触发事件：
              它不直接改变现实战争，却在界面中完成一次象征性的修复，把毁灭图像替换为生长图像。
            </p>
          </div>
          <div className="protocol-table">
            {mechanismRows.map(row => (
              <div className="protocol-row" key={row[0]}>
                <span>{row[0]}</span>
                <strong>{row[1]}</strong>
                <p>{row[2]}</p>
              </div>
            ))}
          </div>
        </div>
        <div className="mechanism-board">
          <div className="device-frame">
            <div className="device-header">
              <Mic />
              <span>VOICE ONLY CONSOLE</span>
            </div>
            <WaveModule />
            <div className="button-row">
              <span>开始录制</span>
              <span>试听录音</span>
              <span>发射声波</span>
            </div>
          </div>
          <div className="signal-column">
            <Waves />
            <p>audio data URL</p>
            <MoveUpRight />
          </div>
          <div className="result-stack">
            <img src="/effect-assets/mushroom-cloud.png" alt="mushroom cloud symbol" />
            <span className="replace-arrow">replaced by</span>
            <img src="/flower-assets/flower-03.png" alt="flower bloom symbol" />
          </div>
        </div>
      </section>

      <section className="folio-page interaction-page">
        <PageLabel index="03" title="interaction journey / visual grammar" />
        <div className="page-heading compact">
          <p className="eyebrow">USER JOURNEY AND SYMBOLIC TRANSFORMATION</p>
          <h2>用户流程：从旁观战场到留下可被听见的呼唤</h2>
        </div>
        <FlowMap />
        <div className="visual-system">
          <article>
            <Globe2 />
            <h3>3D 地球</h3>
            <p>提供远距离观看的尺度，让用户意识到自己与战争现场之间存在巨大的空间间隔。</p>
          </article>
          <article>
            <Radio />
            <h3>蘑菇云贴图</h3>
            <p>以垂直于地球法线的静止贴图浮现在球面上，形成可见、不可回避的冲突标记。</p>
          </article>
          <article>
            <Flower2 />
            <h3>透明鲜花</h3>
            <p>由地表向外生长，大小错落，像被声音唤出的临时纪念物。</p>
          </article>
          <article>
            <Sparkles />
            <h3>光点粒子</h3>
            <p>扩散的粒子表现声波传播，也提示情感并不停止在单个用户身上。</p>
          </article>
        </div>
      </section>

      <section className="folio-page final-page">
        <PageLabel index="04" title="outcome / reflection" />
        <div className="final-grid">
          <div className="final-title">
            <p className="eyebrow">FINAL SYSTEM PRESENTATION</p>
            <h2>一个可滚动、可聆听、可生长的反战情感界面</h2>
            <p>
              最终项目以网页形式呈现。用户在全球战场热点之间移动，选择某个地点后无法输入文字，
              只能录下自己的声音。声音被保存为当地的历史声波，并触发地表图像从毁灭转向生长。
            </p>
          </div>
          <GlobePanel />
          <div className="reflection-list">
            {reflectionItems.map(item => (
              <article key={item.title}>
                <CircleDot />
                <h3>{item.title}</h3>
                <p>{item.text}</p>
              </article>
            ))}
          </div>
          <div className="spec-sheet">
            <h3>Prototype Components</h3>
            <div>
              <span><Boxes /> React interface</span>
              <span><Orbit /> Three.js globe</span>
              <span><AudioLines /> Web Audio recorder</span>
              <span><ScanLine /> Texture billboard</span>
              <span><Network /> Location data API</span>
              <span><Archive /> Voice archive</span>
              <span><Activity /> Particle feedback</span>
              <span><MapPin /> Conflict coordinates</span>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
