import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { ConflictLocation, PeaceMessage } from "./src/types";

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.use(express.json({ limit: "50mb" }));
app.use(express.urlencoded({ limit: "50mb", extended: true }));
app.use((req, res, next) => {
  res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate, proxy-revalidate");
  next();
});

// In-memory database of conflict locations
const INITIAL_LOCATIONS: ConflictLocation[] = [
  {
    id: "gaza",
    name: "加沙地带 (Gaza Strip)",
    lat: 31.42,
    lng: 34.42,
    status: "active",
    severity: 9,
    description: "长期处于严重武装对抗与生命安全危机中。祈愿战火早日平息，恢复繁荣与和平。",
    peaceMessageCount: 0,
    messages: []
  },
  {
    id: "ukraine",
    name: "乌克兰局势区 (Ukraine Sector)",
    lat: 48.37,
    lng: 37.52,
    status: "active",
    severity: 8,
    description: "饱受边境拉锯与空袭轰炸之苦。愿大地重现生机，枪炮停息，人民重返家园。",
    peaceMessageCount: 0,
    messages: []
  },
  {
    id: "yemen",
    name: "也门地区 (Yemen Crisis Zone)",
    lat: 15.35,
    lng: 44.20,
    status: "active",
    severity: 7,
    description: "长年人道主义危机，数百万人缺乏食物。愿枪声沉寂，让面包与生命重归宁静。",
    peaceMessageCount: 0,
    messages: []
  },
  {
    id: "syria",
    name: "叙利亚冲突带 (Syrian Conflict Area)",
    lat: 33.51,
    lng: 36.29,
    status: "active",
    severity: 8,
    description: "历史古都蒙受战乱尘土。愿废墟中绽放出希望的白色茉莉，和平重回大马士革。",
    peaceMessageCount: 0,
    messages: []
  },
  {
    id: "sudan",
    name: "苏丹冲突区 (Sudan Conflict Zone)",
    lat: 15.50,
    lng: 32.55,
    status: "active",
    severity: 7,
    description: "近年爆发严重武装冲突造成民众流离失所。愿两河交汇之地重燃和平曙光。",
    peaceMessageCount: 0,
    messages: []
  },
  {
    id: "congo",
    name: "刚果(金)东部 (Eastern DR Congo)",
    lat: -1.63,
    lng: 29.21,
    status: "active",
    severity: 6,
    description: "因矿产资源争夺，东部地带饱受武装冲突之苦。愿雨林深处不再有争端和猎枪。",
    peaceMessageCount: 0,
    messages: []
  },
  {
    id: "myanmar",
    name: "缅北区域 (Northern Myanmar)",
    lat: 24.00,
    lng: 97.50,
    status: "active",
    severity: 6,
    description: "民族与地方矛盾深厚，武装冲突频发。愿大山之间消除隔阂，重拾守望相助。",
    peaceMessageCount: 0,
    messages: []
  }
];

let locationsStore: ConflictLocation[] = JSON.parse(JSON.stringify(INITIAL_LOCATIONS));

type LocalVoiceAlias = {
  id: string;
  correctedName: string;
  aliases: string[];
};

const LOCAL_VOICE_ALIASES: LocalVoiceAlias[] = [
  {
    id: "gaza",
    correctedName: "加沙地带",
    aliases: ["加沙", "加沙地带", "巴勒斯坦", "袈裟", "佳沙", "嘉沙", "gaza", "gazastrip", "jia sha", "jiasha"],
  },
  {
    id: "ukraine",
    correctedName: "乌克兰",
    aliases: ["乌克兰", "乌克兰局势区", "污克兰", "无克兰", "乌可兰", "ukraine", "wu ke lan", "wukelan"],
  },
  {
    id: "yemen",
    correctedName: "也门",
    aliases: ["也门", "也门地区", "也萌", "叶门", "yemen", "ye men", "yemencrisis", "yemencrisiszone"],
  },
  {
    id: "syria",
    correctedName: "叙利亚",
    aliases: ["叙利亚", "叙利亚冲突带", "叙利雅", "虚利亚", "许利亚", "syria", "syrian", "xu li ya", "xuliya"],
  },
  {
    id: "sudan",
    correctedName: "苏丹",
    aliases: ["苏丹", "苏丹冲突区", "sudan", "su dan", "sudanconflict"],
  },
  {
    id: "congo",
    correctedName: "刚果(金)东部",
    aliases: ["刚果", "刚果金", "刚果（金）", "刚果东部", "刚果民主共和国", "congo", "drcongo", "drc", "gang guo", "gangguo", "gangguojin"],
  },
  {
    id: "myanmar",
    correctedName: "缅北区域",
    aliases: ["缅北", "缅甸", "缅北区域", "免北", "棉北", "面北", "myanmar", "burma", "mian bei", "mianbei", "mian dian", "miandian"],
  },
];

function normalizeVoiceText(value: string): string {
  return value
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9\u4e00-\u9fff]/g, "");
}

function levenshteinDistance(a: string, b: string): number {
  if (a === b) return 0;
  if (!a.length) return b.length;
  if (!b.length) return a.length;

  const prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  const curr = new Array<number>(b.length + 1);

  for (let i = 1; i <= a.length; i++) {
    curr[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      curr[j] = Math.min(curr[j - 1] + 1, prev[j] + 1, prev[j - 1] + cost);
    }
    for (let j = 0; j <= b.length; j++) prev[j] = curr[j];
  }

  return prev[b.length];
}

function scoreLocalVoiceMatch(query: string, alias: string): number {
  const q = normalizeVoiceText(query);
  const a = normalizeVoiceText(alias);
  if (!q || !a) return 0;
  if (q === a) return 1;
  if (q.includes(a)) return Math.min(0.96, 0.78 + (a.length / Math.max(q.length, 1)) * 0.18);
  if (a.includes(q) && q.length >= 2) return Math.min(0.92, 0.72 + (q.length / a.length) * 0.2);

  const distance = levenshteinDistance(q, a);
  const maxLen = Math.max(q.length, a.length);
  const similarity = 1 - distance / maxLen;
  return similarity >= 0.72 ? similarity : 0;
}

function findLocalVoiceMatch(text: string) {
  let best: { id: string; correctedName: string; confidence: number } | null = null;

  for (const item of LOCAL_VOICE_ALIASES) {
    const loc = locationsStore.find(l => l.id === item.id);
    const locationAliases = loc ? [loc.name] : [];

    for (const alias of [...item.aliases, ...locationAliases]) {
      const confidence = scoreLocalVoiceMatch(text, alias);
      if (!best || confidence > best.confidence) {
        best = { id: item.id, correctedName: item.correctedName, confidence };
      }
    }
  }

  return best && best.confidence >= 0.72 ? best : null;
}

// REST endpoints
app.get("/api/locations", (req, res) => {
  res.json(locationsStore);
});

// Reset simulation to original conflict states
app.post("/api/locations/reset", (req, res) => {
  locationsStore = JSON.parse(JSON.stringify(INITIAL_LOCATIONS));
  res.json({ success: true, data: locationsStore });
});

// Post a peace message for a specific location
app.post("/api/locations/:id/peace-message", (req, res) => {
  const { id } = req.params;
  const { author, text, audioData } = req.body;

  const loc = locationsStore.find(l => l.id === id);
  if (!loc) {
    return res.status(404).json({ success: false, message: "Location not found" });
  }

  const newMessage: PeaceMessage = {
    id: `msg-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
    author: author || "和平使者",
    text: text || "和平是一切美好的开端，愿这片土地重归安宁！",
    audioData,
    timestamp: new Date().toISOString()
  };

  loc.status = "peaceful";
  loc.messages.unshift(newMessage);
  loc.peaceMessageCount = loc.messages.length;

  res.json({ success: true, location: loc });
});

// voice-search with local pinyin and homophone matching
app.post("/api/locations/voice-search", (req, res) => {
  const { text } = req.body;
  if (!text || typeof text !== "string" || text.trim() === "") {
    return res.status(400).json({ success: false, message: "Empty transcript text provided." });
  }

  const match = findLocalVoiceMatch(text);
  if (!match) {
    return res.json({
      success: false,
      message: "未匹配到预置地区，请尝试中文名、英文名或拼音。"
    });
  }

  const loc = locationsStore.find(l => l.id === match.id);
  if (!loc) {
    return res.status(404).json({ success: false, message: "Matched location not found." });
  }

  res.json({
    success: true,
    result: {
      success: true,
      correctedName: match.correctedName,
      lat: loc.lat,
      lng: loc.lng,
      description: loc.description,
      confidence: match.confidence,
      matchedPredefinedId: loc.id,
    },
    allLocations: locationsStore
  });
});

// Setup Vite Dev Server / Static Asset Serving
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const disableHmr = process.env.DISABLE_HMR === "true";
    const hmrPort = Number(process.env.HMR_PORT) || 24679;
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: disableHmr ? { port: hmrPort, clientPort: hmrPort } : undefined,
        watch: disableHmr ? null : undefined,
      },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`和平地球 (Peaceful Earth) full-stack server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
