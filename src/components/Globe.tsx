import React, { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { ConflictLocation } from "../types";
import { latLngToVector3, loadGlobeAssets } from "../utils/globeUtils";

const COUNTRIES = [
  { name: "中国 (China)", lat: 34.3, lng: 108.9 },
  { name: "美国 (USA)", lat: 37.09, lng: -95.71 },
  { name: "日本 (Japan)", lat: 36.2, lng: 138.25 },
  { name: "巴西 (Brazil)", lat: -14.23, lng: -51.92 },
  { name: "澳大利亚 (Australia)", lat: -25.27, lng: 133.77 },
  { name: "俄罗斯 (Russia)", lat: 61.5, lng: 105.3 },
  { name: "埃及 (Egypt)", lat: 26.8, lng: 30.8 },
  { name: "南非 (South Africa)", lat: -30.55, lng: 22.9 },
  { name: "法国 (France)", lat: 46.22, lng: 2.21 },
  { name: "英国 (UK)", lat: 55.37, lng: -3.43 },
  { name: "加拿大 (Canada)", lat: 56.13, lng: -106.34 },
  { name: "印度 (India)", lat: 20.59, lng: 78.96 },
  { name: "沙特 (Saudi Arabia)", lat: 23.88, lng: 45.07 },
  { name: "阿根廷 (Argentina)", lat: -38.41, lng: -63.61 },
  { name: "冰岛 (Iceland)", lat: 64.9, lng: -18.5 },
  { name: "新西兰 (New Zealand)", lat: -40.9, lng: 174.88 },
  { name: "格陵兰 (Greenland)", lat: 71.7, lng: -42.6 },
];

interface GlobeProps {
  locations: ConflictLocation[];
  selectedLocationId: string | null;
  onSelectLocation: (location: ConflictLocation) => void;
}

const MUSHROOM_CLOUD_MODEL_SCALE = 0.59;

export default function Globe({ locations, selectedLocationId, onSelectLocation }: GlobeProps) {
  const mountRef = useRef<HTMLDivElement>(null);
  const [hoveredLocation, setHoveredLocation] = useState<ConflictLocation | null>(null);
  const [loadingAssets, setLoadingAssets] = useState(true);
  const countryLabelsRefs = useRef<(HTMLDivElement | null)[]>([]);
  const rebuildHotspotsRef = useRef<() => void>(() => {});
  const triggerHealingRef = useRef<(location: ConflictLocation) => void>(() => {});
  const syncHealingStateRef = useRef<(locations: ConflictLocation[]) => void>(() => {});
  const resetHealingRef = useRef<() => void>(() => {});
  const hoveredLocationIdRef = useRef<string | null>(null);

  // Keep references to access inside animate loop without re-running effects
  const stateRef = useRef({
    locations,
    selectedLocationId,
    onSelectLocation,
    isDragging: false,
    isPinching: false,
    startX: 0,
    startY: 0,
    mouseDownX: 0,
    mouseDownY: 0,
    touchStartDistance: 0,
    touchStartZoom: 1.0,
    rotX: 0.1,
    rotY: -1.5,
    targetRotX: 0.1,
    targetRotY: -1.5,
    zoom: 1.0,
    targetZoom: 1.0,
  });

  // Update state values inside current ref
  useEffect(() => {
    const previousLocations = stateRef.current.locations;
    const healingTransitions =
      previousLocations.length > 0
        ? locations.filter(next => {
            const prev = previousLocations.find(item => item.id === next.id);
            return prev?.status === "active" && next.status === "peaceful";
          })
        : [];
    const hasResetTransition =
      previousLocations.some(item => item.status === "peaceful") &&
      locations.length > 0 &&
      locations.every(item => item.status === "active");
    const healingTransitionIds = new Set(healingTransitions.map(item => item.id));

    stateRef.current.locations = locations;
    stateRef.current.selectedLocationId = selectedLocationId;
    stateRef.current.onSelectLocation = onSelectLocation;
    rebuildHotspotsRef.current();

    // Smoothly rotate the globe to center the selected location
    if (selectedLocationId) {
      const selected = locations.find(l => l.id === selectedLocationId);
      if (selected) {
        const targetX = (selected.lat * Math.PI) / 180;
        const targetY = -((selected.lng * Math.PI) / 180 + Math.PI / 2);

        stateRef.current.targetRotX = targetX;
        stateRef.current.targetRotY = targetY;
        stateRef.current.targetZoom = 1.35; // Zoom in slightly
      }
    } else {
      stateRef.current.targetZoom = 1.0;
    }

    if (hasResetTransition) {
      resetHealingRef.current();
    } else {
      syncHealingStateRef.current(
        locations.filter(item => item.status === "peaceful" && !healingTransitionIds.has(item.id))
      );
      healingTransitions.forEach(location => triggerHealingRef.current(location));
    }
  }, [locations, selectedLocationId, onSelectLocation]);

  useEffect(() => {
    if (!mountRef.current) return;

    let destroyed = false;
    let reqId: number;
    let resizeObserver: ResizeObserver | null = null;
    let el: HTMLCanvasElement | null = null;
    let renderer: THREE.WebGLRenderer | null = null;
    let earthTexture: THREE.CanvasTexture | null = null;
    let restoredEarthTexture: THREE.CanvasTexture | null = null;
    let starGeo: THREE.BufferGeometry | null = null;
    let starMat: THREE.PointsMaterial | null = null;
    let earthGeo: THREE.SphereGeometry | null = null;
    let earthMat: THREE.MeshStandardMaterial | null = null;
    let restoredEarthMat: THREE.MeshStandardMaterial | null = null;
    let glowGeo: THREE.SphereGeometry | null = null;
    let glowMat: THREE.MeshBasicMaterial | null = null;
    let cloudsGeo: THREE.SphereGeometry | null = null;
    let cloudsMat: THREE.MeshBasicMaterial | null = null;
    let scarTexture: THREE.CanvasTexture | null = null;
    let healingParticleGeo: THREE.BufferGeometry | null = null;
    let healingParticleMat: THREE.PointsMaterial | null = null;
    let doveTexture: THREE.CanvasTexture | null = null;
    const doveMaterials: THREE.SpriteMaterial[] = [];
    const mushroomCloudGeometries: THREE.BufferGeometry[] = [];
    const mushroomCloudMaterials: THREE.Material[] = [];
    const mushroomAshGeometries: THREE.BufferGeometry[] = [];
    const mushroomAshMaterials: THREE.PointsMaterial[] = [];
    const mushroomHeatGeometries: THREE.BufferGeometry[] = [];
    const mushroomHeatMaterials: THREE.ShaderMaterial[] = [];
    const flowerTextures: THREE.Texture[] = [];
    const flowerSpriteMaterials: THREE.SpriteMaterial[] = [];
    const voiceBubbleTextures: THREE.CanvasTexture[] = [];
    const voiceBubbleMaterials: THREE.SpriteMaterial[] = [];
    const sparkleGeometries: THREE.BufferGeometry[] = [];
    const sparkleMaterials: THREE.PointsMaterial[] = [];

    let onMouseDown: (e: MouseEvent) => void;
    let onMouseMove: (e: MouseEvent) => void;
    let onMouseUp: (e: MouseEvent) => void;
    let onWheel: (e: WheelEvent) => void;
    let onTouchStart: (e: TouchEvent) => void;
    let onTouchMove: (e: TouchEvent) => void;
    let onTouchEnd: (e: TouchEvent) => void;

    loadGlobeAssets((assets) => {
      if (destroyed || !mountRef.current) return;

      const { texture, getHeight } = assets;
      earthTexture = texture;

      // 1. Scene Setup
      const width = mountRef.current.clientWidth;
      const height = mountRef.current.clientHeight;

      const scene = new THREE.Scene();
      scene.background = null; 

      const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 100);
      camera.position.z = 7;

      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
      renderer.setSize(width, height);
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      mountRef.current.appendChild(renderer.domElement);
      el = renderer.domElement;
      const clock = new THREE.Clock();

      // 2. Lighting Setup
      const ambientLight = new THREE.AmbientLight(0xffffff, 0.5);
      scene.add(ambientLight);

      const sunLight = new THREE.DirectionalLight(0xffffff, 1.8);
      sunLight.position.set(5, 3, 5);
      scene.add(sunLight);

      const rimLight = new THREE.DirectionalLight(0x0ea5e9, 0.9); // Pale blue back glow
      rimLight.position.set(-5, -3, -5);
      scene.add(rimLight);

      // 3. Stars / Galaxy particles
      const starCount = 1000;
      starGeo = new THREE.BufferGeometry();
      const starPos = new Float32Array(starCount * 3);
      const starColor = new Float32Array(starCount * 3);

      for (let i = 0; i < starCount; i++) {
        const theta = Math.random() * Math.PI * 2;
        const phi = Math.acos(Math.random() * 2 - 1);
        const r = 20 + Math.random() * 30;

        starPos[i * 3] = r * Math.sin(phi) * Math.sin(theta);
        starPos[i * 3 + 1] = r * Math.cos(phi);
        starPos[i * 3 + 2] = r * Math.sin(phi) * Math.cos(theta);

        const rColor = Math.random();
        if (rColor > 0.7) {
          starColor[i * 3] = 0.5; // cyanish
          starColor[i * 3 + 1] = 0.8;
          starColor[i * 3 + 2] = 1.0;
        } else if (rColor > 0.4) {
          starColor[i * 3] = 1.0; // bright white
          starColor[i * 3 + 1] = 1.0;
          starColor[i * 3 + 2] = 1.0;
        } else {
          starColor[i * 3] = 0.8; // soft yellow
          starColor[i * 3 + 1] = 0.7;
          starColor[i * 3 + 2] = 1.0;
        }
      }
      starGeo.setAttribute("position", new THREE.BufferAttribute(starPos, 3));
      starGeo.setAttribute("color", new THREE.BufferAttribute(starColor, 3));
      starMat = new THREE.PointsMaterial({
        size: 0.15,
        vertexColors: true,
        transparent: true,
        opacity: 0.8,
      });
      const starPoints = new THREE.Points(starGeo, starMat);
      scene.add(starPoints);

      // 4. Earth Sphere with actual 3D physical terrain displacement
      const earthRadius = 2.0;
      const countryPositions = COUNTRIES.map(c => latLngToVector3(c.lat, c.lng, earthRadius + 0.12));
      const labelPos = new THREE.Vector3();
      const labelProjectedPos = new THREE.Vector3();
      const getTerrainDisplacement = (u: number, v: number, heightVal: number) => {
        const noise = Math.sin(u * 220) * Math.sin(v * 220) * 0.11 + Math.cos(u * 440 + v * 300) * 0.04;
        if (heightVal > 0.015) {
          return 0.035 + heightVal * 0.13 + noise * 0.032;
        }
        return noise * 0.006;
      };
      earthGeo = new THREE.SphereGeometry(earthRadius, 120, 120);
      
      const positionAttr = earthGeo.attributes.position;
      const uvAttr = earthGeo.attributes.uv;
      const tempPos = new THREE.Vector3();
      for (let i = 0; i < positionAttr.count; i++) {
        tempPos.fromBufferAttribute(positionAttr, i);
        const normal = tempPos.clone().normalize();
        
        const u = uvAttr.getX(i);
        const v = uvAttr.getY(i);

        const heightVal = getHeight(u, v); // 0.0 to 1.0 from heightmap

        const displacement = getTerrainDisplacement(u, v, heightVal);

        tempPos.addScaledVector(normal, displacement);
        positionAttr.setXYZ(i, tempPos.x, tempPos.y, tempPos.z);
      }
      earthGeo.computeVertexNormals();

      const createRestoredEarthTexture = () => {
        const canvas = document.createElement("canvas");
        canvas.width = 1024;
        canvas.height = 512;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          return new THREE.CanvasTexture(canvas);
        }

        const w = canvas.width;
        const h = canvas.height;
        const image = ctx.createImageData(w, h);
        const pixels = image.data;

        for (let y = 0; y < h; y++) {
          const v = 1 - y / (h - 1);
          const lat = 90 - (y / h) * 180;
          const oceanBand = Math.sin((y / h) * Math.PI);

          for (let x = 0; x < w; x++) {
            const u = x / (w - 1);
            const heightVal = getHeight(u, v);
            const idx = (y * w + x) * 4;

            if (heightVal > 0.015) {
              let r = 43;
              let g = 132;
              let b = 70;

              if (Math.abs(lat) > 62) {
                const t = Math.min(1, (Math.abs(lat) - 62) / 18);
                r = Math.floor(r * (1 - t) + 230 * t);
                g = Math.floor(g * (1 - t) + 238 * t);
                b = Math.floor(b * (1 - t) + 242 * t);
              } else if (Math.abs(lat) < 18) {
                r = 25;
                g = 118;
                b = 58;
              } else if (heightVal > 0.55) {
                const t = Math.min(1, (heightVal - 0.55) / 0.35);
                r = Math.floor(r * (1 - t) + 150 * t);
                g = Math.floor(g * (1 - t) + 150 * t);
                b = Math.floor(b * (1 - t) + 135 * t);
              }

              pixels[idx] = r;
              pixels[idx + 1] = g;
              pixels[idx + 2] = b;
              pixels[idx + 3] = 255;
            } else {
              pixels[idx] = Math.floor(8 + oceanBand * 10);
              pixels[idx + 1] = Math.floor(70 + oceanBand * 45);
              pixels[idx + 2] = Math.floor(135 + oceanBand * 70);
              pixels[idx + 3] = 255;
            }
          }
        }

        ctx.putImageData(image, 0, 0);
        const texture = new THREE.CanvasTexture(canvas);
        texture.wrapS = THREE.RepeatWrapping;
        texture.wrapT = THREE.ClampToEdgeWrapping;
        texture.colorSpace = THREE.SRGBColorSpace;
        texture.needsUpdate = true;
        return texture;
      };

      earthMat = new THREE.MeshStandardMaterial({
        map: earthTexture,
        color: 0xd2d0c7,
        roughness: 0.82,
        metalness: 0.02,
        flatShading: true, // low-poly tactile look
      });
      const earthMesh = new THREE.Mesh(earthGeo, earthMat);

      // Grid Container
      const globeGroup = new THREE.Group();
      globeGroup.add(earthMesh);

      restoredEarthTexture = createRestoredEarthTexture();
      restoredEarthMat = new THREE.MeshStandardMaterial({
        map: restoredEarthTexture,
        color: 0xffffff,
        roughness: 0.72,
        metalness: 0.01,
        flatShading: true,
        transparent: true,
        opacity: 0,
        depthWrite: false,
      });
      const restoredEarthMesh = new THREE.Mesh(earthGeo, restoredEarthMat);
      restoredEarthMesh.scale.setScalar(1.002);
      restoredEarthMesh.renderOrder = 0.5;
      globeGroup.add(restoredEarthMesh);
      scene.add(globeGroup);

      // Atmospheric outer glow mesh
      glowGeo = new THREE.SphereGeometry(earthRadius + 0.08, 32, 32);
      glowMat = new THREE.MeshBasicMaterial({
        color: 0x0ea5e9,
        transparent: true,
        opacity: 0.12,
        side: THREE.BackSide,
      });
      const glowMesh = new THREE.Mesh(glowGeo, glowMat);
      globeGroup.add(glowMesh);

      const createScarLatticeTexture = () => {
        const canvas = document.createElement("canvas");
        canvas.width = 2048;
        canvas.height = 1024;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          const texture = new THREE.CanvasTexture(canvas);
          return { texture, redraw: () => {} };
        }

        const w = canvas.width;
        const h = canvas.height;

        ctx.clearRect(0, 0, w, h);

        const drawFourPointStar = (x: number, y: number, radius: number) => {
          const radiusX = radius;
          const radiusY = radius;
          const innerX = radiusX * 0.24;
          const innerY = radiusY * 0.34;
          ctx.beginPath();
          ctx.moveTo(x, y - radiusY);
          ctx.quadraticCurveTo(x + innerX, y - innerY, x + radiusX, y);
          ctx.quadraticCurveTo(x + innerX, y + innerY, x, y + radiusY);
          ctx.quadraticCurveTo(x - innerX, y + innerY, x - radiusX, y);
          ctx.quadraticCurveTo(x - innerX, y - innerY, x, y - radiusY);
          ctx.closePath();
          ctx.fill();
        };

        ctx.save();
        ctx.translate(w / 2, h / 2);
        ctx.rotate(-Math.PI / 4);

        const gridStep = 86;
        const span = Math.sqrt(w * w + h * h) + gridStep * 4;
        const start = -Math.ceil(span / gridStep) * gridStep;
        const end = Math.ceil(span / gridStep) * gridStep;

        ctx.lineCap = "round";
        ctx.lineJoin = "round";
        ctx.shadowColor = "rgba(255, 0, 0, 0.18)";
        ctx.shadowBlur = 2;
        ctx.strokeStyle = "rgba(255, 20, 16, 0.46)";
        ctx.lineWidth = 1.15;

        for (let p = start; p <= end; p += gridStep) {
          ctx.beginPath();
          ctx.moveTo(p, start);
          ctx.lineTo(p, end);
          ctx.moveTo(start, p);
          ctx.lineTo(end, p);
          ctx.stroke();
        }

        ctx.shadowColor = "rgba(255, 0, 0, 0.36)";
        ctx.shadowBlur = 5;
        ctx.fillStyle = "rgba(255, 16, 12, 0.95)";
        for (let y = start; y <= end; y += gridStep) {
          for (let x = start; x <= end; x += gridStep) {
            const radius = 14.4 + Math.sin(x * 0.017 + y * 0.013) * 1.5;
            drawFourPointStar(x, y, radius);
          }
        }
        ctx.restore();

        const baseCanvas = document.createElement("canvas");
        baseCanvas.width = w;
        baseCanvas.height = h;
        const baseCtx = baseCanvas.getContext("2d");
        if (baseCtx) {
          baseCtx.drawImage(canvas, 0, 0);
        }

        const texture = new THREE.CanvasTexture(canvas);
        texture.colorSpace = THREE.SRGBColorSpace;
        texture.anisotropy = Math.min(renderer!.capabilities.getMaxAnisotropy(), 8);
        texture.wrapS = THREE.RepeatWrapping;
        texture.wrapT = THREE.ClampToEdgeWrapping;
        texture.needsUpdate = true;

        const redraw = (zones: {
          u: number;
          v: number;
          lat: number;
          lng: number;
          startTime: number;
          radiusPx: number;
          duration: number;
          complete: boolean;
        }[], now: number, rotationTurns = 0) => {
          ctx.clearRect(0, 0, w, h);
          ctx.drawImage(baseCanvas, 0, 0);

          if (zones.length > 0) {
            ctx.save();
            ctx.globalCompositeOperation = "destination-out";
            zones.forEach(zone => {
              const progress = zone.complete
                ? 1
                : Math.max(0, Math.min(1, (now - zone.startTime) / zone.duration));
              if (progress <= 0) return;

              const eased = progress * progress * (3 - 2 * progress);
              const correctedU = ((zone.lng / 360 + 0.5 - rotationTurns) % 1 + 1) % 1;
              const centerX = correctedU * w;
              const centerY = zone.v * h;
              const radiusX = zone.radiusPx * (0.25 + eased * 0.75);
              const radiusY = radiusX * 0.68;
              const alpha = Math.min(1, eased * 1.15);

              [-w, 0, w].forEach(offsetX => {
                const grad = ctx.createRadialGradient(centerX + offsetX, centerY, 0, centerX + offsetX, centerY, radiusX);
                grad.addColorStop(0, `rgba(0, 0, 0, ${alpha})`);
                grad.addColorStop(0.62, `rgba(0, 0, 0, ${alpha * 0.86})`);
                grad.addColorStop(1, "rgba(0, 0, 0, 0)");
                ctx.fillStyle = grad;
                ctx.beginPath();
                ctx.ellipse(centerX + offsetX, centerY, radiusX, radiusY, 0, 0, Math.PI * 2);
                ctx.fill();
              });
            });
            ctx.restore();
          }

          texture.needsUpdate = true;
        };

        return { texture, redraw };
      };

      // Rotating red scar lattice overlay.
      const scarLattice = createScarLatticeTexture();
      scarTexture = scarLattice.texture;
      cloudsGeo = new THREE.SphereGeometry(earthRadius + 0.018, 96, 96);
      cloudsMat = new THREE.MeshBasicMaterial({
        map: scarTexture,
        color: 0xffffff,
        transparent: true,
        opacity: 0.9,
        alphaTest: 0.025,
        depthTest: true,
        depthWrite: false,
        blending: THREE.NormalBlending,
      });
      cloudsMat.toneMapped = false;
      const cloudsMesh = new THREE.Mesh(cloudsGeo, cloudsMat);
      cloudsMesh.renderOrder = 1;
      globeGroup.add(cloudsMesh);

      const scarHealingZones = new Map<string, {
        u: number;
        v: number;
        lat: number;
        lng: number;
        startTime: number;
        radiusPx: number;
        duration: number;
        complete: boolean;
      }>();
      let scarTextureDirty = true;

      const locationToScarZone = (location: ConflictLocation, startTime: number, complete: boolean) => ({
        u: (location.lng + 180) / 360,
        v: (90 - location.lat) / 180,
        lat: location.lat,
        lng: location.lng,
        startTime,
        radiusPx: 210,
        duration: 3.4,
        complete,
      });

      const createDoveTexture = () => {
        const canvas = document.createElement("canvas");
        canvas.width = 128;
        canvas.height = 128;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          return new THREE.CanvasTexture(canvas);
        }

        ctx.clearRect(0, 0, 128, 128);
        ctx.fillStyle = "rgba(255, 255, 255, 0.96)";
        ctx.shadowColor = "rgba(255, 255, 255, 0.65)";
        ctx.shadowBlur = 8;

        ctx.beginPath();
        ctx.moveTo(25, 68);
        ctx.bezierCurveTo(42, 46, 55, 43, 68, 58);
        ctx.bezierCurveTo(78, 45, 94, 40, 108, 48);
        ctx.bezierCurveTo(94, 57, 84, 67, 79, 82);
        ctx.bezierCurveTo(66, 76, 53, 75, 36, 86);
        ctx.bezierCurveTo(43, 78, 37, 70, 25, 68);
        ctx.closePath();
        ctx.fill();

        ctx.beginPath();
        ctx.moveTo(62, 58);
        ctx.bezierCurveTo(52, 33, 38, 22, 20, 18);
        ctx.bezierCurveTo(35, 43, 41, 61, 58, 70);
        ctx.closePath();
        ctx.fill();

        ctx.beginPath();
        ctx.moveTo(72, 60);
        ctx.bezierCurveTo(88, 32, 105, 24, 122, 25);
        ctx.bezierCurveTo(107, 50, 94, 66, 76, 72);
        ctx.closePath();
        ctx.fill();

        ctx.beginPath();
        ctx.moveTo(34, 83);
        ctx.lineTo(14, 95);
        ctx.lineTo(39, 92);
        ctx.closePath();
        ctx.fill();

        const texture = new THREE.CanvasTexture(canvas);
        texture.colorSpace = THREE.SRGBColorSpace;
        texture.needsUpdate = true;
        return texture;
      };

      const HEALING_PARTICLE_COUNT = 260;
      const HEALING_DOVE_COUNT = 18;
      const HEALING_DURATION = 9.5;
      const healingParticlePositions = new Float32Array(HEALING_PARTICLE_COUNT * 3);
      const healingParticleStarts = new Float32Array(HEALING_PARTICLE_COUNT * 3);
      const healingParticleVelocities = new Float32Array(HEALING_PARTICLE_COUNT * 3);
      const healingParticleDelays = new Float32Array(HEALING_PARTICLE_COUNT);
      const healingParticleSizes = new Float32Array(HEALING_PARTICLE_COUNT);
      healingParticleGeo = new THREE.BufferGeometry();
      healingParticleGeo.setAttribute("position", new THREE.BufferAttribute(healingParticlePositions, 3));
      healingParticleMat = new THREE.PointsMaterial({
        color: 0xffffff,
        size: 0.035,
        transparent: true,
        opacity: 0,
        depthTest: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        sizeAttenuation: true,
      });
      healingParticleMat.toneMapped = false;
      const healingParticles = new THREE.Points(healingParticleGeo, healingParticleMat);
      healingParticles.visible = false;
      healingParticles.frustumCulled = false;
      scene.add(healingParticles);

      doveTexture = createDoveTexture();
      const healingDoves: {
        sprite: THREE.Sprite;
        material: THREE.SpriteMaterial;
        start: THREE.Vector3;
        velocity: THREE.Vector3;
        delay: number;
        duration: number;
        phase: number;
        baseScale: number;
      }[] = [];

      for (let i = 0; i < HEALING_DOVE_COUNT; i++) {
        const material = new THREE.SpriteMaterial({
          map: doveTexture,
          color: 0xffffff,
          transparent: true,
          opacity: 0,
          depthTest: true,
          depthWrite: false,
        });
        material.toneMapped = false;
        doveMaterials.push(material);

        const sprite = new THREE.Sprite(material);
        sprite.visible = false;
        sprite.frustumCulled = false;
        scene.add(sprite);

        healingDoves.push({
          sprite,
          material,
          start: new THREE.Vector3(),
          velocity: new THREE.Vector3(),
          delay: 1.25 + i * 0.08,
          duration: 4.8,
          phase: Math.random() * Math.PI * 2,
          baseScale: 0.16 + Math.random() * 0.05,
        });
      }

      const healingCenter = new THREE.Vector3();
      const healingStart = new THREE.Vector3();
      const healingOutward = new THREE.Vector3();
      const healingSide = new THREE.Vector3();
      let healingStartTime = -1;
      let healingComplete = false;
      let finalRestoreStartTime = -1;

      const smoothstep = (edge0: number, edge1: number, value: number) => {
        const x = Math.max(0, Math.min(1, (value - edge0) / (edge1 - edge0)));
        return x * x * (3 - 2 * x);
      };

      const randomSurfaceWorldPoint = (location: ConflictLocation, radiusOffset = 0.055) => {
        const angle = Math.random() * Math.PI * 2;
        const distance = Math.sqrt(Math.random()) * 11.5;
        const lat = Math.max(-78, Math.min(78, location.lat + Math.sin(angle) * distance));
        const lngScale = Math.max(0.35, Math.cos((location.lat * Math.PI) / 180));
        const lng = location.lng + (Math.cos(angle) * distance) / lngScale;
        const local = latLngToVector3(lat, lng, earthRadius + radiusOffset);
        return globeGroup.localToWorld(local);
      };

      const seedHealingMotion = (location: ConflictLocation) => {
        globeGroup.updateWorldMatrix(true, true);
        globeGroup.getWorldPosition(healingCenter);

        for (let i = 0; i < HEALING_PARTICLE_COUNT; i++) {
          const posIdx = i * 3;
          healingStart.copy(randomSurfaceWorldPoint(location, 0.06));
          healingOutward.subVectors(healingStart, healingCenter).normalize();
          healingSide.set(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).cross(healingOutward);
          if (healingSide.lengthSq() < 0.0001) healingSide.set(0, 1, 0);
          healingSide.normalize();

          healingParticleStarts[posIdx] = healingStart.x;
          healingParticleStarts[posIdx + 1] = healingStart.y;
          healingParticleStarts[posIdx + 2] = healingStart.z;

          const speed = 0.18 + Math.random() * 0.28;
          const sideSpeed = (Math.random() - 0.5) * 0.16;
          healingParticleVelocities[posIdx] = healingOutward.x * speed + healingSide.x * sideSpeed;
          healingParticleVelocities[posIdx + 1] = healingOutward.y * speed + healingSide.y * sideSpeed + 0.025;
          healingParticleVelocities[posIdx + 2] = healingOutward.z * speed + healingSide.z * sideSpeed;
          healingParticleDelays[i] = Math.random() * 1.2;
          healingParticleSizes[i] = 0.5 + Math.random() * 1.2;

          healingParticlePositions[posIdx] = healingStart.x;
          healingParticlePositions[posIdx + 1] = healingStart.y;
          healingParticlePositions[posIdx + 2] = healingStart.z;
        }
        if (healingParticleGeo) healingParticleGeo.attributes.position.needsUpdate = true;

        healingDoves.forEach((dove, idx) => {
          dove.start.copy(randomSurfaceWorldPoint(location, 0.08));
          healingOutward.subVectors(dove.start, healingCenter).normalize();
          healingSide.set(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).cross(healingOutward);
          if (healingSide.lengthSq() < 0.0001) healingSide.set(1, 0, 0);
          healingSide.normalize();
          dove.velocity
            .copy(healingOutward)
            .multiplyScalar(0.36 + Math.random() * 0.18)
            .addScaledVector(healingSide, (Math.random() - 0.5) * 0.12)
            .add(new THREE.Vector3(0, 0.045 + Math.random() * 0.045, 0));
          dove.delay = 1.1 + idx * 0.1 + Math.random() * 0.9;
          dove.duration = 4.6 + Math.random() * 1.2;
          dove.phase = Math.random() * Math.PI * 2;
          dove.baseScale = 0.14 + Math.random() * 0.06;
          dove.sprite.position.copy(dove.start);
          dove.sprite.scale.setScalar(0.001);
          dove.sprite.visible = false;
          dove.material.opacity = 0;
        });
      };

      triggerHealingRef.current = (location: ConflictLocation) => {
        const now = clock.getElapsedTime();
        scarHealingZones.set(location.id, locationToScarZone(location, now, false));
        scarTextureDirty = true;
        healingStartTime = now;
        healingComplete = false;
        seedHealingMotion(location);
        healingParticles.visible = true;
      };

      syncHealingStateRef.current = (peacefulLocations: ConflictLocation[]) => {
        peacefulLocations.forEach(location => {
          if (!scarHealingZones.has(location.id)) {
            scarHealingZones.set(location.id, locationToScarZone(location, clock.getElapsedTime(), true));
            scarTextureDirty = true;
          }
        });
      };

      resetHealingRef.current = () => {
        healingStartTime = -1;
        healingComplete = false;
        finalRestoreStartTime = -1;
        scarHealingZones.clear();
        scarTextureDirty = true;
        cloudsMat!.opacity = 0.9;
        if (restoredEarthMat) restoredEarthMat.opacity = 0;
        healingParticles.visible = false;
        if (healingParticleMat) healingParticleMat.opacity = 0;
        healingDoves.forEach(dove => {
          dove.sprite.visible = false;
          dove.material.opacity = 0;
        });
      };

      syncHealingStateRef.current(stateRef.current.locations.filter(loc => loc.status === "peaceful"));
      if (stateRef.current.locations.length > 0 && stateRef.current.locations.every(loc => loc.status === "peaceful")) {
        finalRestoreStartTime = clock.getElapsedTime() - 4.8;
        cloudsMat.opacity = 0;
        if (restoredEarthMat) restoredEarthMat.opacity = 1;
      }

      const updateHealingSequence = (t: number) => {
        const allPeaceful =
          stateRef.current.locations.length > 0 &&
          stateRef.current.locations.every(loc => loc.status === "peaceful");

        if (allPeaceful) {
          if (finalRestoreStartTime < 0) finalRestoreStartTime = t;
          const finalProgress = smoothstep(0.3, 4.8, t - finalRestoreStartTime);
          cloudsMat!.opacity = 0.9 * (1 - finalProgress);
          if (restoredEarthMat) restoredEarthMat.opacity = finalProgress;
        } else {
          finalRestoreStartTime = -1;
          cloudsMat!.opacity = 0.9;
          if (restoredEarthMat) restoredEarthMat.opacity = 0;
        }

        let hasActiveScarZone = false;
        scarHealingZones.forEach(zone => {
          if (!zone.complete && t - zone.startTime >= zone.duration) {
            zone.complete = true;
            scarTextureDirty = true;
          } else if (!zone.complete) {
            hasActiveScarZone = true;
          }
        });

        if (scarTextureDirty || hasActiveScarZone || scarHealingZones.size > 0) {
          scarLattice.redraw(
            Array.from(scarHealingZones.values()),
            t,
            cloudsMesh.rotation.y / (Math.PI * 2)
          );
          scarTextureDirty = false;
        }

        if (healingStartTime < 0) return;

        const elapsed = t - healingStartTime;

        if (healingParticleMat) {
          const particleFadeIn = smoothstep(0.15, 1.2, elapsed);
          const particleFadeOut = 1 - smoothstep(4.2, 8.4, elapsed);
          healingParticleMat.opacity = Math.max(0, particleFadeIn * particleFadeOut * 0.9);
        }

        for (let i = 0; i < HEALING_PARTICLE_COUNT; i++) {
          const posIdx = i * 3;
          const localT = elapsed - healingParticleDelays[i];
          if (localT < 0 || localT > 7.4) {
            healingParticlePositions[posIdx] = 9999;
            healingParticlePositions[posIdx + 1] = 9999;
            healingParticlePositions[posIdx + 2] = 9999;
            continue;
          }

          const drift = Math.sin(localT * 1.2 + i) * 0.035 * healingParticleSizes[i];
          healingParticlePositions[posIdx] =
            healingParticleStarts[posIdx] + healingParticleVelocities[posIdx] * localT + drift;
          healingParticlePositions[posIdx + 1] =
            healingParticleStarts[posIdx + 1] + healingParticleVelocities[posIdx + 1] * localT + Math.sin(localT * 0.8 + i) * 0.018;
          healingParticlePositions[posIdx + 2] =
            healingParticleStarts[posIdx + 2] + healingParticleVelocities[posIdx + 2] * localT;
        }
        if (healingParticleGeo) healingParticleGeo.attributes.position.needsUpdate = true;

        healingDoves.forEach(dove => {
          const localT = elapsed - dove.delay;
          if (localT < 0 || localT > dove.duration) {
            dove.sprite.visible = false;
            dove.material.opacity = 0;
            return;
          }

          const flight = localT / dove.duration;
          const fadeIn = smoothstep(0, 0.18, flight);
          const fadeOut = 1 - smoothstep(0.68, 1, flight);
          const flutter = Math.sin(localT * 8 + dove.phase) * 0.035;
          dove.sprite.visible = true;
          dove.sprite.position.copy(dove.start)
            .addScaledVector(dove.velocity, localT)
            .add(new THREE.Vector3(Math.sin(localT * 1.7 + dove.phase) * 0.045, flutter, 0));
          const scale = dove.baseScale * (0.65 + flight * 1.45);
          dove.sprite.scale.set(scale, scale, 1);
          dove.material.opacity = fadeIn * fadeOut * 0.92;
          dove.material.rotation = Math.sin(localT * 5.2 + dove.phase) * 0.18;
        });

        if (elapsed > HEALING_DURATION && !healingComplete) {
          healingComplete = true;
          healingParticles.visible = false;
          healingDoves.forEach(dove => {
            dove.sprite.visible = false;
            dove.material.opacity = 0;
          });
        }
      };

      // Hotspot models
      const hotspotGroups: { [key: string]: THREE.Group } = {};
      const mushroomModels: { [key: string]: THREE.Group } = {};
      const flowerModels: {
        [key: string]: {
          sprite: THREE.Sprite;
          material: THREE.SpriteMaterial;
          targetWidth: number;
          targetHeight: number;
          growth: number;
          delay: number;
          baseX: number;
          baseY: number;
          baseZ: number;
          lift: number;
          sway: number;
          swayOffset: number;
          initialRotation: number;
        }[]
      } = {};
      const voiceBubbleModels: {
        [key: string]: {
          sprite: THREE.Sprite;
          material: THREE.SpriteMaterial;
          texture: THREE.CanvasTexture;
          targetWidth: number;
          targetHeight: number;
          baseX: number;
          baseY: number;
          baseZ: number;
          phase: number;
          startTime: number;
          delay: number;
        }[]
      } = {};
      const voiceBubbleSignatures: { [key: string]: string } = {};
      const sparkleFields: {
        [key: string]: {
          points: THREE.Points;
          positions: Float32Array;
          seeds: {
            angle: number;
            baseRadius: number;
            spread: number;
            height: number;
            delay: number;
            speed: number;
            swirl: number;
          }[];
          material: THREE.PointsMaterial;
        }
      } = {};
      const mushroomAshFields: {
        [key: string]: {
          points: THREE.Points;
          positions: Float32Array;
          seeds: {
            angle: number;
            radius: number;
            drift: number;
            delay: number;
            speed: number;
            swirl: number;
            wobble: number;
            zigzagAmp: number;
            zigzagPhase: number;
            ember: boolean;
          }[];
          material: THREE.PointsMaterial;
        }
      } = {};
      const mushroomHeatFields: {
        [key: string]: {
          group: THREE.Group;
          material: THREE.ShaderMaterial;
          phase: number;
        }
      } = {};

      const FLOWER_ASSETS = [
        { path: "/flower-assets/flower-01.png", aspect: 1.0, ground: false },
        { path: "/flower-assets/flower-02.png", aspect: 1.0, ground: false },
        { path: "/flower-assets/flower-03.png", aspect: 736 / 772, ground: false },
        { path: "/flower-assets/flower-04.png", aspect: 736 / 804, ground: false },
        { path: "/flower-assets/flower-05.png", aspect: 1.0, ground: false },
        { path: "/flower-assets/flower-06.png", aspect: 527 / 360, ground: true },
        { path: "/flower-assets/flower-07.png", aspect: 1000 / 1500, ground: true },
        { path: "/flower-assets/flower-08.png", aspect: 736 / 613, ground: false },
        { path: "/flower-assets/flower-09.png", aspect: 1.0, ground: false },
        { path: "/flower-assets/flower-10.png", aspect: 478 / 541, ground: true },
        { path: "/flower-assets/flower-11.png", aspect: 640 / 532, ground: true },
      ];

      const textureLoader = new THREE.TextureLoader();
      const maxTextureAnisotropy = renderer!.capabilities.getMaxAnisotropy();

      const flowerTextureAssets = FLOWER_ASSETS.map(asset => {
        const texture = textureLoader.load(asset.path);
        texture.colorSpace = THREE.SRGBColorSpace;
        texture.anisotropy = Math.min(maxTextureAnisotropy, 8);
        flowerTextures.push(texture);
        return { ...asset, texture };
      });

      const createFlowerSprite = (assetIndex: number): { sprite: THREE.Sprite; material: THREE.SpriteMaterial } => {
        const asset = flowerTextureAssets[assetIndex % flowerTextureAssets.length];
        const material = new THREE.SpriteMaterial({
          map: asset.texture,
          transparent: true,
          opacity: 0,
          alphaTest: 0.03,
          depthTest: true,
          depthWrite: false,
        });
        material.toneMapped = false;
        flowerSpriteMaterials.push(material);

        const sprite = new THREE.Sprite(material);
        sprite.center.set(0.5, 0.0);
        sprite.frustumCulled = false;
        sprite.visible = false;
        sprite.renderOrder = 6;
        return { sprite, material };
      };

      const BUBBLE_FALLBACK_TEXTS = [
        "愿远方的人们平安归来。",
        "May peace reach this land.",
        "あなたの明日が静かでありますように。",
        "평화가 당신에게 닿기를.",
        "Que la paix revienne ici.",
        "May every home hear quiet again.",
        "愿孩子们在没有警报的清晨醒来。",
        "Let flowers grow where fear once lived.",
      ];

      const BUBBLE_MIXED_TEXTS = [
        "\u613f\u5e73\u5b89\u62b5\u8fbe\u8fd9\u7247\u571f\u5730\u3002",
        "May peace reach this land.",
        "\u613f\u6bcf\u4e2a\u5bb6\u90fd\u91cd\u65b0\u542c\u89c1\u5b89\u9759\u3002",
        "Let every child wake to quiet mornings.",
        "\u6211\u4eec\u628a\u58f0\u97f3\u732e\u7ed9\u548c\u5e73\u3002",
        "Our voices are calling for peace.",
        "\u613f\u8fdc\u65b9\u7684\u4eba\u4eec\u5e73\u5b89\u5f52\u6765\u3002",
        "No more fear, only tomorrow.",
      ];

      const hashText = (value: string) => {
        let hash = 0;
        for (let i = 0; i < value.length; i++) {
          hash = (hash * 31 + value.charCodeAt(i)) | 0;
        }
        return Math.abs(hash);
      };

      const normalizeBubbleText = (value: string | undefined, locationId: string, index: number) => {
        const trimmed = (value || "").trim();
        if (trimmed && trimmed !== "一段面向远方同胞的真实声波呼唤。") {
          return trimmed.length > 54 ? `${trimmed.slice(0, 52)}...` : trimmed;
        }
        return BUBBLE_FALLBACK_TEXTS[(hashText(locationId) + index) % BUBBLE_FALLBACK_TEXTS.length];
      };

      const wrapBubbleText = (ctx: CanvasRenderingContext2D, text: string, maxWidth: number) => {
        const hasSpaces = /\s/.test(text);
        const units = hasSpaces ? text.split(/(\s+)/).filter(Boolean) : Array.from(text);
        const lines: string[] = [];
        let line = "";

        units.forEach(unit => {
          const testLine = hasSpaces ? `${line}${unit}` : `${line}${unit}`;
          if (ctx.measureText(testLine).width > maxWidth && line) {
            lines.push(line.trim());
            line = unit.trimStart();
          } else {
            line = testLine;
          }
        });

        if (line.trim()) lines.push(line.trim());
        return lines.slice(0, 3);
      };

      const drawRoundRectPath = (
        ctx: CanvasRenderingContext2D,
        x: number,
        y: number,
        width: number,
        height: number,
        radius: number
      ) => {
        ctx.beginPath();
        ctx.moveTo(x + radius, y);
        ctx.lineTo(x + width - radius, y);
        ctx.quadraticCurveTo(x + width, y, x + width, y + radius);
        ctx.lineTo(x + width, y + height - radius);
        ctx.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
        ctx.lineTo(x + radius, y + height);
        ctx.quadraticCurveTo(x, y + height, x, y + height - radius);
        ctx.lineTo(x, y + radius);
        ctx.quadraticCurveTo(x, y, x + radius, y);
      };

      const drawBubblePath = (
        ctx: CanvasRenderingContext2D,
        variant: number,
        x: number,
        y: number,
        width: number,
        height: number
      ) => {
        const tail = Math.min(28, height * 0.28);

        if (variant === 0) {
          ctx.beginPath();
          ctx.ellipse(x + width * 0.48, y + height * 0.45, width * 0.48, height * 0.42, -0.04, 0, Math.PI * 2);
          ctx.moveTo(x + width * 0.72, y + height * 0.78);
          ctx.lineTo(x + width * 0.88, y + height + tail * 0.12);
          ctx.lineTo(x + width * 0.62, y + height * 0.82);
        } else if (variant === 1) {
          drawRoundRectPath(ctx, x, y, width, height * 0.84, 22);
          ctx.moveTo(x + width * 0.26, y + height * 0.82);
          ctx.lineTo(x + width * 0.12, y + height + tail * 0.12);
          ctx.lineTo(x + width * 0.38, y + height * 0.82);
        } else if (variant === 2) {
          ctx.beginPath();
          const cx = x + width / 2;
          const cy = y + height * 0.44;
          const rx = width * 0.48;
          const ry = height * 0.39;
          for (let i = 0; i <= 18; i++) {
            const a = (i / 18) * Math.PI * 2;
            const wobble = 1 + Math.sin(i * 1.7) * 0.09;
            const px = cx + Math.cos(a) * rx * wobble;
            const py = cy + Math.sin(a) * ry * wobble;
            if (i === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.lineTo(x + width * 0.76, y + height + tail * 0.04);
          ctx.lineTo(x + width * 0.64, y + height * 0.78);
        } else {
          drawRoundRectPath(ctx, x, y + height * 0.08, width, height * 0.72, height * 0.36);
          ctx.moveTo(x + width * 0.68, y + height * 0.76);
          ctx.lineTo(x + width * 0.82, y + height + tail * 0.08);
          ctx.lineTo(x + width * 0.55, y + height * 0.76);
        }
        ctx.closePath();
      };

      const createVoiceBubbleSprite = (text: string, seed: number) => {
        const canvas = document.createElement("canvas");
        const ctx = canvas.getContext("2d")!;
        ctx.font = "700 16px Arial, 'Microsoft YaHei', sans-serif";

        const maxTextWidth = 178;
        const lines = wrapBubbleText(ctx, text, maxTextWidth);
        const measured = Math.max(...lines.map(line => ctx.measureText(line).width), 86);
        const textWidth = Math.min(maxTextWidth, measured);
        const width = Math.ceil(textWidth + 44);
        const height = Math.ceil(42 + lines.length * 19);

        canvas.width = width + 34;
        canvas.height = height + 38;
        ctx.font = "700 16px Arial, 'Microsoft YaHei', sans-serif";
        ctx.textBaseline = "middle";
        ctx.lineJoin = "round";
        ctx.lineCap = "round";

        const variant = seed % 4;
        const x = 15;
        const y = 12;
        const bubbleWidth = width;
        const bubbleHeight = height;

        ctx.save();
        ctx.translate(5, 5);
        drawBubblePath(ctx, variant, x, y, bubbleWidth, bubbleHeight);
        ctx.fillStyle = "rgba(0, 0, 0, 0.92)";
        ctx.fill();
        ctx.restore();

        drawBubblePath(ctx, variant, x, y, bubbleWidth, bubbleHeight);
        ctx.fillStyle = "rgba(255, 255, 255, 0.96)";
        ctx.fill();
        ctx.lineWidth = 5;
        ctx.strokeStyle = "rgba(18, 18, 18, 0.98)";
        ctx.stroke();

        if (variant === 0 || variant === 1) {
          ctx.beginPath();
          ctx.strokeStyle = "rgba(18, 18, 18, 0.82)";
          ctx.lineWidth = 3;
          ctx.arc(x + 34, y + 28, 20, Math.PI * 1.05, Math.PI * 1.72);
          ctx.stroke();
        }

        ctx.fillStyle = "#111111";
        const startY = y + bubbleHeight * 0.42 - ((lines.length - 1) * 9.5);
        lines.forEach((line, idx) => {
          ctx.fillText(line, x + 24, startY + idx * 19);
        });

        const texture = new THREE.CanvasTexture(canvas);
        texture.colorSpace = THREE.SRGBColorSpace;
        texture.anisotropy = Math.min(maxTextureAnisotropy, 8);
        texture.needsUpdate = true;
        voiceBubbleTextures.push(texture);

        const material = new THREE.SpriteMaterial({
          map: texture,
          transparent: true,
          opacity: 0,
          alphaTest: 0.02,
          depthTest: true,
          depthWrite: false,
        });
        material.toneMapped = false;
        voiceBubbleMaterials.push(material);

        const sprite = new THREE.Sprite(material);
        sprite.center.set(0.5, 0.08);
        sprite.visible = false;
        sprite.renderOrder = 12;

        let targetHeight = Math.min(0.16, Math.max(0.09, canvas.height / 900));
        let targetWidth = targetHeight * (canvas.width / canvas.height);
        if (targetWidth > 0.4) {
          const scale = 0.4 / targetWidth;
          targetWidth *= scale;
          targetHeight *= scale;
        }
        return { sprite, material, texture, targetWidth, targetHeight };
      };

      const createSparkleField = (particleCount = 96) => {
        const positions = new Float32Array(particleCount * 3);
        const seeds = Array.from({ length: particleCount }, () => ({
          angle: Math.random() * Math.PI * 2,
          baseRadius: 0.02 + Math.random() * 0.12,
          spread: 0.35 + Math.random() * 0.55,
          height: 0.08 + Math.random() * 0.24,
          delay: Math.random(),
          speed: 0.22 + Math.random() * 0.32,
          swirl: (Math.random() - 0.5) * 1.6,
        }));

        const geometry = new THREE.BufferGeometry();
        geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
        const material = new THREE.PointsMaterial({
          color: 0xfff3b0,
          size: 0.026,
          transparent: true,
          opacity: 0,
          blending: THREE.AdditiveBlending,
          depthTest: true,
          depthWrite: false,
          sizeAttenuation: true,
        });
        material.toneMapped = false;

        const points = new THREE.Points(geometry, material);
        points.frustumCulled = false;
        points.visible = false;

        sparkleGeometries.push(geometry);
        sparkleMaterials.push(material);

        return { points, positions, seeds, material };
      };

      const createMushroomAshField = (particleCount = 34) => {
        const positions = new Float32Array(particleCount * 3);
        const colors = new Float32Array(particleCount * 3);
        const seeds = Array.from({ length: particleCount }, (_, idx) => {
          const ember = Math.random() < 0.24;
          const color = ember
            ? new THREE.Color(Math.random() > 0.45 ? 0xff8a1d : 0xffd37a)
            : new THREE.Color(
              Math.random() > 0.55
                ? 0xd7d5cd
                : Math.random() > 0.5
                  ? 0x9b968a
                  : 0x5d554b
            );
          colors[idx * 3] = color.r;
          colors[idx * 3 + 1] = color.g;
          colors[idx * 3 + 2] = color.b;

          return {
            angle: Math.random() * Math.PI * 2,
            radius: 0.05 + Math.random() * 0.19,
            drift: 0.015 + Math.random() * 0.045,
            delay: Math.random(),
            speed: ember ? 0.055 + Math.random() * 0.035 : 0.038 + Math.random() * 0.035,
            swirl: (Math.random() - 0.5) * 0.42,
            wobble: 0.45 + Math.random() * 0.85,
            zigzagAmp: 0.055 + Math.random() * 0.085,
            zigzagPhase: Math.random() * Math.PI * 2,
            ember,
          };
        });

        const geometry = new THREE.BufferGeometry();
        geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
        geometry.setAttribute("color", new THREE.BufferAttribute(colors, 3));

        const material = new THREE.PointsMaterial({
          vertexColors: true,
          size: 0.024,
          transparent: true,
          opacity: 0.82,
          depthTest: true,
          depthWrite: false,
          sizeAttenuation: true,
          blending: THREE.NormalBlending,
        });
        material.toneMapped = false;

        const points = new THREE.Points(geometry, material);
        points.frustumCulled = false;
        points.visible = false;
        points.renderOrder = 9;

        mushroomAshGeometries.push(geometry);
        mushroomAshMaterials.push(material);
        return { points, positions, seeds, material };
      };

      const createMushroomHeatField = () => {
        const group = new THREE.Group();
        group.visible = false;

        const geometry = new THREE.PlaneGeometry(0.5, 0.78, 8, 28);
        mushroomHeatGeometries.push(geometry);

        const material = new THREE.ShaderMaterial({
          uniforms: {
            uTime: { value: 0 },
            uOpacity: { value: 0.0 },
            uAmp: { value: 1.0 },
          },
          vertexShader: `
            uniform float uTime;
            uniform float uAmp;
            varying vec2 vUv;
            varying float vWave;

            void main() {
              vUv = uv;
              vec3 p = position;
              float vertical = uv.y;
              float side = uv.x - 0.5;
              float waveA = sin(vertical * 19.0 + uTime * 1.15 + side * 5.0);
              float waveB = sin(vertical * 34.0 - uTime * 0.92 + side * 8.0);
              float bodyFade = smoothstep(0.06, 0.22, vertical) * (1.0 - smoothstep(0.66, 1.0, vertical));
              p.x += (waveA * 0.008 + waveB * 0.004) * bodyFade * uAmp;
              p.y += sin(vertical * 15.0 + uTime * 0.72 + side * 3.5) * 0.003 * bodyFade * uAmp;
              vWave = waveA * 0.5 + 0.5;
              gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
            }
          `,
          fragmentShader: `
            uniform float uTime;
            uniform float uOpacity;
            varying vec2 vUv;
            varying float vWave;

            void main() {
              float sideFade = smoothstep(0.0, 0.22, vUv.x) * (1.0 - smoothstep(0.78, 1.0, vUv.x));
              float heightFade = smoothstep(0.02, 0.18, vUv.y) * (1.0 - smoothstep(0.62, 1.0, vUv.y));
              float bands = 0.5 + 0.5 * sin(vUv.y * 42.0 + vUv.x * 8.0 + uTime * 1.6);
              float centerDist = abs(vUv.x - 0.5);
              float plumeWidth = mix(0.16, 0.44, smoothstep(0.34, 0.76, vUv.y));
              float plumeMask = 1.0 - smoothstep(plumeWidth, plumeWidth + 0.08, centerDist);
              float alpha = sideFade * heightFade * plumeMask * (0.008 + bands * 0.018 + vWave * 0.008) * uOpacity;
              vec3 warmAir = mix(vec3(1.0, 0.58, 0.22), vec3(0.78, 0.92, 1.0), vUv.y);
              gl_FragColor = vec4(warmAir, alpha);
            }
          `,
          transparent: true,
          depthTest: true,
          depthWrite: false,
          side: THREE.DoubleSide,
          blending: THREE.AdditiveBlending,
        });
        material.toneMapped = false;
        mushroomHeatMaterials.push(material);

        const rotations = [0, (Math.PI * 2) / 3, (Math.PI * 4) / 3];
        rotations.forEach((rotation, idx) => {
          const plane = new THREE.Mesh(geometry, material);
          plane.rotation.x = Math.PI / 2;
          plane.rotation.z = rotation;
          plane.position.z = 0.38 + (idx % 2) * 0.018;
          plane.scale.setScalar(0.92 + idx * 0.035);
          plane.renderOrder = 7;
          plane.frustumCulled = false;
          group.add(plane);
        });

        return {
          group,
          material,
          phase: Math.random() * Math.PI * 2,
        };
      };

      const mushroomHotMat = new THREE.MeshStandardMaterial({
        color: 0xfff0b8,
        emissive: 0xffb340,
        emissiveIntensity: 1.8,
        roughness: 0.52,
        metalness: 0,
        flatShading: true,
      });
      const mushroomAmberMat = new THREE.MeshStandardMaterial({
        color: 0xffb347,
        emissive: 0xb94708,
        emissiveIntensity: 0.72,
        roughness: 0.68,
        metalness: 0,
        flatShading: true,
      });
      const mushroomOrangeMat = new THREE.MeshStandardMaterial({
        color: 0xc75b16,
        emissive: 0x5c1804,
        emissiveIntensity: 0.38,
        roughness: 0.8,
        metalness: 0,
        flatShading: true,
      });
      const mushroomBurntMat = new THREE.MeshStandardMaterial({
        color: 0x6b2b13,
        emissive: 0x2e0b03,
        emissiveIntensity: 0.22,
        roughness: 0.9,
        metalness: 0,
        flatShading: true,
      });
      const mushroomDarkMat = new THREE.MeshStandardMaterial({
        color: 0x24160f,
        emissive: 0x120503,
        emissiveIntensity: 0.18,
        roughness: 0.96,
        metalness: 0,
        flatShading: true,
      });
      const mushroomDustMat = new THREE.MeshStandardMaterial({
        color: 0x8a5a2f,
        emissive: 0x3a1604,
        emissiveIntensity: 0.18,
        roughness: 0.93,
        metalness: 0,
        flatShading: true,
      });
      const mushroomGlowMat = new THREE.MeshBasicMaterial({
        color: 0xfff2aa,
        transparent: true,
        opacity: 0.76,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const mushroomDeepGlowMat = new THREE.MeshBasicMaterial({
        color: 0xff6b11,
        transparent: true,
        opacity: 0.58,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      mushroomCloudMaterials.push(
        mushroomHotMat,
        mushroomAmberMat,
        mushroomOrangeMat,
        mushroomBurntMat,
        mushroomDarkMat,
        mushroomDustMat,
        mushroomGlowMat,
        mushroomDeepGlowMat
      );

      const createMushroomCloudModel = (): THREE.Group => {
        const group = new THREE.Group();

        const addPuff = (
          x: number,
          y: number,
          z: number,
          sx: number,
          sy: number,
          sz: number,
          material: THREE.Material,
          rot = 0
        ) => {
          const geo = new THREE.DodecahedronGeometry(1, 0);
          mushroomCloudGeometries.push(geo);
          const mesh = new THREE.Mesh(geo, material);
          mesh.position.set(x, y, z);
          mesh.scale.set(sx, sy, sz);
          mesh.rotation.set(0.2 + rot * 0.11, 0.35 - rot * 0.07, rot);
          mesh.frustumCulled = false;
          group.add(mesh);
          return mesh;
        };

        const addColumn = (
          radiusTop: number,
          radiusBottom: number,
          height: number,
          z: number,
          material: THREE.Material,
          x = 0,
          y = 0,
          rot = 0
        ) => {
          const geo = new THREE.CylinderGeometry(radiusTop, radiusBottom, height, 6, 1, false);
          mushroomCloudGeometries.push(geo);
          const mesh = new THREE.Mesh(geo, material);
          mesh.position.set(x, y, z);
          mesh.rotation.set(Math.PI / 2, 0, rot);
          mesh.frustumCulled = false;
          group.add(mesh);
          return mesh;
        };

        // Low-poly mushroom cloud, built in local XY ground plane and local Z height.
        addColumn(0.082, 0.046, 0.36, 0.19, mushroomDarkMat, 0.0, 0.0, 0.1);
        addColumn(0.054, 0.036, 0.35, 0.225, mushroomHotMat, 0.008, -0.004, -0.16);
        addColumn(0.064, 0.09, 0.2, 0.08, mushroomBurntMat, -0.012, 0.008, 0.32);
        addColumn(0.13, 0.07, 0.18, 0.39, mushroomAmberMat, 0.0, 0.0, -0.2);

        addPuff(0, 0, 0.52, 0.19, 0.15, 0.09, mushroomAmberMat, 0.15);
        addPuff(-0.16, 0.02, 0.49, 0.14, 0.1, 0.07, mushroomBurntMat, 0.9);
        addPuff(0.16, -0.015, 0.5, 0.145, 0.105, 0.072, mushroomDarkMat, -0.65);
        addPuff(-0.075, 0.13, 0.53, 0.13, 0.1, 0.065, mushroomOrangeMat, 1.8);
        addPuff(0.08, -0.13, 0.525, 0.135, 0.095, 0.065, mushroomBurntMat, -1.55);
        addPuff(0.0, 0.0, 0.44, 0.145, 0.105, 0.052, mushroomHotMat, 0.45);

        addPuff(-0.1, -0.05, 0.33, 0.075, 0.055, 0.07, mushroomBurntMat, 0.4);
        addPuff(0.1, 0.055, 0.34, 0.07, 0.055, 0.068, mushroomOrangeMat, -0.2);
        addPuff(-0.08, 0.075, 0.2, 0.06, 0.045, 0.07, mushroomAmberMat, 1.2);
        addPuff(0.075, -0.07, 0.18, 0.058, 0.045, 0.065, mushroomDarkMat, -1.0);

        addPuff(0, 0, 0.045, 0.16, 0.13, 0.035, mushroomDarkMat, 0.2);
        addPuff(-0.16, 0.02, 0.035, 0.09, 0.065, 0.03, mushroomDustMat, 1.1);
        addPuff(0.15, -0.03, 0.038, 0.085, 0.07, 0.032, mushroomDustMat, -0.75);
        addPuff(0.02, 0.14, 0.032, 0.08, 0.062, 0.028, mushroomAmberMat, 2.2);
        addPuff(-0.02, -0.14, 0.03, 0.078, 0.06, 0.028, mushroomBurntMat, -2.0);

        addPuff(0.0, 0.0, 0.26, 0.047, 0.04, 0.12, mushroomDeepGlowMat, 0.0);
        addPuff(0.0, 0.0, 0.49, 0.085, 0.06, 0.03, mushroomGlowMat, 0.5);
        addPuff(-0.055, 0.055, 0.505, 0.055, 0.04, 0.026, mushroomGlowMat, 1.4);
        addPuff(0.06, -0.05, 0.485, 0.05, 0.038, 0.026, mushroomDeepGlowMat, -1.1);

        const crownLight = new THREE.PointLight(0xffa33a, 1.05, 0.44);
        crownLight.position.set(0.0, -0.025, 0.48);
        group.add(crownLight);

        const stemLight = new THREE.PointLight(0xffcf6a, 0.72, 0.32);
        stemLight.position.set(0.012, -0.004, 0.24);
        group.add(stemLight);

        group.position.set(0, 0, 0);
        group.scale.setScalar(MUSHROOM_CLOUD_MODEL_SCALE);
        return group;
      };

      const createRoundGardenTree = (): THREE.Group => {
        const group = new THREE.Group();

        const trunkMat = new THREE.MeshStandardMaterial({
          color: 0x78350f,
          roughness: 0.9,
          flatShading: true,
        });

        const trunkGeo = new THREE.CylinderGeometry(0.005, 0.01, 0.06, 5);
        const trunk = new THREE.Mesh(trunkGeo, trunkMat);
        trunk.position.y = 0.03;
        group.add(trunk);

        const leavesMat = new THREE.MeshStandardMaterial({
          color: 0x15803d,
          roughness: 0.85,
          flatShading: true,
        });

        const foliageGeo = new THREE.DodecahedronGeometry(0.024, 0);
        const foliage = new THREE.Mesh(foliageGeo, leavesMat);
        foliage.position.y = 0.055;
        group.add(foliage);

        const subFoliage = foliage.clone();
        subFoliage.scale.multiplyScalar(0.75);
        subFoliage.position.set(0.012, 0.048, 0.008);
        group.add(subFoliage);

        return group;
      };

      const createPineTree = (): THREE.Group => {
        const group = new THREE.Group();

        const trunkMat = new THREE.MeshStandardMaterial({
          color: 0x6b21a8,
          roughness: 0.95,
          flatShading: true,
        });

        const trunkGeo = new THREE.CylinderGeometry(0.004, 0.008, 0.05, 5);
        const trunk = new THREE.Mesh(trunkGeo, trunkMat);
        trunk.position.y = 0.025;
        group.add(trunk);

        const leavesMat = new THREE.MeshStandardMaterial({
          color: 0x0f766e,
          roughness: 0.8,
          flatShading: true,
        });

        for (let i = 0; i < 3; i++) {
          const coneGeo = new THREE.ConeGeometry(0.022 - i * 0.005, 0.025, 5);
          const cone = new THREE.Mesh(coneGeo, leavesMat);
          cone.position.y = 0.035 + i * 0.015;
          group.add(cone);
        }

        return group;
      };

      const create3DFlower = (petalCount = 5, color = 0xec4899): THREE.Group => {
        const group = new THREE.Group();

        // 1. Natural Stem (slightly curved/angled for realism)
        const stemGroup = new THREE.Group();
        const stemMat = new THREE.MeshStandardMaterial({
          color: 0x2e7d32, // Organic green
          roughness: 0.85,
          metalness: 0.1,
          flatShading: false,
        });

        // Create stem with a slight organic bend (stacked segments)
        const stemHeight = 0.045;
        const stemSegments = 3;
        const segHeight = stemHeight / stemSegments;
        let currentY = 0;

        for (let s = 0; s < stemSegments; s++) {
          const stemGeo = new THREE.CylinderGeometry(0.002, 0.0022, segHeight, 6);
          const segment = new THREE.Mesh(stemGeo, stemMat);
          segment.position.y = segHeight / 2;
          
          const node = new THREE.Group();
          node.position.y = currentY;
          // Apply a very slight random curvature to look wild and organic
          node.rotation.z = (Math.random() - 0.5) * 0.15;
          node.rotation.x = (Math.random() - 0.5) * 0.15;
          node.add(segment);
          
          stemGroup.add(node);
          currentY += segHeight;
        }
        group.add(stemGroup);

        // 2. Add realistic Leaves growing off the stem
        const leafMat = new THREE.MeshStandardMaterial({
          color: 0x15803d, // Darker plant leaf green
          roughness: 0.8,
          metalness: 0.05,
          side: THREE.DoubleSide,
          flatShading: false,
          emissive: 0x052e16,
          emissiveIntensity: 0.2,
        });

        // Left leaf
        const leafGeoLeft = new THREE.SphereGeometry(0.008, 8, 8);
        leafGeoLeft.scale(2.2, 0.6, 0.1); // Flatten and elongate to make leaf shape
        const leafLeft = new THREE.Mesh(leafGeoLeft, leafMat);
        leafLeft.position.set(-0.006, 0.016, 0);
        leafLeft.rotation.z = Math.PI / 4;
        leafLeft.rotation.y = -Math.PI / 6;
        group.add(leafLeft);

        // Right leaf
        const leafGeoRight = new THREE.SphereGeometry(0.007, 8, 8);
        leafGeoRight.scale(2.0, 0.6, 0.1);
        const leafRight = new THREE.Mesh(leafGeoRight, leafMat);
        leafRight.position.set(0.005, 0.024, 0);
        leafRight.rotation.z = -Math.PI / 3.5;
        leafRight.rotation.y = Math.PI / 5;
        group.add(leafRight);

        // Flower Blossom head (at top of stem)
        const flowerHead = new THREE.Group();
        flowerHead.position.y = stemHeight;
        group.add(flowerHead);

        // Common petal material setup with elegant translucency / subtle glow
        const petalMat = new THREE.MeshStandardMaterial({
          color: color,
          roughness: 0.35,
          metalness: 0.05,
          side: THREE.DoubleSide, // Ensure petals are visible from both back and front!
          flatShading: false,
          emissive: color,
          emissiveIntensity: 0.18, // Subtle inner glow for lifelike luminescence
        });

        // Determine flower variety archetype
        // petalCount can act as the flowerType identifier (1: Daisy, 2: Rose, 3: Lily)
        // If higher/default, we fall back to a beautifully detailed daisy of 'petalCount' petals.
        const flowerType = petalCount <= 3 ? petalCount : 1;
        const actualPetalCount = petalCount > 3 ? petalCount : (flowerType === 1 ? 14 : (flowerType === 2 ? 15 : 6));

        if (flowerType === 1) {
          // --- TYPE 1: DELICATE COSMOS DAISY ---
          // Slender, flat-spread radiating petals with full center details
          const angleStep = (Math.PI * 2) / actualPetalCount;
          for (let i = 0; i < actualPetalCount; i++) {
            const angle = i * angleStep;
            
            // Build tapered, thin petal using flat-scaled sphere
            const petalGeo = new THREE.SphereGeometry(0.004, 8, 8);
            petalGeo.scale(2.8, 0.5, 0.12); // Long, narrow, and thin
            const petal = new THREE.Mesh(petalGeo, petalMat);

            // Pivot point geometry grouping to scale/tilt cleanly from base
            const petalPivot = new THREE.Group();
            petalPivot.rotation.y = angle;
            // Slight upward cup tilt
            petalPivot.rotation.x = 0.18 + Math.random() * 0.05; 
            
            petal.position.set(0, 0, 0.012); // Offset outward along local forward vector
            petalPivot.add(petal);
            flowerHead.add(petalPivot);
          }

          // Intricate central seed disk / stamens
          const diskMat = new THREE.MeshStandardMaterial({
            color: 0xf59e0b, // Yellow-gold center
            roughness: 0.5,
            flatShading: false,
            emissive: 0xd97706,
            emissiveIntensity: 0.15,
          });
          const diskGeo = new THREE.CylinderGeometry(0.007, 0.005, 0.002, 10);
          const disk = new THREE.Mesh(diskGeo, diskMat);
          disk.rotation.x = Math.PI / 2;
          flowerHead.add(disk);

          // Add a neat ring of tiny stamens around central disk for expert precision
          const stamenMat = new THREE.MeshStandardMaterial({ color: 0xfef08a, roughness: 0.6 });
          const pollenMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.2 });
          
          for (let s = 0; s < 10; s++) {
            const stAngle = (s * Math.PI * 2) / 10;
            const r = 0.0045;
            const stGroup = new THREE.Group();
            stGroup.position.set(Math.sin(stAngle) * r, 0.001, Math.cos(stAngle) * r);
            
            const filamentGeo = new THREE.CylinderGeometry(0.0003, 0.0003, 0.004, 4);
            const filament = new THREE.Mesh(filamentGeo, stamenMat);
            filament.position.y = 0.002;
            filament.rotation.x = (Math.random() - 0.5) * 0.3; // Random wild tilt
            filament.rotation.z = (Math.random() - 0.5) * 0.3;
            stGroup.add(filament);
            
            const pollenGeo = new THREE.SphereGeometry(0.0009, 4, 4);
            const pollen = new THREE.Mesh(pollenGeo, pollenMat);
            pollen.position.set(0, 0.004, 0);
            stGroup.add(pollen);

            flowerHead.add(stGroup);
          }

        } else if (flowerType === 2) {
          // --- TYPE 2: MULTI-LAYERED PEONY / ROSE ---
          // Dense concentric layering of overlapping cupped petals
          const layerConfigs = [
            { count: 6, scale: new THREE.Vector3(2.5, 2.5, 0.2), tilt: 0.7, offset: 0.009 }, // Outer layer
            { count: 5, scale: new THREE.Vector3(2.2, 2.2, 0.18), tilt: 0.4, offset: 0.006 }, // Middle layer
            { count: 4, scale: new THREE.Vector3(1.8, 1.8, 0.15), tilt: 0.15, offset: 0.003 }  // Inner tight bud
          ];

          layerConfigs.forEach((layer, depth) => {
            const angleStep = (Math.PI * 2) / layer.count;
            // Introduce a rotation offset between layers so they interlace organically
            const layerOffsetAngle = depth * (Math.PI / layer.count); 

            for (let i = 0; i < layer.count; i++) {
              const angle = i * angleStep + layerOffsetAngle;
              
              const petalGeo = new THREE.SphereGeometry(0.005, 8, 8);
              // Scale to make wide, rounded cupped petals
              petalGeo.scale(layer.scale.x, layer.scale.y, layer.scale.z);
              const petal = new THREE.Mesh(petalGeo, petalMat);

              const petalPivot = new THREE.Group();
              petalPivot.rotation.y = angle;
              petalPivot.rotation.x = layer.tilt; // Cupped upward tilt

              petal.position.set(0, 0, layer.offset);
              petalPivot.add(petal);

              // Subtly raise the inner layers vertically to build depth
              petalPivot.position.y = depth * 0.002; 
              flowerHead.add(petalPivot);
            }
          });

          // Small rosebud heart center
          const budsMat = new THREE.MeshStandardMaterial({
            color: color,
            roughness: 0.3,
            flatShading: false,
          });
          const centerBudGeo = new THREE.SphereGeometry(0.004, 6, 6);
          const centerBud = new THREE.Mesh(centerBudGeo, budsMat);
          centerBud.position.y = 0.004;
          flowerHead.add(centerBud);

        } else {
          // --- TYPE 3: GRACEFUL STARGAZER LILY ---
          // 6 elegantly curled reflexed petals with dramatic central pistils
          const angleStep = (Math.PI * 2) / 6;
          for (let i = 0; i < 6; i++) {
            const angle = i * angleStep;
            
            const petalGeo = new THREE.SphereGeometry(0.004, 8, 8);
            petalGeo.scale(1.8, 3.2, 0.15); // Long tapered shape
            const petal = new THREE.Mesh(petalGeo, petalMat);

            const petalPivot = new THREE.Group();
            petalPivot.rotation.y = angle;
            // Curled back, beautiful elegant angle
            petalPivot.rotation.x = 0.95; 
            
            petal.position.set(0, 0, 0.014);
            petalPivot.add(petal);
            flowerHead.add(petalPivot);
          }

          // Long, dramatic Tiger Lily pistil (central) and stamens radiating outward
          const lilyStamenMat = new THREE.MeshStandardMaterial({
            color: 0xdcfce7, // Soft pale mint green stem
            roughness: 0.7,
            flatShading: false,
          });
          const lilyAntherMat = new THREE.MeshStandardMaterial({
            color: 0x9a3412, // Deep orange / rust red anther pollen heads
            roughness: 0.3,
            emissive: 0x7c2d12,
            emissiveIntensity: 0.1,
          });

          // 1. Curving Central Pistil
          const pistilGroup = new THREE.Group();
          const pistilGeo = new THREE.CylinderGeometry(0.0006, 0.0006, 0.015, 4);
          const pistil = new THREE.Mesh(pistilGeo, lilyStamenMat);
          pistil.position.y = 0.007;
          pistil.rotation.x = 0.2; // Curve outwards slightly
          pistilGroup.add(pistil);

          const stigmaGeo = new THREE.SphereGeometry(0.0015, 6, 6);
          // Split stigma shape
          stigmaGeo.scale(1.5, 1.0, 1.5);
          const stigma = new THREE.Mesh(stigmaGeo, new THREE.MeshStandardMaterial({ color: 0x166534, roughness: 0.4 }));
          stigma.position.set(0, 0.015, 0.003);
          pistilGroup.add(stigma);
          flowerHead.add(pistilGroup);

          // 2. 5 Radiating Delicate Stamens
          for (let s = 0; s < 5; s++) {
            const stAngle = (s * Math.PI * 2) / 5;
            const stGroup = new THREE.Group();
            stGroup.rotation.y = stAngle;

            // Curved delicate filament
            const filamentGeo = new THREE.CylinderGeometry(0.0003, 0.0003, 0.014, 4);
            const filament = new THREE.Mesh(filamentGeo, lilyStamenMat);
            filament.position.y = 0.006;
            filament.position.z = 0.003;
            filament.rotation.x = 0.45; // Lean outwards matching petals
            stGroup.add(filament);

            // Large, distinctive cargo-like double-lobed anther at the tip
            const antherGeo = new THREE.BoxGeometry(0.003, 0.001, 0.0012);
            antherGeo.scale(1.2, 1.0, 1.0);
            const anther = new THREE.Mesh(antherGeo, lilyAntherMat);
            
            // Place anther at the very tip of filament
            anther.position.set(0, 0.0125, 0.008);
            anther.rotation.y = Math.PI / 4 + s;
            stGroup.add(anther);

            flowerHead.add(stGroup);
          }
        }

        // Apply a random light tilt to the entire flower head to break mathematical rigidity
        flowerHead.rotation.x = (Math.random() - 0.5) * 0.12;
        flowerHead.rotation.z = (Math.random() - 0.5) * 0.12;

        return group;
      };

      const createBoulder = (): THREE.Group => {
        const group = new THREE.Group();

        const rockMat = new THREE.MeshStandardMaterial({
          color: 0x475569,
          roughness: 0.9,
          metalness: 0.15,
          flatShading: true,
        });

        const rockGeo = new THREE.DodecahedronGeometry(0.016, 0);
        rockGeo.scale(1.3, 0.7, 1.3);
        const rock = new THREE.Mesh(rockGeo, rockMat);
        rock.position.y = 0.008;
        group.add(rock);

        return group;
      };

      // Keep continent surfaces clear; hotspot states now carry the symbolic effects.
      const gardenGroup = new THREE.Group();
      globeGroup.add(gardenGroup);

      const SPRING_COLORS = [0xf43f5e, 0xec4899, 0xd946ef, 0xa855f7, 0x6366f1, 0x10b981, 0xf59e0b];

      const numGardenPlants = 0;
      for (let i = 0; i < numGardenPlants; i++) {
        const lat = (Math.random() - 0.5) * 155;
        const lng = (Math.random() - 0.5) * 360;

        const u = (lng + 180) / 360;
        const v = (lat + 90) / 180;

        const hVal = getHeight(u, v);
        if (hVal > 0.02) {
          const rnd = Math.random();
          let plant: THREE.Group | null = null;

          if (rnd < 0.42) {
            plant = createRoundGardenTree();
          } else if (rnd < 0.72) {
            plant = createPineTree();
          } else if (rnd < 0.90) {
            const col = SPRING_COLORS[Math.floor(Math.random() * SPRING_COLORS.length)];
            plant = create3DFlower(1 + Math.floor(Math.random() * 3), col);
            plant.scale.set(1.0, 1.0, 1.0);
          } else {
            plant = createBoulder();
          }

          if (plant) {
            const plantScale = 0.7 + Math.random() * 1.0;
            plant.scale.multiplyScalar(plantScale);

            const disp = getTerrainDisplacement(u, v, hVal);

            const pos = latLngToVector3(lat, lng, earthRadius + disp);
            plant.position.copy(pos);

            plant.lookAt(pos.clone().multiplyScalar(1.5));
            plant.rotation.x += Math.PI / 2;

            gardenGroup.add(plant);
          }
        }
      }

      const disposeVoiceBubbles = (locationId: string, group?: THREE.Group) => {
        const bubbles = voiceBubbleModels[locationId] || [];
        bubbles.forEach(bubble => {
          if (group) group.remove(bubble.sprite);
          bubble.material.dispose();
          bubble.texture.dispose();
        });
        voiceBubbleModels[locationId] = [];
      };

      const syncVoiceBubblesForLocation = (loc: ConflictLocation, group: THREE.Group) => {
        if (loc.status !== "peaceful") {
          if (voiceBubbleSignatures[loc.id]) {
            disposeVoiceBubbles(loc.id, group);
            voiceBubbleSignatures[loc.id] = "";
          }
          return;
        }

        const messageSignature = loc.messages.map(msg => `${msg.id}:${msg.text}`).join("|");
        const bubbleCount = 3 + (hashText(`${loc.id}-${messageSignature}`) % 2);
        const maxRealMessages = Math.max(1, bubbleCount - 2);
        const selectedMessages = Array.from({ length: bubbleCount }, (_, index) => {
          const message = index < maxRealMessages ? loc.messages[index] : undefined;
          const generatedText = BUBBLE_MIXED_TEXTS[(hashText(loc.id) + index) % BUBBLE_MIXED_TEXTS.length];
          return {
            id: message?.id || `generated-${loc.id}-${index}`,
            text: message ? normalizeBubbleText(message.text, loc.id, index) : generatedText,
          };
        });
        const signature = selectedMessages.map(msg => `${msg.id}:${msg.text}`).join("|");
        if (voiceBubbleSignatures[loc.id] === signature) return;

        disposeVoiceBubbles(loc.id, group);
        voiceBubbleSignatures[loc.id] = signature;

        const bubbleSlots = [
          { x: -0.36, y: 0.22, z: 0.38 },
          { x: 0.38, y: 0.08, z: 0.32 },
          { x: -0.18, y: -0.34, z: 0.47 },
          { x: 0.26, y: -0.3, z: 0.56 },
        ];
        const startTime = clock.getElapsedTime();
        voiceBubbleModels[loc.id] = selectedMessages.map((message, index) => {
          const seed = hashText(`${loc.id}-${message.id}-${index}`);
          const text = message.text;
          const bubble = createVoiceBubbleSprite(text, seed);
          const slot = bubbleSlots[index % bubbleSlots.length];
          const widthOffset = Math.max(0, bubble.targetWidth - 0.26) * Math.sign(slot.x) * 0.22;
          const baseX = slot.x + widthOffset;
          const baseY = slot.y + ((seed % 7) - 3) * 0.006;
          const baseZ = slot.z + (seed % 5) * 0.006;

          bubble.sprite.position.set(baseX, baseY, baseZ);
          bubble.sprite.scale.set(0.001, 0.001, 1);
          group.add(bubble.sprite);

          return {
            ...bubble,
            baseX,
            baseY,
            baseZ,
            phase: (seed % 628) / 100,
            startTime,
            delay: 0.35 + index * 0.28,
          };
        });
      };

      const rebuildHotspots = () => {
        const activeLocs = stateRef.current.locations;

        activeLocs.forEach(loc => {
          let hGroup = hotspotGroups[loc.id];

          if (!hGroup) {
            hGroup = new THREE.Group();

            const pos = latLngToVector3(loc.lat, loc.lng, earthRadius);
            hGroup.position.copy(pos);

            hGroup.lookAt(pos.clone().multiplyScalar(1.5));
            globeGroup.add(hGroup);
            hotspotGroups[loc.id] = hGroup;

            const ringGeo = new THREE.RingGeometry(0.12, 0.24, 8);
            const ringMat = new THREE.MeshBasicMaterial({
              color: loc.status === "active" ? 0xef4444 : 0x10b981,
              side: THREE.DoubleSide,
              transparent: true,
              opacity: 0.35,
            });
            const ringMesh = new THREE.Mesh(ringGeo, ringMat);
            ringMesh.rotation.x = Math.PI / 2;
            hGroup.add(ringMesh);

            const proxyGeo = new THREE.SphereGeometry(0.2, 8, 8);
            const proxyMat = new THREE.MeshBasicMaterial({ visible: false });
            const proxyMesh = new THREE.Mesh(proxyGeo, proxyMat);
            proxyMesh.userData = { locationId: loc.id };
            hGroup.add(proxyMesh);

            const mushroomCloud = createMushroomCloudModel();
            hGroup.add(mushroomCloud);
            mushroomModels[loc.id] = mushroomCloud;

            const ashField = createMushroomAshField(26 + Math.floor(Math.random() * 14));
            mushroomCloud.add(ashField.points);
            mushroomAshFields[loc.id] = ashField;

            const heatField = createMushroomHeatField();
            mushroomCloud.add(heatField.group);
            mushroomHeatFields[loc.id] = heatField;

            const flowersList: {
              sprite: THREE.Sprite;
              material: THREE.SpriteMaterial;
              targetWidth: number;
              targetHeight: number;
              growth: number;
              delay: number;
              baseX: number;
              baseY: number;
              baseZ: number;
              lift: number;
              sway: number;
              swayOffset: number;
              initialRotation: number;
            }[] = [];
            const numFlowers = 28 + Math.floor(Math.random() * 15);

            for (let f = 0; f < numFlowers; f++) {
              const tier = f / Math.max(numFlowers - 1, 1);
              const groundAssetChance = tier > 0.62 ? 0.36 : 0.14;
              const wantsGroundAsset = Math.random() < groundAssetChance;
              const possibleAssets = flowerTextureAssets
                .map((asset, idx) => ({ asset, idx }))
                .filter(item => item.asset.ground === wantsGroundAsset);
              const assetIndex = possibleAssets.length > 0
                ? possibleAssets[Math.floor(Math.random() * possibleAssets.length)].idx
                : Math.floor(Math.random() * flowerTextureAssets.length);
              const asset = flowerTextureAssets[assetIndex];
              const { sprite, material } = createFlowerSprite(assetIndex);
              const angle = Math.random() * Math.PI * 2;
              const dist = 0.02 + Math.pow(tier, 0.68) * 0.42 + Math.random() * 0.045;
              const sizeFalloff = 1 - Math.min(dist / 0.52, 1);
              const targetHeight = asset.ground
                ? 0.12 + sizeFalloff * 0.14 + Math.random() * 0.05
                : 0.16 + sizeFalloff * 0.38 + Math.random() * 0.09;
              const targetWidth = targetHeight * asset.aspect * (0.74 + Math.random() * 0.25);
              const baseX = Math.sin(angle) * dist;
              const baseY = Math.cos(angle) * dist;
              const baseZ = 0.035 + Math.random() * 0.035;

              sprite.position.set(baseX, baseY, baseZ);
              sprite.scale.set(0.001, 0.001, 1);
              sprite.renderOrder = 8 + f * 0.01;
              hGroup.add(sprite);

              flowersList.push({
                sprite,
                material,
                targetWidth,
                targetHeight,
                growth: 0,
                delay: Math.random() * 1.6,
                baseX,
                baseY,
                baseZ,
                lift: asset.ground ? 0.03 + Math.random() * 0.05 : 0.06 + Math.random() * 0.16,
                sway: 0.004 + Math.random() * 0.014,
                swayOffset: Math.random() * Math.PI * 2,
                initialRotation: (Math.random() - 0.5) * 0.34,
              });
            }
            flowerModels[loc.id] = flowersList;

            const sparkleField = createSparkleField(90 + Math.floor(Math.random() * 40));
            hGroup.add(sparkleField.points);
            sparkleFields[loc.id] = sparkleField;
          }

          const mushCloud = mushroomModels[loc.id];
          const ashField = mushroomAshFields[loc.id];
          const heatField = mushroomHeatFields[loc.id];
          const flowers = flowerModels[loc.id];
          const sparkles = sparkleFields[loc.id];
          syncVoiceBubblesForLocation(loc, hGroup);
          const baseRing = hGroup.children.find(c => c instanceof THREE.Mesh && c.geometry instanceof THREE.RingGeometry) as THREE.Mesh;

          if (loc.status === "active") {
            mushCloud.visible = true;
            mushCloud.position.set(0, 0, 0);
            mushCloud.scale.setScalar(MUSHROOM_CLOUD_MODEL_SCALE);
            if (ashField) {
              ashField.points.visible = true;
              ashField.material.opacity = 0.82;
            }
            if (heatField) {
              heatField.group.visible = true;
              heatField.material.uniforms.uOpacity.value = 0.38;
            }
            if (baseRing) {
              (baseRing.material as THREE.MeshBasicMaterial).color.setHex(0xef4444);
            }
            flowers.forEach(f => {
              f.sprite.visible = false;
              f.sprite.scale.set(0.001, 0.001, 1);
              f.material.opacity = 0;
              f.growth = 0;
            });
            if (sparkles) {
              sparkles.points.visible = false;
              sparkles.material.opacity = 0;
            }
          } else {
            mushCloud.visible = false;
            mushCloud.scale.set(0, 0, 0);
            if (ashField) {
              ashField.points.visible = false;
              ashField.material.opacity = 0;
            }
            if (heatField) {
              heatField.group.visible = false;
              heatField.material.uniforms.uOpacity.value = 0.0;
            }

            if (baseRing) {
              (baseRing.material as THREE.MeshBasicMaterial).color.setHex(0x10b981);
            }
          }
        });
      };

      rebuildHotspotsRef.current = rebuildHotspots;
      rebuildHotspots();

      const raycaster = new THREE.Raycaster();
      const mouse = new THREE.Vector2();

      const getRaycastIntersection = (clientX: number, clientY: number) => {
        if (!renderer) return null;
        const rect = renderer.domElement.getBoundingClientRect();
        mouse.x = ((clientX - rect.left) / rect.width) * 2 - 1;
        mouse.y = -((clientY - rect.top) / rect.height) * 2 + 1;

        raycaster.setFromCamera(mouse, camera);

        const intersectables: THREE.Object3D[] = [];
        globeGroup.traverse(obj => {
          if (obj.userData && obj.userData.locationId) {
            intersectables.push(obj);
          }
        });

        const intersects = raycaster.intersectObjects(intersectables, true);
        if (intersects.length > 0) {
          const id = intersects[0].object.userData.locationId;
          return stateRef.current.locations.find(l => l.id === id) || null;
        }
        return null;
      };

      onMouseDown = (e: MouseEvent) => {
        stateRef.current.isDragging = true;
        stateRef.current.startX = e.clientX;
        stateRef.current.startY = e.clientY;
        stateRef.current.mouseDownX = e.clientX;
        stateRef.current.mouseDownY = e.clientY;
      };

      onMouseMove = (e: MouseEvent) => {
        const state = stateRef.current;

        if (!state.isDragging) {
          const loc = getRaycastIntersection(e.clientX, e.clientY);
          const nextHoveredId = loc?.id || null;
          if (hoveredLocationIdRef.current !== nextHoveredId) {
            hoveredLocationIdRef.current = nextHoveredId;
            setHoveredLocation(loc);
          }
          if (loc) {
            mountRef.current!.style.cursor = "pointer";
          } else {
            mountRef.current!.style.cursor = "default";
          }
        } else {
          const deltaX = e.clientX - state.startX;
          const deltaY = e.clientY - state.startY;

          state.targetRotY += deltaX * 0.007;
          state.targetRotX += deltaY * 0.007;
          state.targetRotX = Math.max(-Math.PI / 2.3, Math.min(Math.PI / 2.3, state.targetRotX));

          state.startX = e.clientX;
          state.startY = e.clientY;
        }
      };

      onMouseUp = (e: MouseEvent) => {
        const state = stateRef.current;
        if (state.isDragging) {
          state.isDragging = false;

          const dx = Math.abs(e.clientX - state.mouseDownX);
          const dy = Math.abs(e.clientY - state.mouseDownY);
          if (dx < 6 && dy < 6) {
            const loc = getRaycastIntersection(e.clientX, e.clientY);
            if (loc) {
              state.onSelectLocation(loc);
            }
          }
        }
      };

      onWheel = (e: WheelEvent) => {
        e.preventDefault();
        const state = stateRef.current;
        state.targetZoom -= e.deltaY * 0.0015;
        state.targetZoom = Math.max(0.65, Math.min(2.0, state.targetZoom));
      };

      const getTouchDistance = (touches: TouchList) => {
        if (touches.length < 2) return 0;
        const dx = touches[0].clientX - touches[1].clientX;
        const dy = touches[0].clientY - touches[1].clientY;
        return Math.sqrt(dx * dx + dy * dy);
      };

      onTouchStart = (e: TouchEvent) => {
        const state = stateRef.current;
        if (e.touches.length >= 2) {
          e.preventDefault();
          state.isDragging = false;
          state.isPinching = true;
          state.touchStartDistance = getTouchDistance(e.touches);
          state.touchStartZoom = state.targetZoom;
          return;
        }

        if (e.touches.length === 1) {
          state.isDragging = true;
          state.isPinching = false;
          state.startX = e.touches[0].clientX;
          state.startY = e.touches[0].clientY;
          state.mouseDownX = e.touches[0].clientX;
          state.mouseDownY = e.touches[0].clientY;
        }
      };

      onTouchMove = (e: TouchEvent) => {
        const state = stateRef.current;
        if (e.touches.length >= 2) {
          e.preventDefault();
          const distance = getTouchDistance(e.touches);
          if (!state.isPinching || state.touchStartDistance <= 0) {
            state.isPinching = true;
            state.touchStartDistance = distance;
            state.touchStartZoom = state.targetZoom;
          }
          const ratio = distance / Math.max(1, state.touchStartDistance);
          state.targetZoom = Math.max(0.65, Math.min(2.0, state.touchStartZoom * ratio));
          return;
        }

        if (state.isDragging && !state.isPinching && e.touches.length === 1) {
          e.preventDefault();
          const deltaX = e.touches[0].clientX - state.startX;
          const deltaY = e.touches[0].clientY - state.startY;

          state.targetRotY += deltaX * 0.008;
          state.targetRotX += deltaY * 0.008;
          state.targetRotX = Math.max(-Math.PI / 2.3, Math.min(Math.PI / 2.3, state.targetRotX));

          state.startX = e.touches[0].clientX;
          state.startY = e.touches[0].clientY;
        }
      };

      onTouchEnd = (e: TouchEvent) => {
        const state = stateRef.current;
        const wasPinching = state.isPinching;

        if (e.touches.length === 1) {
          state.isPinching = false;
          state.isDragging = true;
          state.startX = e.touches[0].clientX;
          state.startY = e.touches[0].clientY;
          state.mouseDownX = e.touches[0].clientX;
          state.mouseDownY = e.touches[0].clientY;
          return;
        }

        state.isDragging = false;
        state.isPinching = false;
        state.touchStartDistance = 0;

        if (!wasPinching && e.changedTouches.length > 0) {
          const touch = e.changedTouches[0];
          const dx = Math.abs(touch.clientX - state.mouseDownX);
          const dy = Math.abs(touch.clientY - state.mouseDownY);
          if (dx < 8 && dy < 8) {
            const loc = getRaycastIntersection(touch.clientX, touch.clientY);
            if (loc) {
              state.onSelectLocation(loc);
            }
          }
        }
      };

      const domEl = renderer.domElement;
      domEl.style.touchAction = "none";
      domEl.addEventListener("mousedown", onMouseDown);
      window.addEventListener("mousemove", onMouseMove);
      window.addEventListener("mouseup", onMouseUp);
      domEl.addEventListener("wheel", onWheel, { passive: false });
      domEl.addEventListener("touchstart", onTouchStart, { passive: false });
      domEl.addEventListener("touchmove", onTouchMove, { passive: false });
      domEl.addEventListener("touchend", onTouchEnd, { passive: false });

      const cloudWorldPos = new THREE.Vector3();
      const globeWorldCenter = new THREE.Vector3();
      const cloudNormal = new THREE.Vector3();
      const cameraVector = new THREE.Vector3();

      const animate = () => {
        reqId = requestAnimationFrame(animate);
        const state = stateRef.current;
        const progressDelta = clock.getDelta();

        state.rotX += (state.targetRotX - state.rotX) * 0.08;
        state.rotY += (state.targetRotY - state.rotY) * 0.08;

        globeGroup.rotation.set(state.rotX, state.rotY, 0);

        state.zoom += (state.targetZoom - state.zoom) * 0.08;
        globeGroup.scale.set(state.zoom, state.zoom, state.zoom);

        cloudsMesh.rotation.y += progressDelta * 0.015;

        const t = clock.getElapsedTime();
        updateHealingSequence(t);
        const pulse = 1.0 + Math.sin(t * 5.0) * 0.12;

        state.locations.forEach(loc => {
          const hGroup = hotspotGroups[loc.id];
          if (hGroup) {
            const baseRing = hGroup.children.find(c => c instanceof THREE.Mesh && c.geometry instanceof THREE.RingGeometry);
            if (baseRing && loc.status === "active") {
              baseRing.scale.set(pulse, pulse, 1);
            }

            const mushroomCloud = mushroomModels[loc.id];
            if (mushroomCloud && loc.status === "active") {
              mushroomCloud.position.set(0, 0, 0);
              mushroomCloud.scale.setScalar(MUSHROOM_CLOUD_MODEL_SCALE);
              hGroup.updateWorldMatrix(true, false);
              hGroup.getWorldPosition(cloudWorldPos);
              globeGroup.getWorldPosition(globeWorldCenter);
              cloudNormal.subVectors(cloudWorldPos, globeWorldCenter).normalize();
              cameraVector.subVectors(camera.position, cloudWorldPos);
              mushroomCloud.visible = cloudNormal.dot(cameraVector) > -0.05;
            }

            const heatField = mushroomHeatFields[loc.id];
            if (heatField) {
              if (loc.status === "active" && mushroomCloud?.visible !== false) {
                const heatPulse = 0.86 + Math.sin(t * 1.05 + heatField.phase) * 0.14;
                heatField.group.visible = true;
                heatField.group.rotation.z = Math.sin(t * 0.42 + heatField.phase) * 0.045;
                heatField.group.scale.setScalar(1.0 + Math.sin(t * 0.88 + heatField.phase) * 0.018);
                heatField.material.uniforms.uTime.value = t + heatField.phase;
                heatField.material.uniforms.uAmp.value = heatPulse;
                heatField.material.uniforms.uOpacity.value = 0.34 + Math.sin(t * 1.35 + heatField.phase) * 0.07;
              } else {
                heatField.group.visible = false;
                heatField.material.uniforms.uOpacity.value = 0;
              }
            }

            const ashField = mushroomAshFields[loc.id];
            if (ashField) {
              if (loc.status === "active") {
                ashField.points.visible = true;
                ashField.material.opacity = 0.72 + Math.sin(t * 1.8) * 0.08;

                ashField.seeds.forEach((seed, idx) => {
                  const loop = (t * seed.speed + seed.delay) % 1;
                  const posIdx = idx * 3;

                  if (loop > 0.9) {
                    ashField.positions[posIdx] = 0;
                    ashField.positions[posIdx + 1] = 0;
                    ashField.positions[posIdx + 2] = -0.08;
                    return;
                  }

                  const fall = loop / 0.9;
                  const easedFall = fall * fall * (3 - 2 * fall);
                  const zigSegments = 3;
                  const zigProgress = easedFall * zigSegments;
                  const zigSegment = Math.min(Math.floor(zigProgress), zigSegments - 1);
                  const segmentT = zigProgress - zigSegment;
                  const zigValue = ((zigSegment % 2 === 0 ? segmentT : 1 - segmentT) * 2) - 1;
                  const baseAngle = seed.angle + Math.sin(t * seed.wobble + seed.zigzagPhase) * 0.08;
                  const tangentAngle = baseAngle + Math.PI / 2;
                  const radius = seed.radius + seed.drift * Math.sin(easedFall * Math.PI);
                  const ashDrift = seed.drift * 0.36 * easedFall;
                  const flutter = (seed.ember ? 0.004 : 0.008) * Math.sin(t * seed.wobble + idx);

                  ashField.positions[posIdx] =
                    Math.cos(baseAngle) * (radius + ashDrift) +
                    Math.cos(tangentAngle) * seed.zigzagAmp * zigValue +
                    flutter;
                  ashField.positions[posIdx + 1] =
                    Math.sin(baseAngle) * (radius + ashDrift) +
                    Math.sin(tangentAngle) * seed.zigzagAmp * zigValue +
                    Math.cos(t * seed.wobble * 0.7 + idx) * 0.006;
                  ashField.positions[posIdx + 2] = 0.68 * (1 - easedFall) + 0.015 * easedFall;
                });
                ashField.points.geometry.attributes.position.needsUpdate = true;
              } else {
                ashField.points.visible = false;
                ashField.material.opacity = 0;
              }
            }
          }

          const flowers = flowerModels[loc.id];
          if (flowers && loc.status === "peaceful") {
            flowers.forEach(flower => {
              if (t > flower.delay) {
                flower.sprite.visible = true;
                flower.growth = Math.min(1, flower.growth + progressDelta * (0.85 + flower.targetHeight * 0.65));
                const easedGrowth = 1 - Math.pow(1 - flower.growth, 3);
                const swayX = Math.sin(t * 1.2 + flower.swayOffset) * flower.sway * easedGrowth;
                const swayY = Math.cos(t * 0.9 + flower.swayOffset) * flower.sway * easedGrowth;
                const outwardLift = flower.baseZ + flower.lift * easedGrowth;

                flower.sprite.position.set(
                  flower.baseX + swayX,
                  flower.baseY + swayY,
                  outwardLift
                );
                flower.sprite.scale.set(
                  flower.targetWidth * easedGrowth,
                  flower.targetHeight * easedGrowth,
                  1
                );
                flower.material.opacity = Math.min(1, easedGrowth * 1.2);
                flower.material.rotation = flower.initialRotation + Math.sin(t * 0.8 + flower.swayOffset) * 0.035 * easedGrowth;
              }
            });
          }

          const voiceBubbles = voiceBubbleModels[loc.id];
          if (voiceBubbles) {
            if (loc.status === "peaceful") {
              voiceBubbles.forEach((bubble, idx) => {
                const elapsed = t - bubble.startTime - bubble.delay;
                const appear = smoothstep(0, 1.15, elapsed);
                const float = Math.sin(t * 0.85 + bubble.phase) * 0.006;
                const driftX = Math.sin(t * 0.45 + bubble.phase + idx) * 0.003;
                const scalePulse = 1 + Math.sin(t * 0.7 + bubble.phase) * 0.01;

                bubble.sprite.visible = appear > 0.02;
                bubble.sprite.position.set(
                  bubble.baseX + driftX,
                  bubble.baseY,
                  bubble.baseZ + float
                );
                bubble.sprite.scale.set(
                  bubble.targetWidth * appear * scalePulse,
                  bubble.targetHeight * appear * scalePulse,
                  1
                );
                bubble.material.opacity = Math.min(0.94, appear * 0.94);
                bubble.material.rotation = Math.sin(t * 0.55 + bubble.phase) * 0.035;
              });
            } else {
              voiceBubbles.forEach(bubble => {
                bubble.sprite.visible = false;
                bubble.material.opacity = 0;
              });
            }
          }

          const sparkles = sparkleFields[loc.id];
          if (sparkles) {
            if (loc.status === "peaceful") {
              sparkles.points.visible = true;
              sparkles.material.opacity = 0.32 + Math.sin(t * 2.4) * 0.08;

              sparkles.seeds.forEach((seed, idx) => {
                const localT = Math.max(0, t * seed.speed - seed.delay);
                const loop = localT - Math.floor(localT);
                const eased = 1 - Math.pow(1 - loop, 2);
                const angle = seed.angle + seed.swirl * eased;
                const radius = seed.baseRadius + seed.spread * eased;
                const height = 0.055 + Math.sin(loop * Math.PI) * seed.height;
                const posIdx = idx * 3;

                sparkles.positions[posIdx] = Math.cos(angle) * radius;
                sparkles.positions[posIdx + 1] = Math.sin(angle) * radius;
                sparkles.positions[posIdx + 2] = height;
              });
              sparkles.points.geometry.attributes.position.needsUpdate = true;
            } else {
              sparkles.points.visible = false;
              sparkles.material.opacity = 0;
            }
          }
        });

        if (mountRef.current) {
          const width = mountRef.current.clientWidth;
          const height = mountRef.current.clientHeight;

          COUNTRIES.forEach((c, idx) => {
            const elLabel = countryLabelsRefs.current[idx];
            if (!elLabel) return;

            labelPos.copy(countryPositions[idx]);
            labelPos.applyEuler(globeGroup.rotation);
            labelPos.multiplyScalar(state.zoom);

            const isFront = labelPos.z > 0.35;

            if (isFront) {
              labelProjectedPos.copy(labelPos);
              labelProjectedPos.project(camera);

              const px = (labelProjectedPos.x * 0.5 + 0.5) * width;
              const py = (labelProjectedPos.y * -0.5 + 0.5) * height;

              elLabel.style.left = `${px}px`;
              elLabel.style.top = `${py}px`;
              const alpha = Math.min(1.0, (labelPos.z - 0.35) * 2.0);
              elLabel.style.opacity = `${alpha * 0.72}`;
              elLabel.style.display = "flex";
            } else {
              elLabel.style.opacity = "0";
              elLabel.style.display = "none";
            }
          });
        }

        renderer!.render(scene, camera);
      };

      rectifyOnResize();
      animate();
      setLoadingAssets(false);

      function rectifyOnResize() {
        if (!mountRef.current || !renderer || !camera) return;
        const w = mountRef.current.clientWidth;
        const h = mountRef.current.clientHeight;
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
      }

      resizeObserver = new ResizeObserver(() => {
        rectifyOnResize();
      });
      resizeObserver.observe(mountRef.current);
    });

    // Cleanup
    return () => {
      destroyed = true;
      if (reqId) cancelAnimationFrame(reqId);
      if (resizeObserver) resizeObserver.disconnect();
      
      if (el) {
        if (onMouseDown) el.removeEventListener("mousedown", onMouseDown);
        if (onWheel) el.removeEventListener("wheel", onWheel);
        if (onTouchStart) el.removeEventListener("touchstart", onTouchStart);
        if (onTouchMove) el.removeEventListener("touchmove", onTouchMove);
        if (onTouchEnd) el.removeEventListener("touchend", onTouchEnd);
        try {
          el.remove();
        } catch (e) {}
      }
      if (onMouseMove) window.removeEventListener("mousemove", onMouseMove);
      if (onMouseUp) window.removeEventListener("mouseup", onMouseUp);

      if (renderer) renderer.dispose();
      rebuildHotspotsRef.current = () => {};
      triggerHealingRef.current = () => {};
      resetHealingRef.current = () => {};
      if (earthTexture) earthTexture.dispose();
      if (restoredEarthTexture) restoredEarthTexture.dispose();
      if (starGeo) starGeo.dispose();
      if (starMat) starMat.dispose();
      if (earthGeo) earthGeo.dispose();
      if (earthMat) earthMat.dispose();
      if (restoredEarthMat) restoredEarthMat.dispose();
      if (glowGeo) glowGeo.dispose();
      if (glowMat) glowMat.dispose();
      if (cloudsGeo) cloudsGeo.dispose();
      if (cloudsMat) cloudsMat.dispose();
      if (scarTexture) scarTexture.dispose();
      if (healingParticleGeo) healingParticleGeo.dispose();
      if (healingParticleMat) healingParticleMat.dispose();
      if (doveTexture) doveTexture.dispose();
      doveMaterials.forEach(material => material.dispose());
      mushroomCloudGeometries.forEach(geometry => geometry.dispose());
      mushroomCloudMaterials.forEach(material => material.dispose());
      mushroomAshGeometries.forEach(geometry => geometry.dispose());
      mushroomAshMaterials.forEach(material => material.dispose());
      mushroomHeatGeometries.forEach(geometry => geometry.dispose());
      mushroomHeatMaterials.forEach(material => material.dispose());
      flowerTextures.forEach(texture => texture.dispose());
      flowerSpriteMaterials.forEach(material => material.dispose());
      voiceBubbleTextures.forEach(texture => texture.dispose());
      voiceBubbleMaterials.forEach(material => material.dispose());
      sparkleGeometries.forEach(geometry => geometry.dispose());
      sparkleMaterials.forEach(material => material.dispose());
    };
  }, []);

  return (
    <div className="relative w-full h-full" id="3d-globe-wrapper">
      {loadingAssets && (
        <div className="absolute inset-0 z-50 flex flex-col items-center justify-center bg-slate-950/80 backdrop-blur-md text-emerald-400 gap-3">
          <svg className="animate-spin h-8 w-8 text-emerald-400" viewBox="0 0 24 24" fill="none">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
          </svg>
          <p className="text-xs font-mono tracking-widest text-emerald-300 animate-pulse">
            正在重置真实的地球 3D 精准板块 & 繁衍花园生态系统...
          </p>
        </div>
      )}
      <div key="threejs-mount" ref={mountRef} className="w-full h-full touch-none cursor-grab active:cursor-grabbing" id="3d-globe-canvas" />

      {/* Floating 3D Tooltip for Hovered Hotspot */}
      {hoveredLocation && (
        <div
          className="absolute transform -translate-x-1/2 -translate-y-full md:pointer-events-none bg-slate-900/90 border border-sky-500/30 backdrop-blur-md px-3.5 py-2 rounded-xl text-center shadow-lg pointer-events-none transition-all duration-150"
          style={{
            left: "50%",
            top: "12%",
          }}
          id={`globe-tooltip-${hoveredLocation.id}`}
        >
          <div className="flex items-center justify-center gap-2">
            <span
              className={`w-2.5 h-2.5 rounded-full ${
                hoveredLocation.status === "active" ? "bg-red-500 animate-pulse" : "bg-emerald-400 animate-bounce"
              }`}
            />
            <p className="font-sans font-semibold text-sm text-slate-100">
              {hoveredLocation.name}
            </p>
          </div>
          <p className="text-xs text-slate-400 mt-0.5 mt-1 max-w-[240px] leading-relaxed">
            {hoveredLocation.status === "active" ? "🔥 战争及危机肆虐：点击发声" : "🌸 和平呼喊已降临：点此倾听"}
          </p>
        </div>
      )}

      {/* Outer Instructions HUD overlay */}
      <div className="absolute bottom-5 left-5 pointer-events-none select-none text-[10px] font-mono text-slate-500 bg-slate-950/40 p-2.5 rounded-lg border border-slate-800/50 backdrop-blur-sm hidden md:block">
        <p>✦ 鼠标拖拽：旋转地球视角</p>
        <p>✦ 鼠标滚轮：缩放地球仪</p>
        <p>✦ 点击地标：聚焦锁定发声</p>
      </div>

      {/* Floating Country/Region Labels */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden pb-12" id="country-labels-container">
        {COUNTRIES.map((c, idx) => (
          <div
            key={idx}
            ref={el => { countryLabelsRefs.current[idx] = el; }}
            className="absolute px-2.5 py-1 bg-slate-950/75 border border-emerald-500/20 text-emerald-300 rounded-full text-[9px] font-sans tracking-wide leading-none flex items-center gap-1.5 shadow-2xl transition-all duration-75 backdrop-blur-md opacity-0 font-semibold select-none transform -translate-x-1/2 -translate-y-1/2"
          >
            <span className="w-1.5 h-1.5 bg-emerald-400 rounded-full animate-pulse" />
            <span>{c.name}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
