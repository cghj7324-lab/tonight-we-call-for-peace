import * as THREE from "three";

export interface ProceduralEarthResult {
  texture: THREE.CanvasTexture;
  getHeight: (u: number, v: number) => number;
}

/**
 * Procedurally draws an incredibly realistic, highly detailed world map on a canvas
 * and returns it as a canvas texture. Utilizes fractal-subdivided shoreline boundaries,
 * realistic island archipelagos, customized latitude-longitude biome gradients,
 * and glowing polar structures like the Aurora Borealis.
 */
export function createProceduralEarthTexture(): ProceduralEarthResult {
  const canvas = document.createElement("canvas");
  canvas.width = 2048;
  canvas.height = 1024;
  const ctx = canvas.getContext("2d");
  
  if (!ctx) {
    const dummyTexture = new THREE.CanvasTexture(canvas);
    return {
      texture: dummyTexture,
      getHeight: () => 0
    };
  }

  const width = canvas.width;
  const height = canvas.height;

  // 1. Deep Oceanic Blue Base with Soft Depth Gradients
  const oceanGrad = ctx.createLinearGradient(0, 0, 0, height);
  oceanGrad.addColorStop(0, "#010816");       // Deep dark polar waters
  oceanGrad.addColorStop(0.2, "#03102d");     // Temperate North waters
  oceanGrad.addColorStop(0.5, "#06183e");     // Deep Indigo Tropical ocean
  oceanGrad.addColorStop(0.8, "#03102d");     // Temperate South waters
  oceanGrad.addColorStop(1, "#010816");       // Antarctic waters
  ctx.fillStyle = oceanGrad;
  ctx.fillRect(0, 0, width, height);

  // Keep ocean base clean; avoid circular light spots under the scar lattice.
  for (let i = 0; i < 0; i++) {
    const rx = Math.random() * width;
    const ry = Math.random() * height;
    const size = 30 + Math.random() * 80;
    const grad = ctx.createRadialGradient(rx, ry, 0, rx, ry, size);
    grad.addColorStop(0, "rgba(8, 30, 75, 0.25)");
    grad.addColorStop(1, "rgba(8, 30, 75, 0)");
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(rx, ry, size, 0, Math.PI * 2);
    ctx.fill();
  }

  // Define simplified continental polygons to be fractal-subdivided
  const rawContinents = [
    // Eurasia (Europe + Asia + Middle East) - very detailed
    {
      points: [
        [0.46, 0.30], // Spain / Gibraltar / West Europe
        [0.45, 0.24], // France / West Europe
        [0.43, 0.24], // Ireland
        [0.46, 0.21], // Netherlands / Denmark
        [0.48, 0.16], // Norway / Scandinavia West
        [0.53, 0.11], // Northern Norway / Kola tip
        [0.56, 0.15], // Sweden / Baltic sea gulf inner
        [0.59, 0.18], // St. Petersburg / North Russia base
        [0.64, 0.13], // Northern Russia Pechora
        [0.72, 0.12], // North Siberia Ob Gulf
        [0.82, 0.14], // North Siberia Khatanga
        [0.91, 0.14], // Far Northeast Russia (Chukotka Peninsula)
        [0.94, 0.19], // Kamchatka Peninsula tip
        [0.92, 0.27], // Sea of Okhotsk / Sakhalin coast
        [0.89, 0.32], // Vladivostok / Primorsky coast
        [0.87, 0.35], // Korean Peninsula tip
        [0.85, 0.34], // Liaoning / Bohai Sea
        [0.84, 0.35], // Shandong Peninsula / Qingdao
        [0.84, 0.38], // China Jiangsu/Shanghai / Yangtze Delta
        [0.81, 0.41], // China Fujian/Guangdong / Taiwan Strait
        [0.80, 0.43], // Guangzhou / Pearl River Delta
        [0.78, 0.45], // Leizhou Peninsula / Hainan Strait
        [0.79, 0.48], // Vietnam / Indochina Mekong Delta
        [0.77, 0.49], // Cambodia / South Thailand Gulf
        [0.76, 0.54], // Southern Malaya Peninsula (Singapore)
        [0.74, 0.49], // Myanmar / Tanintharyi coast
        [0.72, 0.44], // Chittagong / Ganges Delta
        [0.71, 0.47], // East India coast / Chennai
        [0.69, 0.54], // Southern India tip (Kanyakumari)
        [0.67, 0.45], // West India / Mumbai coast
        [0.65, 0.43], // Indus River Delta / Pakistan
        [0.63, 0.44], // Strait of Hormuz / Persian Gulf
        [0.61, 0.49], // Yemen / Bab-el-Mandeb Strait
        [0.58, 0.45], // Red Sea Saudi coast
        [0.58, 0.38], // Egypt border / Sinai
        [0.54, 0.38], // Israel / Turkey (Asia Minor)
        [0.49, 0.35], // Greece / Athens
        [0.47, 0.37], // Italy / Rome / Naples
        [0.46, 0.34], // South France / Côte d'Azur
      ],
      type: "eurasia"
    },
    // Africa - detailed contours
    {
      points: [
        [0.48, 0.41], // Tunisia / Mediterranean
        [0.54, 0.42], // Alexandria / Delta Egypt
        [0.56, 0.46], // Red Sea Egypt coast
        [0.58, 0.48], // Eritrea / Bab-el-Mandeb
        [0.62, 0.49], // Horn of Africa (Somalia tip)
        [0.61, 0.55], // Tanzania Coast
        [0.60, 0.62], // Mozambique coast
        [0.57, 0.68], // Durban / South Africa east coast
        [0.55, 0.69], // Cape of Good Hope / Cape Town
        [0.52, 0.62], // Namibia coast
        [0.50, 0.53], // Angola / Congo estuary
        [0.48, 0.48], // Nigeria / Gulf of Guinea
        [0.42, 0.47], // Ivory Coast / Liberia / West Africa tip
        [0.40, 0.42], // Dakar / Senegal
        [0.42, 0.37], // Western Sahara / Mauritania
        [0.45, 0.34], // Morocco / Atlas Mountains
      ],
      type: "africa"
    },
    // North America - detailed contours
    {
      points: [
        [0.02, 0.15], // Alaska Bering Strait
        [0.08, 0.11], // Point Barrow Alaska (North)
        [0.15, 0.13], // Arctic Canada border
        [0.26, 0.14], // East Hudson Bay
        [0.34, 0.16], // Labrador Sea / Newfoundland
        [0.31, 0.22], // Nova Scotia
        [0.29, 0.26], // New York / Boston
        [0.28, 0.30], // Cape Hatteras / Carolina
        [0.29, 0.34], // Florida Peninsula / Miami
        [0.26, 0.35], // New Orleans / Gulf of Mexico
        [0.22, 0.36], // Texas / Houston
        [0.23, 0.41], // Yucatan Peninsula tip
        [0.21, 0.46], // Panama / Costa Rica
        [0.17, 0.41], // Acapulco / West Mexico
        [0.14, 0.38], // Baja California tip
        [0.14, 0.31], // California / Los Angeles
        [0.13, 0.24], // Washington / Seattle / Vancouver
        [0.08, 0.22], // Anchorage / Gulf of Alaska
        [0.04, 0.19], // Aleutian Islands base
      ],
      type: "americas"
    },
    // South America - detailed contours
    {
      points: [
        [0.23, 0.47], // Cartagena / Colombia
        [0.27, 0.45], // Caracas / Venezuela / Trinidad
        [0.32, 0.47], // coastline of Guianas
        [0.35, 0.50], // Amapá / Amazon Mouth
        [0.40, 0.54], // Brazil East Bulge (Recife)
        [0.38, 0.62], // Rio de Janeiro / São Paulo
        [0.35, 0.68], // Montevideo / Buenos Aires
        [0.33, 0.77], // East Patagonia (Argentina)
        [0.31, 0.81], // Tierra del Fuego / Cape Horn
        [0.29, 0.74], // Southern Chile West
        [0.26, 0.63], // Peru / Lima coast
        [0.24, 0.55], // Ecuador / Guayaquil
        [0.22, 0.50], // Colombia Pacific coast
      ],
      type: "south_america"
    },
    // Australia - detailed contours
    {
      points: [
        [0.81, 0.63], // Port Hedland / Broome Australia
        [0.85, 0.58], // Darwin coast
        [0.88, 0.59], // Gulf of Carpentaria
        [0.91, 0.57], // Cape York Peninsula tip
        [0.93, 0.62], // Southport / Gold Coast
        [0.92, 0.68], // Sydney / Southeast coast
        [0.90, 0.70], // Melbourne coast
        [0.87, 0.69], // Great Australian Bight
        [0.82, 0.68], // Southwest Albany Cape
        [0.80, 0.64], // Perth / West Coast
      ],
      type: "australia"
    },
    // Greenland
    {
      points: [
        [0.28, 0.08], [0.34, 0.07], [0.37, 0.12], [0.32, 0.17], [0.26, 0.12]
      ],
      type: "glacial"
    },
    // Antarctica
    {
      points: [
        [0.01, 0.91], [0.99, 0.91], [0.95, 0.98], [0.05, 0.98]
      ],
      type: "glacial"
    },
    
    // MADAGASCAR
    {
      points: [[0.62, 0.58], [0.63, 0.56], [0.64, 0.61], [0.63, 0.64], [0.62, 0.63]],
      type: "tropics"
    },
    // JAPAN
    {
      points: [[0.87, 0.27], [0.88, 0.26], [0.89, 0.31], [0.88, 0.33]],
      type: "eurasia"
    },
    // UK & IRELAND
    {
      points: [[0.46, 0.18], [0.48, 0.17], [0.48, 0.21], [0.47, 0.22]],
      type: "eurasia"
    },
    // NEW ZEALAND
    {
      points: [[0.97, 0.73], [0.98, 0.72], [0.99, 0.78], [0.98, 0.79]],
      type: "temperate"
    },
    // ICELAND
    {
      points: [[0.43, 0.13], [0.45, 0.13], [0.44, 0.15]],
      type: "glacial"
    },
    
    // ARCHIPELAGOS (INDONESIA / PHILIPPINES)
    // Sumatra
    {
      points: [[0.76, 0.50], [0.78, 0.49], [0.80, 0.51], [0.78, 0.53]],
      type: "tropics"
    },
    // Borneo
    {
      points: [[0.80, 0.46], [0.83, 0.45], [0.83, 0.49], [0.80, 0.49]],
      type: "tropics"
    },
    // Java
    {
      points: [[0.79, 0.53], [0.83, 0.53], [0.83, 0.55], [0.79, 0.55]],
      type: "tropics"
    },
    // New Guinea
    {
      points: [[0.87, 0.49], [0.91, 0.49], [0.90, 0.52], [0.86, 0.52]],
      type: "tropics"
    },
    // Philippines
    {
      points: [[0.83, 0.38], [0.84, 0.37], [0.84, 0.42], [0.83, 0.41]],
      type: "tropics"
    }
  ];

  /**
   * Deterministic Fractal Coastline Subdivision.
   * Interpolates points to make borders look naturally crumbly, high-resolution and geographical.
   */
  function subdivideCoastline(points: number[][], iterations: number = 3): number[][] {
    let current = points.map(p => [p[0], p[1]]);
    for (let iter = 0; iter < iterations; iter++) {
      const next: number[][] = [];
      for (let i = 0; i < current.length; i++) {
        const p1 = current[i];
        const p2 = current[(i + 1) % current.length];
        
        const midX = (p1[0] + p2[0]) / 2;
        const midY = (p1[1] + p2[1]) / 2;
        
        const dx = p2[0] - p1[0];
        const dy = p2[1] - p1[1];
        const len = Math.sqrt(dx * dx + dy * dy);
        
        next.push(p1);
        
        if (len > 0.001) {
          // Stable noise seed mapped directly from midpoint coordinate position
          const seedValue = Math.sin(midX * 9876.54 + midY * 3456.78) * 43758.5453;
          const rand = seedValue - Math.floor(seedValue);
          const offsetLimit = len * 0.25; 
          const offset = (rand - 0.5) * offsetLimit;
          
          const nx = -dy / len;
          const ny = dx / len;
          
          next.push([
            midX + nx * offset,
            midY + ny * offset
          ]);
        }
      }
      current = next;
    }
    return current;
  }

  // Pre-process all continents with fractal coastlines
  const detailedContinents = rawContinents.map(c => ({
    points: subdivideCoastline(c.points, c.points.length > 10 ? 3 : 2),
    type: c.type
  }));

  // 2. Draw Continental Shelf / Glow borders (Turquoise reef rings)
  // Drawn first underneath, expanding outward to represent shallow reefs
  detailedContinents.forEach(c => {
    ctx.shadowBlur = 0;
    ctx.beginPath();
    c.points.forEach((pt, idx) => {
      const x = pt[0] * width;
      const y = pt[1] * height;
      if (idx === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.closePath();

    ctx.strokeStyle = "rgba(14, 211, 238, 0.4)"; // bright turquoise reef ring
    ctx.lineWidth = 14;
    ctx.stroke();

    ctx.strokeStyle = "rgba(16, 185, 129, 0.2)"; // softer green shelf ring
    ctx.lineWidth = 32;
    ctx.stroke();
  });

  // 3. Draw Main Base Landmasses (Rich healthy green soil base)
  detailedContinents.forEach(c => {
    ctx.beginPath();
    c.points.forEach((pt, idx) => {
      const x = pt[0] * width;
      const y = pt[1] * height;
      if (idx === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.closePath();

    if (c.type === "glacial") {
      ctx.fillStyle = "#eff3f8"; // Cold icy white
    } else if (c.type === "africa") {
      ctx.fillStyle = "#1e4620"; // Dark savanna green core
    } else if (c.type === "americas") {
      ctx.fillStyle = "#1b4d22"; // Rich temperate moss green
    } else if (c.type === "south_america") {
      ctx.fillStyle = "#103f1b"; // Dense Amazon jungle green
    } else if (c.type === "australia") {
      ctx.fillStyle = "#2c4c38"; // Resilient outback brush green
    } else {
      ctx.fillStyle = "#20502a"; // Standard elegant forest base
    }
    ctx.fill();

    // Fine organic shoreline beach outline
    ctx.strokeStyle = "rgba(224, 185, 115, 0.6)"; // sand gold shore
    ctx.lineWidth = 2.0;
    ctx.stroke();
  });

  // 4. Source-Atop Geo Composition: Paint detailed mountains, deserts, and jungles securely on land
  ctx.globalCompositeOperation = "source-atop";

  // A. Sahara Desert (North Africa)
  {
    const grad = ctx.createRadialGradient(
      0.51 * width, 0.50 * height, 20,
      0.50 * width, 0.52 * height, 160
    );
    grad.addColorStop(0, "#dfb36b"); // blazing sand core
    grad.addColorStop(0.5, "#d5ac63"); // sandy golden brown
    grad.addColorStop(1, "rgba(32, 80, 42, 0)"); // fade out into savannah
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);
  }

  // B. Middle East / Arabian Peninsula Deserts
  {
    const grad = ctx.createRadialGradient(
      0.60 * width, 0.46 * height, 10,
      0.60 * width, 0.46 * height, 110
    );
    grad.addColorStop(0, "#dfb062"); 
    grad.addColorStop(0.7, "#ca9f52");
    grad.addColorStop(1, "rgba(32, 80, 42, 0)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);
  }

  // C. Central Asia Gobi Desert
  {
    const grad = ctx.createRadialGradient(
      0.75 * width, 0.35 * height, 10,
      0.75 * width, 0.35 * height, 120
    );
    grad.addColorStop(0, "#d1a868"); 
    grad.addColorStop(0.6, "#c09b5a");
    grad.addColorStop(1, "rgba(32, 80, 42, 0)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);
  }

  // D. Australian Outback Desert interior (reddish sand)
  {
    const grad = ctx.createRadialGradient(
      0.82 * width, 0.78 * height, 15,
      0.81 * width, 0.79 * height, 110
    );
    grad.addColorStop(0, "#bf5f3a"); // vibrant orange-red clay
    grad.addColorStop(0.5, "#ac5532");
    grad.addColorStop(1, "rgba(44, 76, 56, 0)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);
  }

  // E. Dense Tropical Basins (Amazon rainforest & Congo basin)
  const drawForestPatch = (cx: number, cy: number, r: number, col: string) => {
    const grd = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
    grd.addColorStop(0, col);
    grd.addColorStop(1, "rgba(32, 80, 42, 0)");
    ctx.fillStyle = grd;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
  };

  // Amazon Basin
  drawForestPatch(0.24 * width, 0.64 * height, 180, "#092f15");
  drawForestPatch(0.25 * width, 0.69 * height, 130, "#083316");
  
  // Congo Basin
  drawForestPatch(0.53 * width, 0.62 * height, 110, "#083a18");
  
  // Southeast Asia & archipelagos
  drawForestPatch(0.81 * width, 0.49 * height, 120, "#063e17");
  drawForestPatch(0.86 * width, 0.48 * height, 110, "#0a451d");

  // F. Mountain Ranges (Andes, Rockies, Himalayas, Alps, Urals)
  const drawMountainRidge = (points: [number, number][], size: number, col = "#726559") => {
    ctx.beginPath();
    ctx.strokeStyle = col;
    ctx.lineWidth = size;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    points.forEach((pt, idx) => {
      const x = pt[0] * width;
      const y = pt[1] * height;
      if (idx === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.stroke();

    // Snow capped peaks overlay
    ctx.strokeStyle = "#f0f4f8";
    ctx.lineWidth = size * 0.45;
    ctx.stroke();
  };

  // Rockies (North America)
  drawMountainRidge([[0.14, 0.18], [0.15, 0.24], [0.18, 0.30], [0.21, 0.36]], 16);
  // Andes (South America)
  drawMountainRidge([[0.18, 0.54], [0.20, 0.62], [0.22, 0.70], [0.24, 0.78], [0.29, 0.88], [0.26, 0.94]], 14);
  // Himalayas (Central Asia)
  drawMountainRidge([[0.66, 0.32], [0.70, 0.33], [0.75, 0.34], [0.78, 0.38]], 18, "#65594e");
  // Alps (Europe)
  drawMountainRidge([[0.47, 0.28], [0.50, 0.28], [0.52, 0.29]], 10, "#5a5046");
  // Urals (North Eurasia)
  drawMountainRidge([[0.59, 0.14], [0.59, 0.22], [0.58, 0.28]], 8, "#4b433b");

  // G. Glacial Ice Sheets (Pure snowy poles)
  {
    // North pole / northern tundra margin
    const gradN = ctx.createLinearGradient(0, 0, 0, 0.16 * height);
    gradN.addColorStop(0, "#f8fafc");
    gradN.addColorStop(0.7, "#edf2f7");
    gradN.addColorStop(1, "rgba(255, 255, 255, 0)");
    ctx.fillStyle = gradN;
    ctx.fillRect(0, 0, width, 0.16 * height);

    // Antarctica Sheet
    const gradS = ctx.createLinearGradient(0, 0.88 * height, 0, height);
    gradS.addColorStop(0, "rgba(255, 255, 255, 0)");
    gradS.addColorStop(0.3, "#edf2f7");
    gradS.addColorStop(1, "#fdfefe");
    ctx.fillStyle = gradS;
    ctx.fillRect(0, 0.88 * height, width, 0.13 * height);
  }

  // Draw procedural forests/vegetation texture grain (millions of trees effect)
  for (let i = 0; i < 9000; i++) {
    const rx = Math.random() * width;
    const ry = Math.random() * height;
    ctx.fillStyle = `rgba(34, 197, 94, ${0.08 + Math.random() * 0.12})`;
    ctx.fillRect(rx, ry, 2 + Math.random() * 2, 2 + Math.random() * 2);
  }

  // 5. Reset Composition Mode for Clouds, Auroras & Atmosphere
  ctx.globalCompositeOperation = "source-over";

  // 6. Draw Polar Auroras (Aurora Borealis & Australis)
  // Radiant flowing wavy bands of vibrant green and violet near the northern & southern edges
  const drawAurora = (yBase: number, colorPrimary: string, colorSecondary: string, amplitude: number) => {
    ctx.lineWidth = 15;
    ctx.shadowBlur = 30;
    
    // Wave 1
    ctx.shadowColor = colorPrimary;
    ctx.strokeStyle = colorPrimary;
    ctx.globalAlpha = 0.35;
    ctx.beginPath();
    ctx.moveTo(0, yBase);
    for (let x = 0; x <= width; x += 20) {
      const yMod = Math.sin(x * 0.008) * amplitude + Math.cos(x * 0.003) * (amplitude * 0.4);
      ctx.lineTo(x, yBase + yMod);
    }
    ctx.stroke();

    // Wave 2 (overlapping, slightly offset magenta-violet)
    ctx.lineWidth = 10;
    ctx.shadowColor = colorSecondary;
    ctx.strokeStyle = colorSecondary;
    ctx.globalAlpha = 0.25;
    ctx.beginPath();
    ctx.moveTo(0, yBase + 15);
    for (let x = 0; x <= width; x += 20) {
      const yMod = Math.sin(x * 0.007 + 1.2) * (amplitude * 0.9) + Math.cos(x * 0.004) * (amplitude * 0.3);
      ctx.lineTo(x, yBase + 10 + yMod);
    }
    ctx.stroke();

    ctx.globalAlpha = 1.0;
    ctx.shadowBlur = 0; // reset shadow
  };

  // Northern Aurora Borealis
  drawAurora(0.09 * height, "rgba(34, 211, 238, 0.6)", "rgba(168, 85, 247, 0.4)", 25);
  // Southern Aurora Australis
  drawAurora(0.92 * height, "rgba(52, 211, 153, 0.5)", "rgba(139, 92, 246, 0.3)", 18);

  // 7. Draw subtle weather currents without circular light spots.

  // Swirling storm / dynamic white weather wind currents
  ctx.strokeStyle = "rgba(245, 248, 255, 0.09)";
  ctx.lineWidth = 8;
  for (let s = 0; s < 6; s++) {
    const sx = Math.random() * width;
    const sy = Math.random() * height;
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    for (let j = 0; j < 12; j++) {
      const curvatureX = (Math.sin(j * 0.4) * 55) + (Math.random() * 25);
      const curvatureY = (Math.cos(j * 0.4) * 20) + (Math.random() * 15);
      ctx.quadraticCurveTo(sx + j * 35, sy + curvatureY, sx + j * 60, sy + curvatureX);
    }
    ctx.stroke();
  }

  // Create hidden canvas for 3D terrain heightmap to query for actual 3D sphere vertex displacement
  const heightCanvas = document.createElement("canvas");
  heightCanvas.width = 512;
  heightCanvas.height = 256;
  const hctx = heightCanvas.getContext("2d");
  
  if (hctx) {
    hctx.fillStyle = "#000000";
    hctx.fillRect(0, 0, 512, 256);

    // Render exact continental outlines to the heightmap canvas
    detailedContinents.forEach(c => {
      hctx.beginPath();
      c.points.forEach((pt, idx) => {
        const x = pt[0] * 512;
        const y = pt[1] * 256;
        if (idx === 0) hctx.moveTo(x, y);
        else hctx.lineTo(x, y);
      });
      hctx.closePath();
      
      if (c.type === "glacial") {
        hctx.fillStyle = "rgb(100, 100, 100)"; // polar glaciers slightly elevated
      } else {
        hctx.fillStyle = "rgb(140, 140, 140)"; // normal level land
      }
      hctx.fill();
    });

    // Draw mountains in bright white to raise them high
    const drawMountainRidgeHeight = (points: [number, number][], size: number) => {
      hctx.beginPath();
      hctx.strokeStyle = "rgb(200, 200, 200)"; // foothill slopes
      hctx.lineWidth = size * 0.4 * (256 / 1024);
      hctx.lineCap = "round";
      hctx.lineJoin = "round";
      points.forEach((pt, idx) => {
        const x = pt[0] * 512;
        const y = pt[1] * 256;
        if (idx === 0) hctx.moveTo(x, y);
        else hctx.lineTo(x, y);
      });
      hctx.stroke();

      hctx.beginPath();
      hctx.strokeStyle = "rgb(255, 255, 255)"; // sharp mountain peaks
      hctx.lineWidth = size * 0.15 * (256 / 1024);
      hctx.lineCap = "round";
      hctx.lineJoin = "round";
      points.forEach((pt, idx) => {
        const x = pt[0] * 512;
        const y = pt[1] * 256;
        if (idx === 0) hctx.moveTo(x, y);
        else hctx.lineTo(x, y);
      });
      hctx.stroke();
    };

    // Rockies (North America)
    drawMountainRidgeHeight([[0.14, 0.18], [0.15, 0.24], [0.18, 0.30], [0.21, 0.36]], 16);
    // Andes (South America)
    drawMountainRidgeHeight([[0.18, 0.54], [0.20, 0.62], [0.22, 0.70], [0.24, 0.78], [0.29, 0.88], [0.26, 0.94]], 14);
    // Himalayas (Central Asia)
    drawMountainRidgeHeight([[0.66, 0.32], [0.70, 0.33], [0.75, 0.34], [0.78, 0.38]], 18);
    // Alps (Europe)
    drawMountainRidgeHeight([[0.47, 0.28], [0.50, 0.28], [0.52, 0.29]], 10);
    // Urals (North Eurasia)
    drawMountainRidgeHeight([[0.59, 0.14], [0.59, 0.22], [0.58, 0.28]], 8);
  }

  // Set up image pixel lookup for vertices
  let getHeight = (u: number, v: number): number => 0;
  if (hctx) {
    const hImageData = hctx.getImageData(0, 0, 512, 256);
    const hData = hImageData.data;

    getHeight = (u: number, v: number): number => {
      let cu = u % 1.0;
      if (cu < 0) cu += 1.0;
      const cv = Math.max(0.0, Math.min(1.0, v));

      const px = Math.floor(cu * 511);
      const py = Math.floor((1.0 - cv) * 255);

      const index = (py * 512 + px) * 4;
      return hData[index] / 255.0; // returns 0.0 to 1.0
    };
  }

  // Feed final high resolution Canvas directly into standard Three.js Material mapping
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.ClampToEdgeWrapping;
  texture.colorSpace = THREE.SRGBColorSpace;
  return {
    texture,
    getHeight
  };
}

/**
 * Converts latitude and longitude coordinates into a 3D Vector3 position on a sphere of a given radius.
 */
export function latLngToVector3(lat: number, lng: number, radius: number): THREE.Vector3 {
  const latRad = (lat * Math.PI) / 180;
  const lngRad = (lng * Math.PI) / 180;

  // Exact Three.js SphereGeometry mapping coordinates (aligns 100% with standard equirectangular textures)
  const x = radius * Math.cos(latRad) * Math.cos(lngRad);
  const y = radius * Math.sin(latRad);
  const z = - radius * Math.cos(latRad) * Math.sin(lngRad);

  return new THREE.Vector3(x, y, z);
}

/**
 * Loads real Earth assets asynchronously and returns texture and getHeight lookup
 */
export function loadGlobeAssets(onLoaded: (result: {
  texture: THREE.CanvasTexture;
  getHeight: (u: number, v: number) => number;
}) => void) {
  const topologyImg = new Image();
  topologyImg.crossOrigin = "anonymous";
  topologyImg.onerror = () => {
    onLoaded(createProceduralEarthTexture());
  };
  topologyImg.src = "/earth-topology.png";
  topologyImg.onload = () => {
    // Heightmap matching real Earth boundaries
    const w = 512;
    const h = 256;
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    
    ctx.drawImage(topologyImg, 0, 0, w, h);
    const imgData = ctx.getImageData(0, 0, w, h);
    const data = imgData.data;

    // Standard high-resolution lookup
    const getHeight = (u: number, v: number): number => {
      let cu = u % 1.0;
      if (cu < 0) cu += 1.0;
      const cv = Math.max(0.0, Math.min(1.0, v));

      const px = Math.floor(cu * (w - 1));
      const py = Math.floor((1.0 - cv) * (h - 1));

      const idx = (py * w + px) * 4;
      return (data[idx] || 0) / 255.0; // Grayscale intensity
    };

    // Color texture matching the exact coordinates of topology!
    const colorCanvas = document.createElement("canvas");
    colorCanvas.width = 2048;
    colorCanvas.height = 1024;
    const cctx = colorCanvas.getContext("2d");
    if (!cctx) return;

    const cw = colorCanvas.width;
    const ch = colorCanvas.height;

    // 1. Fill Deep Space/Navy Marine Core
    const oceanGrad = cctx.createLinearGradient(0, 0, 0, ch);
    oceanGrad.addColorStop(0, "#010512");
    oceanGrad.addColorStop(0.2, "#01081a");
    oceanGrad.addColorStop(0.5, "#020f30");
    oceanGrad.addColorStop(0.8, "#01081a");
    oceanGrad.addColorStop(1, "#010512");
    cctx.fillStyle = oceanGrad;
    cctx.fillRect(0, 0, cw, ch);

    // Keep ocean base clean; avoid circular light spots under the scar lattice.
    for (let i = 0; i < 0; i++) {
      const rx = Math.random() * cw;
      const ry = Math.random() * ch;
      const size = 60 + Math.random() * 100;
      const grad = cctx.createRadialGradient(rx, ry, 0, rx, ry, size);
      grad.addColorStop(0, "rgba(8, 30, 75, 0.18)");
      grad.addColorStop(1, "rgba(8, 30, 75, 0)");
      cctx.fillStyle = grad;
      cctx.beginPath();
      cctx.arc(rx, ry, size, 0, Math.PI * 2);
      cctx.fill();
    }

    // Helper functions for regional biomes (Desert and Rainforest checks)
    const isDesertLoc = (lat: number, lng: number): boolean => {
      // Sahara
      if (lat >= 12 && lat <= 32 && lng >= -17 && lng <= 35) return true;
      // Arabian Desert
      if (lat >= 12 && lat <= 34 && lng >= 35 && lng <= 60) return true;
      // Gobi & Taklamakan
      if (lat >= 35 && lat <= 48 && lng >= 75 && lng <= 110) return true;
      // Thar Desert (Pakistan/India)
      if (lat >= 22 && lat <= 30 && lng >= 68 && lng <= 78) return true;
      // Australian interior outback
      if (lat >= -34 && lat <= -18 && lng >= 113 && lng <= 140) return true;
      // Kalahari / Namib
      if (lat >= -31 && lat <= -18 && lng >= 12 && lng <= 27) return true;
      // Atacama (West South America)
      if (lat >= -28 && lat <= -17 && lng >= -72 && lng <= -68) return true;
      // Mojave & SW USA Deserts
      if (lat >= 23 && lat <= 39 && lng >= -119 && lng <= -98) return true;
      return false;
    };

    const isRainforestLoc = (lat: number, lng: number): boolean => {
      // Amazon Basin
      if (lat >= -15 && lat <= 7 && lng >= -78 && lng <= -46) return true;
      // Congo Basin
      if (lat >= -6 && lat <= 6 && lng >= 9 && lng <= 29) return true;
      // Southeast Asia, Indonesia, Philippines, Papua New Guinea
      if (lat >= -10 && lat <= 12 && lng >= 95 && lng <= 155) return true;
      return false;
    };

    const muteLandColor = (r: number, g: number, b: number) => {
      const neutral = (r + g + b) / 3;
      return [
        Math.floor(r * 0.52 + neutral * 0.48),
        Math.floor(g * 0.52 + neutral * 0.48),
        Math.floor(b * 0.52 + neutral * 0.48),
      ];
    };

    // 2. Generate detailed landscape paint base from topology heights
    const landCanvas = document.createElement("canvas");
    landCanvas.width = w;
    landCanvas.height = h;
    const lctx = landCanvas.getContext("2d");
    if (lctx) {
      const landImgData = lctx.createImageData(w, h);
      const ldata = landImgData.data;

      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          const idx = (y * w + x) * 4;
          const heightVal = data[idx] / 255.0;

          if (heightVal > 0.015) {
            const lat = 90.0 - (y / h) * 180.0;
            const lng = -180.0 + (x / w) * 360.0;

            let r = 88, g = 105, b = 82; // Muted meadow grey-green

            if (lat > 62 || lat < -58) {
              // 1. Polar icecaps and snowy cold zones (North & South Poles)
              const tundraFactor = Math.min(1.0, (Math.abs(lat) - 58.0) / 11.0);
              r = Math.floor(180 * (1.0 - tundraFactor) + tundraFactor * 238);
              g = Math.floor(195 * (1.0 - tundraFactor) + tundraFactor * 242);
              b = Math.floor(210 * (1.0 - tundraFactor) + tundraFactor * 248);
            } else if (lat > 50 && lat <= 62) {
              // 2. Sub-polar Boreal pine coniferous forests (Taiga)
              r = 54;
              g = 69;
              b = 62;
            } else if (isDesertLoc(lat, lng)) {
              // 3. Sandy Deserts
              r = 158;
              g = 141;
              b = 108;
              if (heightVal > 0.20) {
                r = Math.floor(132 + (heightVal * 18));
                g = Math.floor(118 + (heightVal * 12));
                b = Math.floor(94 + (heightVal * 8));
              }
            } else if (isRainforestLoc(lat, lng)) {
              // 4. Equatorial lush Rainforests
              r = 45;
              g = 66;
              b = 50;
            } else {
              // 5. Temperate grasslands and Savannahs
              if (Math.abs(lat) < 23.5) {
                // Hot savannah (dry grassland olive)
                r = 112;
                g = 119;
                b = 91;
              } else {
                // Soft fertile temperate lands, intentionally low saturation
                r = 82;
                g = 104;
                b = 81;
              }
            }

            [r, g, b] = muteLandColor(r, g, b);

            // Terrain height plateau modifier
            if (heightVal > 0.40 && lat <= 62 && lat >= -58) {
              const t = (heightVal - 0.40) / 0.32;
              r = Math.floor(r * (1.0 - t) + t * 118);
              g = Math.floor(g * (1.0 - t) + t * 111);
              b = Math.floor(b * (1.0 - t) + t * 98);
            }

            // Mountain peaks snowy caps
            if (heightVal > 0.72) {
              const t = (heightVal - 0.72) / 0.28;
              r = Math.floor(r * (1.0 - t) + t * 248);
              g = Math.floor(g * (1.0 - t) + t * 250);
              b = Math.floor(b * (1.0 - t) + t * 255);
            }

            ldata[idx] = r;
            ldata[idx + 1] = g;
            ldata[idx + 2] = b;
            ldata[idx + 3] = 255;
          } else {
            ldata[idx] = 0;
            ldata[idx + 1] = 0;
            ldata[idx + 2] = 0;
            ldata[idx + 3] = 0;
          }
        }
      }
      lctx.putImageData(landImgData, 0, 0);
      cctx.drawImage(landCanvas, 0, 0, cw, ch);
    }

    // 3. Sandy shores & coral reefs glow outlines
    // This creates beautiful bright lines on shores!
    const tempCanvas = document.createElement("canvas");
    tempCanvas.width = cw;
    tempCanvas.height = ch;
    const tctx = tempCanvas.getContext("2d");
    if (tctx && lctx) {
      tctx.drawImage(landCanvas, 0, 0, cw, ch);
      
      // Softer ocean shelf back-glow
      cctx.shadowColor = "rgba(117, 139, 150, 0.35)"; // low-saturation shelf glow
      cctx.shadowBlur = 8;
      cctx.globalAlpha = 0.28;
      cctx.drawImage(tempCanvas, 0, 0);
      
      // Clean up shadow and alpha
      cctx.shadowBlur = 0;
      cctx.globalAlpha = 1.0;
    }

    // Draw low-saturation land grain safely on land
    for (let i = 0; i < 15000; i++) {
      const rx = Math.random() * cw;
      const ry = Math.random() * ch;
      const tu = rx / cw;
      const tv = 1.0 - (ry / ch);
      if (getHeight(tu, tv) > 0.02) {
        cctx.fillStyle = `rgba(132, 145, 118, ${0.045 + Math.random() * 0.08})`;
        cctx.fillRect(rx, ry, 2 + Math.random() * 2, 2 + Math.random() * 2);
      }
    }

    // 4. Polar Auroras (Aurora Borealis & Australis)
    const drawAurora = (yBase: number, colorPrimary: string, colorSecondary: string, amplitude: number) => {
      cctx.lineWidth = 14;
      cctx.shadowBlur = 25;
      
      cctx.shadowColor = colorPrimary;
      cctx.strokeStyle = colorPrimary;
      cctx.globalAlpha = 0.35;
      cctx.beginPath();
      cctx.moveTo(0, yBase);
      for (let x = 0; x <= cw; x += 20) {
        const yMod = Math.sin(x * 0.008) * amplitude + Math.cos(x * 0.003) * (amplitude * 0.4);
        cctx.lineTo(x, yBase + yMod);
      }
      cctx.stroke();

      cctx.lineWidth = 9;
      cctx.shadowColor = colorSecondary;
      cctx.strokeStyle = colorSecondary;
      cctx.globalAlpha = 0.25;
      cctx.beginPath();
      cctx.moveTo(0, yBase + 15);
      for (let x = 0; x <= cw; x += 20) {
        const yMod = Math.sin(x * 0.007 + 1.2) * (amplitude * 0.9) + Math.cos(x * 0.004) * (amplitude * 0.3);
        cctx.lineTo(x, yBase + 10 + yMod);
      }
      cctx.stroke();

      cctx.globalAlpha = 1.0;
      cctx.shadowBlur = 0;
    };

    drawAurora(0.09 * ch, "rgba(34, 211, 238, 0.55)", "rgba(168, 85, 247, 0.35)", 22);
    drawAurora(0.92 * ch, "rgba(52, 211, 153, 0.5)", "rgba(139, 92, 246, 0.3)", 16);

    // 5. Ambient weather currents without circular light spots.

    cctx.strokeStyle = "rgba(245, 248, 255, 0.07)";
    cctx.lineWidth = 6;
    for (let s = 0; s < 5; s++) {
      const sx = Math.random() * cw;
      const sy = Math.random() * ch;
      cctx.beginPath();
      cctx.moveTo(sx, sy);
      for (let j = 0; j < 10; j++) {
        const curvatureX = (Math.sin(j * 0.4) * 45) + (Math.random() * 20);
        const curvatureY = (Math.cos(j * 0.4) * 15) + (Math.random() * 10);
        cctx.quadraticCurveTo(sx + j * 30, sy + curvatureY, sx + j * 50, sy + curvatureX);
      }
      cctx.stroke();
    }

    const texture = new THREE.CanvasTexture(colorCanvas);
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.ClampToEdgeWrapping;
    texture.colorSpace = THREE.SRGBColorSpace;

    onLoaded({
      texture,
      getHeight
    });
  };
}
