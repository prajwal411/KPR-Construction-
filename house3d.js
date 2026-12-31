/* ==========================================================================
   KPR Constructions — Real-Time 3D Home Construction Engine (Three.js PBR)
   Builds a contemporary luxury Bengaluru courtyard villa piece-by-piece
   directly from scroll progress (0.0 → 1.0), with procedural PBR textures,
   dynamic daylight-to-twilight lighting, shimmering pool water, explode view,
   and interactive 360° orbit inspection mode.
   ========================================================================== */

import * as THREE from './vendor/three.module.js';

/* --------------------------------------------------------------------------
   Math Helpers
   -------------------------------------------------------------------------- */
const clamp = (v, min = 0, max = 1) => Math.min(max, Math.max(min, v));
const lerp = (a, b, t) => a + (b - a) * t;
const range = (p, a, b) => clamp((p - a) / (b - a), 0, 1);
const easeOutCubic = (t) => 1 - Math.pow(1 - t, 3);
const easeInOutCubic = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const easeOutBack = (t) => {
  const c1 = 1.15;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
};

/* --------------------------------------------------------------------------
   Procedural PBR Canvas Textures (Zero external image downloads)
   -------------------------------------------------------------------------- */
function makeCanvasTexture(width, height, drawFn, repeatX = 1, repeatY = 1, isSRGB = true) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  drawFn(ctx, width, height);
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = 4;
  if (isSRGB) tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createMaterialLibrary() {
  // 1. Board-Formed Architectural Concrete
  const concreteMap = makeCanvasTexture(512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#c8c2b7';
    ctx.fillRect(0, 0, w, h);
    const bandH = 32;
    for (let y = 0; y < h; y += bandH) {
      const tone = 192 + Math.floor((Math.sin(y * 0.7) * 0.5 + Math.random() * 0.5) * 18 - 9);
      ctx.fillStyle = `rgb(${tone}, ${tone - 5}, ${tone - 14})`;
      ctx.fillRect(0, y, w, bandH - 1);
      ctx.fillStyle = 'rgba(70,65,58,0.18)';
      ctx.fillRect(0, y + bandH - 1, w, 1);
      // Subtle grain streaks
      for (let i = 0; i < 45; i++) {
        const gx = Math.random() * w;
        const gw = 12 + Math.random() * 55;
        ctx.fillStyle = `rgba(90,85,78,${Math.random() * 0.055})`;
        ctx.fillRect(gx, y + Math.random() * bandH, gw, 1.5);
      }
    }
    // Formwork tie holes
    ctx.fillStyle = 'rgba(65,60,54,0.34)';
    for (let y = 16; y < h; y += 64) {
      for (let x = 32; x < w; x += 128) {
        ctx.beginPath();
        ctx.arc(x, y, 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }, 2, 2);

  const concreteDarkMap = makeCanvasTexture(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#6f6a62';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 1800; i++) {
      const v = 90 + Math.floor(Math.random() * 34);
      ctx.fillStyle = `rgb(${v},${v - 3},${v - 8})`;
      ctx.fillRect(Math.random() * w, Math.random() * h, 3, 2);
    }
  }, 3, 3);

  // 2. Warm Burma Teak Wood
  const teakMap = makeCanvasTexture(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#8b4e2b';
    ctx.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 2) {
      const n = Math.sin(x * 0.22) * 14 + (Math.random() - 0.5) * 18;
      const r = clamp(142 + n, 95, 172);
      const g = clamp(82 + n * 0.65, 50, 108);
      const b = clamp(44 + n * 0.4, 24, 62);
      ctx.fillStyle = `rgb(${r},${g},${b})`;
      ctx.fillRect(x, 0, 2, h);
    }
    // Fine plank seams
    ctx.fillStyle = 'rgba(42,18,8,0.45)';
    for (let x = 0; x < w; x += 32) {
      ctx.fillRect(x, 0, 1.5, h);
    }
  }, 2, 1);

  // 3. Deccan Laterite Terracotta Stone
  const lateriteMap = makeCanvasTexture(512, 256, (ctx, w, h) => {
    ctx.fillStyle = '#9e4d2e';
    ctx.fillRect(0, 0, w, h);
    const rows = 6;
    const rh = h / rows;
    const bw = 96;
    for (let r = 0; r < rows; r++) {
      const offset = r % 2 === 0 ? 0 : bw / 2;
      for (let x = -bw; x < w + bw; x += bw) {
        const shift = (Math.random() - 0.5) * 26;
        const red = Math.floor(156 + shift);
        const green = Math.floor(78 + shift * 0.55);
        const blue = Math.floor(46 + shift * 0.35);
        ctx.fillStyle = `rgb(${red},${green},${blue})`;
        ctx.fillRect(x + offset + 2, r * rh + 2, bw - 4, rh - 4);
        // Porous pits
        for (let p = 0; p < 18; p++) {
          ctx.fillStyle = `rgba(55,20,10,${0.12 + Math.random() * 0.18})`;
          ctx.beginPath();
          ctx.arc(x + offset + 6 + Math.random() * (bw - 12), r * rh + 6 + Math.random() * (rh - 12), 1 + Math.random() * 2.2, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
  }, 2, 1);

  // 4. Honed Travertine / Terrazzo Deck
  const travertineMap = makeCanvasTexture(512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#dfd7c8';
    ctx.fillRect(0, 0, w, h);
    const tile = 128;
    for (let y = 0; y < h; y += tile) {
      for (let x = 0; x < w; x += tile) {
        const s = (Math.random() - 0.5) * 10;
        ctx.fillStyle = `rgb(${221 + s}, ${212 + s}, ${196 + s})`;
        ctx.fillRect(x + 1, y + 1, tile - 2, tile - 2);
        // subtle mineral veining
        ctx.fillStyle = 'rgba(130,118,100,0.08)';
        for (let k = 0; k < 25; k++) {
          ctx.fillRect(x + Math.random() * tile, y + Math.random() * tile, 16 + Math.random() * 24, 1.5);
        }
      }
    }
  }, 4, 3);

  // 5. Lush Lawn & Deccan Earth Texture
  const grassMap = makeCanvasTexture(512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#536842';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 6500; i++) {
      const g = 92 + Math.floor(Math.random() * 34);
      const r = 72 + Math.floor(Math.random() * 24);
      ctx.fillStyle = `rgba(${r},${g},${58 + Math.floor(Math.random() * 22)},0.65)`;
      ctx.fillRect(Math.random() * w, Math.random() * h, 2, 4);
    }
  }, 6, 6);

  const earthMap = makeCanvasTexture(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#734b35';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 3200; i++) {
      const v = (Math.random() - 0.5) * 32;
      ctx.fillStyle = `rgba(${118 + v},${72 + v * 0.6},${48 + v * 0.4},0.7)`;
      ctx.fillRect(Math.random() * w, Math.random() * h, 4, 3);
    }
  }, 4, 4);

  // 6. Solar Array Texture
  const solarMap = makeCanvasTexture(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#14202c';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(130, 175, 220, 0.35)';
    ctx.lineWidth = 2;
    for (let x = 0; x <= w; x += 64) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke();
    }
    for (let y = 0; y <= h; y += 32) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
    }
  }, 2, 1);

  return {
    concrete: new THREE.MeshStandardMaterial({ map: concreteMap, roughness: 0.78, metalness: 0.04 }),
    concreteDark: new THREE.MeshStandardMaterial({ map: concreteDarkMap, roughness: 0.88, metalness: 0.05 }),
    plaster: new THREE.MeshStandardMaterial({ color: 0xf1ece3, roughness: 0.84, metalness: 0.02 }),
    teak: new THREE.MeshStandardMaterial({ map: teakMap, roughness: 0.58, metalness: 0.06 }),
    laterite: new THREE.MeshStandardMaterial({ map: lateriteMap, roughness: 0.88, metalness: 0.03 }),
    travertine: new THREE.MeshStandardMaterial({ map: travertineMap, roughness: 0.54, metalness: 0.05 }),
    grass: new THREE.MeshStandardMaterial({ map: grassMap, roughness: 0.95, metalness: 0.0 }),
    earth: new THREE.MeshStandardMaterial({ map: earthMap, roughness: 0.96, metalness: 0.0 }),
    steelDark: new THREE.MeshStandardMaterial({ color: 0x22201d, roughness: 0.38, metalness: 0.78 }),
    rebar: new THREE.MeshStandardMaterial({ color: 0x5d3d2e, roughness: 0.55, metalness: 0.65 }),
    solar: new THREE.MeshStandardMaterial({ map: solarMap, roughness: 0.22, metalness: 0.68 }),
    glass: new THREE.MeshPhysicalMaterial({
      color: 0x89a9b0,
      transparent: true,
      opacity: 0.38,
      roughness: 0.08,
      metalness: 0.15,
      reflectivity: 0.9,
      depthWrite: false
    }),
    water: new THREE.MeshPhysicalMaterial({
      color: 0x1d6870,
      emissive: 0x062026,
      emissiveIntensity: 0.25,
      transparent: true,
      opacity: 0.86,
      roughness: 0.08,
      metalness: 0.12
    }),
    poolTile: new THREE.MeshStandardMaterial({ color: 0x164148, roughness: 0.42, metalness: 0.1 }),
    interiorGlow: new THREE.MeshStandardMaterial({
      color: 0xfff0d2,
      emissive: 0xffb35c,
      emissiveIntensity: 0.0,
      roughness: 0.4
    }),
    linen: new THREE.MeshStandardMaterial({ color: 0xe6dfd2, roughness: 0.92, metalness: 0.0 }),
    foliage1: new THREE.MeshStandardMaterial({ color: 0x3b5c34, roughness: 0.82 }),
    foliage2: new THREE.MeshStandardMaterial({ color: 0x4f7342, roughness: 0.8 }),
    trunk: new THREE.MeshStandardMaterial({ color: 0x4b3b2f, roughness: 0.94 }),
    stake: new THREE.MeshStandardMaterial({ color: 0xd96b38, roughness: 0.6 })
  };
}

/* --------------------------------------------------------------------------
   Build Stages Metadata (Synced with UI Story Card & Timeline Rail)
   -------------------------------------------------------------------------- */
export const BUILD_STAGES = [
  {
    num: '01',
    short: 'Survey',
    title: 'Site & Survey',
    range: [0.0, 0.12],
    elevation: '±0.0m Grade',
    desc: 'Total-station boundary staking, laser datum grid, and shallow earth grading across the Bengaluru plot.'
  },
  {
    num: '02',
    short: 'Foundation',
    title: 'Rebar & Raft',
    range: [0.12, 0.25],
    elevation: '-2.4m Footing',
    desc: 'Isolated RCC footings, steel rebar cages, grade beams, and a poured plinth slab framing the pool basin.'
  },
  {
    num: '03',
    short: 'Structure',
    title: 'Columns & Core',
    range: [0.25, 0.4],
    elevation: '+3.6m Frame',
    desc: 'Board-formed concrete columns, laterite spine wall, shear core, and perimeter steel tie-beams rise in sequence.'
  },
  {
    num: '04',
    short: 'Pavilion',
    title: 'Living & Stair',
    range: [0.4, 0.55],
    elevation: '+3.8m Deck',
    desc: 'Travertine pavilion floor, living room walls, floating Burma teak staircase, and lap pool water fill in.'
  },
  {
    num: '05',
    short: 'Cantilever',
    title: 'Upper Deck',
    range: [0.55, 0.7],
    elevation: '+7.2m Slab',
    desc: 'The signature cantilevered upper concrete slab lowers onto the structural core with timber soffit lining.'
  },
  {
    num: '06',
    short: 'Facade',
    title: 'Glass & Teak',
    range: [0.7, 0.82],
    elevation: '+7.8m Skin',
    desc: 'Low-E bronze curtain glazing slides shut while vertical Burma teak louvers drop rhythmically into place.'
  },
  {
    num: '07',
    short: 'Canopy',
    title: 'Roof & Garden',
    range: [0.82, 0.92],
    elevation: '+10.6m Roof',
    desc: 'Floating roof overhang, skylight aperture, pergola ribs, solar array, and native rain-tree landscaping complete.'
  },
  {
    num: '08',
    short: 'Twilight',
    title: 'Lights & Handover',
    range: [0.92, 1.0],
    elevation: 'Complete Home',
    desc: 'Blue-hour dusk settles over Bengaluru as warm 2700K interior lighting and pool reflections come alive.'
  }
];

/* --------------------------------------------------------------------------
   Main Three.js Scene Factory
   -------------------------------------------------------------------------- */
export function initBuildHouse3D(canvas, callbacks = {}) {
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'high-performance' });
  } catch (err) {
    console.warn('WebGL unavailable:', err);
    return null;
  }

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;

  const scene = new THREE.Scene();
  const fog = new THREE.FogExp2(0xe6dfd3, 0.0155);
  scene.fog = fog;
  scene.background = new THREE.Color(0xe6dfd3);

  const camera = new THREE.PerspectiveCamera(40, window.innerWidth / window.innerHeight, 0.2, 180);

  // Subtle PMREM environment reflection for glass & water
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color(0xcfdbe3);
  const envGround = new THREE.Mesh(
    new THREE.PlaneGeometry(40, 40),
    new THREE.MeshBasicMaterial({ color: 0x6f6250 })
  );
  envGround.rotation.x = -Math.PI / 2;
  envGround.position.y = -4;
  envScene.add(envGround);
  const envSun = new THREE.Mesh(
    new THREE.SphereGeometry(3, 12, 12),
    new THREE.MeshBasicMaterial({ color: 0xfff0cc })
  );
  envSun.position.set(14, 12, 10);
  envScene.add(envSun);
  scene.environment = pmrem.fromScene(envScene).texture;
  pmrem.dispose();

  /* ------------------------------------------------------------------------
     Lighting Rig (Day -> Golden Hour -> Twilight)
     ------------------------------------------------------------------------ */
  const hemiLight = new THREE.HemisphereLight(0xf6f0e6, 0x6d5642, 0.72);
  scene.add(hemiLight);

  const sunLight = new THREE.DirectionalLight(0xfff1dc, 2.35);
  sunLight.position.set(18, 24, 14);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(1024, 1024);
  sunLight.shadow.camera.near = 2;
  sunLight.shadow.camera.far = 65;
  const sd = 17;
  sunLight.shadow.camera.left = -sd;
  sunLight.shadow.camera.right = sd;
  sunLight.shadow.camera.top = sd;
  sunLight.shadow.camera.bottom = -sd;
  sunLight.shadow.bias = -0.0005;
  sunLight.shadow.normalBias = 0.025;
  scene.add(sunLight);

  const rimLight = new THREE.DirectionalLight(0xaec5da, 0.55);
  rimLight.position.set(-16, 12, -14);
  scene.add(rimLight);

  // Interior warm architectural lights (turn ON during twilight!)
  const livingPoint = new THREE.PointLight(0xffb45e, 0, 14, 1.5);
  livingPoint.position.set(-2.5, 2.9, -0.5);
  scene.add(livingPoint);

  const upperPoint = new THREE.PointLight(0xffbe70, 0, 13, 1.5);
  upperPoint.position.set(1.8, 5.8, -0.8);
  scene.add(upperPoint);

  const entryPoint = new THREE.PointLight(0xffac52, 0, 10, 1.6);
  entryPoint.position.set(-5.8, 2.8, 3.0);
  scene.add(entryPoint);

  const poolPoint = new THREE.PointLight(0x3ad1d9, 0, 11, 1.5);
  poolPoint.position.set(2.2, 0.3, 4.9);
  scene.add(poolPoint);

  /* ------------------------------------------------------------------------
     Materials & Root House Group
     ------------------------------------------------------------------------ */
  const mat = createMaterialLibrary();
  const root = new THREE.Group();
  scene.add(root);

  // Animated pieces registry
  const parts = [];
  const layerGroups = {
    ground: new THREE.Group(),
    foundation: new THREE.Group(),
    frame: new THREE.Group(),
    level1: new THREE.Group(),
    level2: new THREE.Group(),
    facade: new THREE.Group(),
    roof: new THREE.Group(),
    landscape: new THREE.Group()
  };
  Object.values(layerGroups).forEach((g) => root.add(g));

  // Convenience factory registering a piece with scroll animation window [start, end]
  function addBox(group, w, h, d, x, y, z, material, opts = {}) {
    const geom = new THREE.BoxGeometry(w, h, d);
    const mesh = new THREE.Mesh(geom, material);
    mesh.position.set(x, y, z);
    mesh.castShadow = opts.castShadow !== false;
    mesh.receiveShadow = opts.receiveShadow !== false;
    group.add(mesh);

    if (opts.a !== undefined && opts.b !== undefined) {
      parts.push({
        mesh,
        a: opts.a,
        b: opts.b,
        mode: opts.mode || 'rise', // rise | drop | slideX | slideZ | growY | pop | fade
        basePos: mesh.position.clone(),
        baseScale: mesh.scale.clone(),
        offset: opts.offset ?? 6.5,
        h
      });
    }
    return mesh;
  }

  /* ------------------------------------------------------------------------
     BASE PLOT & STAGE 01: SURVEY GRID & STAKES (0.00 - 0.12)
     ------------------------------------------------------------------------ */
  // Distant terrain skirt so camera never sees a floating edge
  const farGround = new THREE.Mesh(new THREE.CircleGeometry(95, 48), mat.earth);
  farGround.rotation.x = -Math.PI / 2;
  farGround.position.y = -0.34;
  farGround.receiveShadow = true;
  scene.add(farGround);

  // Sculpted architectural lawn plinth
  const plotSlab = new THREE.Mesh(new THREE.BoxGeometry(27, 0.52, 23), mat.earth);
  plotSlab.position.set(0, -0.26, 0.4);
  plotSlab.receiveShadow = true;
  layerGroups.ground.add(plotSlab);

  // Lush lawn overlay (fades/grows cleanly at Stage 07!)
  const lawnMesh = new THREE.Mesh(new THREE.BoxGeometry(26.2, 0.1, 22.2), mat.grass);
  lawnMesh.position.set(0, 0.01, 0.4);
  lawnMesh.receiveShadow = true;
  layerGroups.landscape.add(lawnMesh);
  parts.push({ mesh: lawnMesh, a: 0.78, b: 0.89, mode: 'growY', basePos: lawnMesh.position.clone(), baseScale: lawnMesh.scale.clone(), h: 0.1 });

  // Architectural blueprint grid on bare plot (Stage 01 visible, softly fades by Stage 03)
  const gridHelper = new THREE.GridHelper(22, 22, 0xb85a32, 0x8a7965);
  gridHelper.position.set(0, 0.04, 0.4);
  gridHelper.material.transparent = true;
  gridHelper.material.opacity = 0.65;
  layerGroups.ground.add(gridHelper);

  // Excavation footprint pad
  const digPad = new THREE.Mesh(new THREE.PlaneGeometry(15.2, 12.2), mat.concreteDark);
  digPad.rotation.x = -Math.PI / 2;
  digPad.position.set(-0.3, 0.03, 0.6);
  digPad.receiveShadow = true;
  layerGroups.ground.add(digPad);
  parts.push({ mesh: digPad, a: 0.03, b: 0.13, mode: 'pop', basePos: digPad.position.clone(), baseScale: digPad.scale.clone(), h: 0.02 });

  // Corner survey stakes & string line frame
  const stakesCoords = [
    [-7.6, -5.2], [7.2, -5.2], [7.2, 6.4], [-7.6, 6.4],
    [-7.6, 0.6], [7.2, 0.6]
  ];
  const stakesGroup = new THREE.Group();
  stakesCoords.forEach(([sx, sz], idx) => {
    addBox(stakesGroup, 0.14, 1.05, 0.14, sx, 0.52, sz, mat.stake, {
      a: 0.01 + idx * 0.012,
      b: 0.09 + idx * 0.012,
      mode: 'drop',
      offset: 3.5
    });
  });
  // Perimeter survey tape strings
  const stringMat = new THREE.LineBasicMaterial({ color: 0xe66c32, transparent: true, opacity: 0.9 });
  const stringPts = [
    new THREE.Vector3(-7.6, 0.85, -5.2),
    new THREE.Vector3(7.2, 0.85, -5.2),
    new THREE.Vector3(7.2, 0.85, 6.4),
    new THREE.Vector3(-7.6, 0.85, 6.4),
    new THREE.Vector3(-7.6, 0.85, -5.2)
  ];
  const surveyLine = new THREE.Line(new THREE.BufferGeometry().setFromPoints(stringPts), stringMat);
  stakesGroup.add(surveyLine);
  layerGroups.ground.add(stakesGroup);

  /* ------------------------------------------------------------------------
     STAGE 02: REBAR, FOOTINGS, GRADE BEAMS & PLINTH (0.12 - 0.25)
     ------------------------------------------------------------------------ */
  const colPositions = [
    [-6.2, -3.4], [-1.8, -3.4], [2.6, -3.4], [6.2, -3.4],
    [-6.2, 1.6], [-1.8, 1.6], [2.6, 1.6], [6.2, 1.6]
  ];

  // Isolated Footings + Exposed Rebar Starter Cages
  colPositions.forEach(([cx, cz], i) => {
    const t0 = 0.12 + i * 0.008;
    addBox(layerGroups.foundation, 1.55, 0.42, 1.55, cx, 0.16, cz, mat.concreteDark, {
      a: t0, b: t0 + 0.07, mode: 'growY'
    });
    // 4 vertical steel rebar starter bars per column
    [[-0.14, -0.14], [0.14, -0.14], [-0.14, 0.14], [0.14, 0.14]].forEach(([rx, rz]) => {
      addBox(layerGroups.foundation, 0.04, 1.4, 0.04, cx + rx, 0.78, cz + rz, mat.rebar, {
        a: t0 + 0.02, b: t0 + 0.08, mode: 'growY', castShadow: false
      });
    });
  });

  // Grade Beams connecting footings
  addBox(layerGroups.foundation, 13.4, 0.36, 0.38, 0, 0.28, -3.4, mat.concreteDark, { a: 0.16, b: 0.22, mode: 'pop' });
  addBox(layerGroups.foundation, 13.4, 0.36, 0.38, 0, 0.28, 1.6, mat.concreteDark, { a: 0.17, b: 0.23, mode: 'pop' });
  addBox(layerGroups.foundation, 0.38, 0.36, 5.4, -6.2, 0.28, -0.9, mat.concreteDark, { a: 0.18, b: 0.24, mode: 'pop' });
  addBox(layerGroups.foundation, 0.38, 0.36, 5.4, 6.2, 0.28, -0.9, mat.concreteDark, { a: 0.19, b: 0.25, mode: 'pop' });

  // Main Ground Plinth Slab (under house)
  addBox(layerGroups.foundation, 14.4, 0.42, 7.6, 0, 0.21, -0.9, mat.travertine, { a: 0.19, b: 0.25, mode: 'growY' });
  // Front Terrace Apron & Pool Basin Surround
  addBox(layerGroups.foundation, 14.4, 0.3, 4.2, 0, 0.15, 4.9, mat.travertine, { a: 0.2, b: 0.26, mode: 'growY' });
  // Pool recessed dark tile floor & coping walls
  addBox(layerGroups.foundation, 8.2, 0.18, 3.0, 2.2, 0.23, 4.9, mat.poolTile, { a: 0.21, b: 0.26, mode: 'pop', castShadow: false });
  addBox(layerGroups.foundation, 8.5, 0.22, 0.25, 2.2, 0.31, 6.45, mat.concrete, { a: 0.22, b: 0.27, mode: 'growY' });
  addBox(layerGroups.foundation, 0.25, 0.22, 3.3, 6.35, 0.31, 4.9, mat.concrete, { a: 0.22, b: 0.27, mode: 'growY' });

  /* ------------------------------------------------------------------------
     STAGE 03: STRUCTURAL COLUMNS, LATERITE SPINE & SHEAR CORE (0.25 - 0.40)
     ------------------------------------------------------------------------ */
  colPositions.forEach(([cx, cz], i) => {
    const t0 = 0.25 + i * 0.012;
    addBox(layerGroups.frame, 0.38, 3.3, 0.38, cx, 2.07, cz, mat.concrete, {
      a: t0, b: t0 + 0.075, mode: 'growY'
    });
  });

  // Central RCC Shear / Core wall
  addBox(layerGroups.frame, 0.42, 6.65, 3.2, -1.8, 3.74, -2.0, mat.concrete, { a: 0.27, b: 0.38, mode: 'growY' });
  // Signature Deccan Laterite Ground Feature Wall (left wing)
  addBox(layerGroups.frame, 0.46, 3.35, 5.4, -6.2, 2.09, -0.9, mat.laterite, { a: 0.29, b: 0.38, mode: 'growY' });
  // Rear Structural Spine Wall
  addBox(layerGroups.frame, 12.8, 3.35, 0.38, 0, 2.09, -3.4, mat.concrete, { a: 0.31, b: 0.39, mode: 'growY' });

  // Perimeter Steel Tie Beams dropping into place
  addBox(layerGroups.frame, 13.0, 0.36, 0.36, 0, 3.65, 1.6, mat.steelDark, { a: 0.33, b: 0.4, mode: 'drop', offset: 6.5 });
  addBox(layerGroups.frame, 13.0, 0.36, 0.36, 0, 3.65, -3.4, mat.steelDark, { a: 0.34, b: 0.4, mode: 'drop', offset: 6.5 });

  /* ------------------------------------------------------------------------
     STAGE 04: GROUND LIVING PAVILION, FLOATING STAIR & POOL (0.40 - 0.55)
     ------------------------------------------------------------------------ */
  // Bright interior back plaster wall for warm evening bounce
  addBox(layerGroups.level1, 8.2, 3.15, 0.22, 2.1, 2.0, -3.1, mat.plaster, { a: 0.4, b: 0.47, mode: 'growY' });
  // Right courtyard wing concrete side wall
  addBox(layerGroups.level1, 0.34, 3.25, 3.4, 6.2, 2.05, -1.7, mat.concrete, { a: 0.42, b: 0.49, mode: 'growY' });

  // Minimalist luxury living room furniture
  addBox(layerGroups.level1, 3.6, 0.42, 1.15, 2.1, 0.63, -1.7, mat.linen, { a: 0.45, b: 0.51, mode: 'slideZ', offset: 3.5 });
  addBox(layerGroups.level1, 3.6, 0.44, 0.24, 2.1, 0.96, -2.18, mat.linen, { a: 0.46, b: 0.52, mode: 'slideZ', offset: 3.5 });
  addBox(layerGroups.level1, 1.1, 0.42, 2.2, 3.8, 0.63, -0.75, mat.linen, { a: 0.47, b: 0.53, mode: 'slideX', offset: 3.2 });
  // Travertine coffee table
  addBox(layerGroups.level1, 1.4, 0.3, 0.9, 1.9, 0.57, -0.45, mat.travertine, { a: 0.48, b: 0.54, mode: 'pop' });

  // Floating Burma Teak Staircase (13 cantilevered treads assembling one-by-one!)
  for (let s = 0; s < 13; s++) {
    const sy = 0.68 + s * 0.255;
    const sz = 0.95 - s * 0.31;
    addBox(layerGroups.level1, 1.38, 0.085, 0.34, -0.9, sy, sz, mat.teak, {
      a: 0.41 + s * 0.009,
      b: 0.46 + s * 0.009,
      mode: 'slideX',
      offset: -3.2
    });
  }

  // Interior glowing ceiling light panel (Ground floor)
  const gGlow = addBox(layerGroups.level1, 6.4, 0.08, 2.4, 2.1, 3.46, -0.8, mat.interiorGlow, {
    a: 0.48, b: 0.54, mode: 'pop', castShadow: false
  });
  // Secondary dining glow bar
  addBox(layerGroups.level1, 3.1, 0.08, 2.0, -3.9, 3.46, -0.8, mat.interiorGlow, {
    a: 0.49, b: 0.55, mode: 'pop', castShadow: false
  });

  // Animated Infinity Pool Water Surface
  const waterMesh = new THREE.Mesh(new THREE.PlaneGeometry(8.1, 2.95, 24, 10), mat.water);
  waterMesh.rotation.x = -Math.PI / 2;
  waterMesh.position.set(2.2, 0.36, 4.9);
  waterMesh.receiveShadow = true;
  layerGroups.level1.add(waterMesh);
  parts.push({ mesh: waterMesh, a: 0.48, b: 0.56, mode: 'pop', basePos: waterMesh.position.clone(), baseScale: waterMesh.scale.clone(), h: 0.05 });

  // Stepping stones leading over garden to terrace
  for (let p = 0; p < 5; p++) {
    addBox(layerGroups.level1, 1.35, 0.09, 0.65, -4.6, 0.1, 4.1 + p * 0.95, mat.concrete, {
      a: 0.44 + p * 0.015, b: 0.5 + p * 0.015, mode: 'drop', offset: 2.2
    });
  }

  /* ------------------------------------------------------------------------
     STAGE 05: CANTILEVERED UPPER FLOOR & TEAK SOFFIT (0.55 - 0.70)
     ------------------------------------------------------------------------ */
  // Signature Cantilevered Level 2 Concrete Slab (dramatically overhangs left + front!)
  addBox(layerGroups.level2, 16.0, 0.46, 8.8, -0.45, 3.92, -0.45, mat.concrete, {
    a: 0.55, b: 0.64, mode: 'drop', offset: 8.5
  });
  // Warm Burma teak ceiling soffit underneath the cantilever overhang
  addBox(layerGroups.level2, 15.6, 0.08, 2.2, -0.45, 3.66, 2.7, mat.teak, {
    a: 0.59, b: 0.65, mode: 'drop', offset: 7.2, castShadow: false
  });

  // Upper Floor Suite Structural Walls (creates sculptural L-shaped massing)
  addBox(layerGroups.level2, 9.6, 2.95, 0.36, 2.2, 5.62, -3.55, mat.concrete, { a: 0.61, b: 0.68, mode: 'growY' });
  addBox(layerGroups.level2, 0.36, 2.95, 5.9, 6.85, 5.62, -0.75, mat.laterite, { a: 0.62, b: 0.69, mode: 'growY' });
  addBox(layerGroups.level2, 0.36, 2.95, 4.6, -2.55, 5.62, -1.25, mat.concrete, { a: 0.63, b: 0.69, mode: 'growY' });
  // Left recessed bedroom wing concrete framing
  addBox(layerGroups.level2, 5.6, 2.95, 0.36, -5.4, 5.62, -3.55, mat.plaster, { a: 0.63, b: 0.7, mode: 'growY' });
  addBox(layerGroups.level2, 0.38, 2.95, 5.2, -8.0, 5.62, -1.0, mat.concrete, { a: 0.64, b: 0.7, mode: 'growY' });

  // Upper floor glowing interior ceiling planes
  addBox(layerGroups.level2, 7.2, 0.08, 3.6, 2.2, 6.96, -1.1, mat.interiorGlow, {
    a: 0.65, b: 0.71, mode: 'pop', castShadow: false
  });
  addBox(layerGroups.level2, 4.2, 0.08, 2.8, -5.3, 6.96, -1.3, mat.interiorGlow, {
    a: 0.66, b: 0.71, mode: 'pop', castShadow: false
  });

  // Frameless Glass Balcony Balustrade
  addBox(layerGroups.level2, 9.2, 1.05, 0.06, 2.1, 4.68, 3.72, mat.glass, { a: 0.66, b: 0.71, mode: 'growY', castShadow: false });
  addBox(layerGroups.level2, 9.2, 0.06, 0.08, 2.1, 5.2, 3.72, mat.steelDark, { a: 0.67, b: 0.72, mode: 'drop', offset: 2.0 });

  /* ------------------------------------------------------------------------
     STAGE 06: BRONZE GLAZING, MULLIONS & BURMA TEAK LOUVERS (0.70 - 0.82)
     ------------------------------------------------------------------------ */
  // Ground floor sliding glass wall & slimline bronze mullions
  addBox(layerGroups.facade, 11.8, 3.16, 0.08, 0.1, 1.98, 1.48, mat.glass, {
    a: 0.7, b: 0.76, mode: 'slideX', offset: 6.0, castShadow: false
  });
  [-5.8, -3.4, -1.0, 1.4, 3.8, 6.0].forEach((mx, i) => {
    addBox(layerGroups.facade, 0.08, 3.18, 0.14, mx, 1.99, 1.48, mat.steelDark, {
      a: 0.71 + i * 0.008, b: 0.76 + i * 0.008, mode: 'drop', offset: 3.8
    });
  });

  // Upper floor expansive glass curtain wall
  addBox(layerGroups.facade, 9.2, 2.88, 0.08, 2.15, 5.58, 2.02, mat.glass, {
    a: 0.72, b: 0.78, mode: 'slideX', offset: -6.0, castShadow: false
  });
  [-2.4, -0.1, 2.15, 4.4, 6.7].forEach((mx, i) => {
    addBox(layerGroups.facade, 0.08, 2.9, 0.14, mx, 5.58, 2.02, mat.steelDark, {
      a: 0.73 + i * 0.008, b: 0.78 + i * 0.008, mode: 'drop', offset: 3.2
    });
  });

  // Signature Vertical Burma Teak Privacy Louver Screen (16 cascading slats!)
  for (let l = 0; l < 16; l++) {
    const lx = -7.65 + l * 0.31;
    addBox(layerGroups.facade, 0.11, 2.96, 0.24, lx, 5.62, 1.72, mat.teak, {
      a: 0.73 + l * 0.0045,
      b: 0.79 + l * 0.0045,
      mode: 'drop',
      offset: 4.8
    });
  }

  // Sculptural Low Deccan Laterite Front Boundary Wall & Timber Gate
  addBox(layerGroups.landscape, 7.6, 1.15, 0.36, -7.8, 0.57, 9.2, mat.laterite, { a: 0.76, b: 0.82, mode: 'growY' });
  addBox(layerGroups.landscape, 9.4, 1.15, 0.36, 6.9, 0.57, 9.2, mat.laterite, { a: 0.77, b: 0.82, mode: 'growY' });
  addBox(layerGroups.landscape, 5.8, 1.25, 0.14, -0.9, 0.63, 9.2, mat.teak, { a: 0.78, b: 0.83, mode: 'slideX', offset: -4.2 });

  /* ------------------------------------------------------------------------
     STAGE 07: ROOF CANOPY, SKYLIGHT, SOLAR & LANDSCAPING (0.82 - 0.92)
     ------------------------------------------------------------------------ */
  // Main cantilevered roof slab (deep eaves framing the villa)
  addBox(layerGroups.roof, 18.2, 0.44, 9.4, -0.6, 7.28, -0.35, mat.concrete, {
    a: 0.82, b: 0.89, mode: 'drop', offset: 7.5
  });
  // Warm Burma teak roof underside soffit
  addBox(layerGroups.roof, 17.8, 0.08, 9.0, -0.6, 7.03, -0.35, mat.teak, {
    a: 0.83, b: 0.89, mode: 'drop', offset: 7.0, castShadow: false
  });
  // Subtle dark steel fascia rim
  addBox(layerGroups.roof, 18.28, 0.14, 9.48, -0.6, 7.46, -0.35, mat.steelDark, {
    a: 0.85, b: 0.9, mode: 'drop', offset: 5.5
  });

  // Architectural Rooftop Pergola Ribs over Terrace Wing
  for (let r = 0; r < 8; r++) {
    addBox(layerGroups.roof, 0.14, 0.22, 4.6, -7.8 + r * 0.72, 7.62, 1.9, mat.teak, {
      a: 0.86 + r * 0.004, b: 0.91 + r * 0.004, mode: 'drop', offset: 3.6
    });
  }

  // Recessed Skylight Aperture
  addBox(layerGroups.roof, 4.4, 0.24, 2.5, -0.8, 7.58, -1.5, mat.steelDark, { a: 0.85, b: 0.9, mode: 'pop' });
  addBox(layerGroups.roof, 4.1, 0.08, 2.2, -0.8, 7.72, -1.5, mat.glass, { a: 0.86, b: 0.91, mode: 'pop', castShadow: false });

  // Tilted Solar Panel Array
  for (let s = 0; s < 4; s++) {
    const panel = addBox(layerGroups.roof, 1.55, 0.06, 2.3, 1.8 + s * 1.75, 7.82, -1.6, mat.solar, {
      a: 0.87 + s * 0.008, b: 0.92 + s * 0.008, mode: 'drop', offset: 3.0
    });
    panel.rotation.x = 0.22;
  }

  // Native Bengaluru Tropical Trees (Stylized architectural foliage clusters)
  const treeMeshes = [];
  function createTree(x, z, scale = 1, aStart = 0.84) {
    const tree = new THREE.Group();
    tree.position.set(x, 0, z);

    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.16 * scale, 0.26 * scale, 2.7 * scale, 7), mat.trunk);
    trunk.position.y = 1.35 * scale;
    trunk.castShadow = true;
    tree.add(trunk);

    const puffs = [
      [0, 3.2, 0, 1.55, mat.foliage1],
      [-0.85, 2.9, 0.5, 1.05, mat.foliage2],
      [0.9, 3.0, -0.4, 1.15, mat.foliage1],
      [0.2, 3.85, 0.4, 1.0, mat.foliage2]
    ];
    puffs.forEach(([px, py, pz, r, fmat]) => {
      const puff = new THREE.Mesh(new THREE.IcosahedronGeometry(r * scale, 1), fmat);
      puff.position.set(px * scale, py * scale, pz * scale);
      puff.scale.y = 0.72;
      puff.castShadow = true;
      puff.receiveShadow = true;
      tree.add(puff);
    });

    layerGroups.landscape.add(tree);
    treeMeshes.push(tree);
    parts.push({
      mesh: tree,
      a: aStart,
      b: Math.min(0.95, aStart + 0.08),
      mode: 'pop',
      basePos: tree.position.clone(),
      baseScale: tree.scale.clone(),
      h: 4 * scale
    });
  }

  createTree(-9.8, 3.4, 1.38, 0.83);
  createTree(-9.4, -4.6, 1.15, 0.85);
  createTree(9.6, -2.8, 1.32, 0.86);
  createTree(9.4, 5.2, 0.96, 0.88);
  createTree(-1.8, -7.2, 1.25, 0.87);

  // Subtle low architectural shrub planters flanking the pool
  [[-6.8, 4.9], [-6.8, 6.2], [7.6, 4.1], [7.6, 5.5], [7.6, 6.8]].forEach(([bx, bz], i) => {
    const bush = new THREE.Mesh(new THREE.IcosahedronGeometry(0.58 + (i % 2) * 0.14, 1), i % 2 === 0 ? mat.foliage1 : mat.foliage2);
    bush.position.set(bx, 0.48, bz);
    bush.scale.y = 0.75;
    bush.castShadow = true;
    layerGroups.landscape.add(bush);
    parts.push({ mesh: bush, a: 0.85 + i * 0.01, b: 0.92 + i * 0.01, mode: 'pop', basePos: bush.position.clone(), baseScale: bush.scale.clone(), h: 0.7 });
  });

  // Subtle Garden Bollard Warm Lights (glow at twilight!)
  [-3.8, -5.4].forEach((lx) => {
    addBox(layerGroups.landscape, 0.12, 0.55, 0.12, lx, 0.34, 7.9, mat.steelDark, { a: 0.88, b: 0.93, mode: 'growY' });
    addBox(layerGroups.landscape, 0.14, 0.1, 0.14, lx, 0.58, 7.9, mat.interiorGlow, { a: 0.88, b: 0.93, mode: 'pop', castShadow: false });
  });

  /* ------------------------------------------------------------------------
     Camera Choreography Keyframes (Smooth Cinematic Drone Orbit)
     ------------------------------------------------------------------------ */
  const camKeyframes = [
    { p: 0.0, pos: [21, 14.5, 22], look: [0, 0.5, 0.4] },     // Wide establishing bare plot
    { p: 0.16, pos: [17, 7.8, 17], look: [0, 0.6, 0.8] },     // Low inspection of footings/rebar
    { p: 0.32, pos: [-16, 6.2, 16.5], look: [0, 2.2, -0.4] }, // Low hero sweep rising columns
    { p: 0.48, pos: [13.5, 4.4, 15.5], look: [0.5, 2.0, 0.5] }, // Courtyard pavilion & stair view
    { p: 0.64, pos: [-15.5, 8.8, 18], look: [-0.4, 3.8, 0] }, // Iconic cantilever 3/4 view
    { p: 0.78, pos: [15.5, 6.8, 17.5], look: [-0.5, 3.8, 0.4] }, // Glass & cascading teak louvers
    { p: 0.9, pos: [18.5, 10.6, 21.5], look: [0, 3.6, 0.4] }, // Roof, solar & trees pull-back
    { p: 1.0, pos: [14.8, 5.4, 19.5], look: [0, 3.2, 0.6] }   // Dramatic twilight Architectural Digest shot
  ];

  function sampleCamera(progress) {
    let k0 = camKeyframes[0];
    let k1 = camKeyframes[camKeyframes.length - 1];
    for (let i = 0; i < camKeyframes.length - 1; i++) {
      if (progress >= camKeyframes[i].p && progress <= camKeyframes[i + 1].p) {
        k0 = camKeyframes[i];
        k1 = camKeyframes[i + 1];
        break;
      }
    }
    const localT = easeInOutCubic(range(progress, k0.p, k1.p));
    return {
      pos: new THREE.Vector3(
        lerp(k0.pos[0], k1.pos[0], localT),
        lerp(k0.pos[1], k1.pos[1], localT),
        lerp(k0.pos[2], k1.pos[2], localT)
      ),
      look: new THREE.Vector3(
        lerp(k0.look[0], k1.look[0], localT),
        lerp(k0.look[1], k1.look[1], localT),
        lerp(k0.look[2], k1.look[2], localT)
      )
    };
  }

  /* ------------------------------------------------------------------------
     Dynamic Atmosphere Presets (Day / Golden Hour / Twilight / Auto Scroll)
     ------------------------------------------------------------------------ */
  const LIGHT_PRESETS = {
    day: {
      sky: new THREE.Color(0xe6dfd3),
      sunColor: new THREE.Color(0xfff4e0),
      sunPos: new THREE.Vector3(18, 25, 14),
      sunInt: 2.35,
      hemiSky: new THREE.Color(0xf8f3eb),
      hemiInt: 0.78,
      glow: 0.0,
      exposure: 1.06
    },
    golden: {
      sky: new THREE.Color(0xdfb895),
      sunColor: new THREE.Color(0xffb470),
      sunPos: new THREE.Vector3(-22, 9.5, 12),
      sunInt: 2.65,
      hemiSky: new THREE.Color(0xffd2a8),
      hemiInt: 0.56,
      glow: 0.55,
      exposure: 1.04
    },
    twilight: {
      sky: new THREE.Color(0x161f2e),
      sunColor: new THREE.Color(0x6b8ab8),
      sunPos: new THREE.Vector3(-18, 12, -16),
      sunInt: 0.65,
      hemiSky: new THREE.Color(0x283a55),
      hemiInt: 0.42,
      glow: 2.45,
      exposure: 1.18
    }
  };

  /* ------------------------------------------------------------------------
     Interactive State
     ------------------------------------------------------------------------ */
  let targetScrollProgress = 0;
  let currentScrollProgress = 0;
  let lightOverride = 'auto'; // 'auto' | 'day' | 'golden' | 'twilight'
  let explodeTarget = 0;
  let explodeCurrent = 0;
  let orbitMode = false;
  let orbitYaw = 0.72;
  let orbitPitch = 0.34;
  let orbitDist = 25;
  let isDragging = false;
  let lastPtrX = 0;
  let lastPtrY = 0;
  let pointerParallaxX = 0;
  let pointerParallaxY = 0;
  let activeStageIdx = -1;

  // Pointer dragging for 360° Free Orbit Mode
  canvas.addEventListener('pointerdown', (e) => {
    if (!orbitMode) return;
    isDragging = true;
    lastPtrX = e.clientX;
    lastPtrY = e.clientY;
    canvas.setPointerCapture(e.pointerId);
  });

  window.addEventListener('pointermove', (e) => {
    pointerParallaxX = (e.clientX / window.innerWidth - 0.5) * 2;
    pointerParallaxY = (e.clientY / window.innerHeight - 0.5) * 2;

    if (!orbitMode || !isDragging) return;
    const dx = e.clientX - lastPtrX;
    const dy = e.clientY - lastPtrY;
    lastPtrX = e.clientX;
    lastPtrY = e.clientY;
    orbitYaw -= dx * 0.0075;
    orbitPitch = clamp(orbitPitch + dy * 0.006, 0.1, 1.15);
    wake(6);
  });

  window.addEventListener('pointerup', () => {
    isDragging = false;
  });

  canvas.addEventListener('wheel', (e) => {
    if (!orbitMode) return;
    e.preventDefault();
    orbitDist = clamp(orbitDist + e.deltaY * 0.015, 11, 38);
    wake(8);
  }, { passive: false });

  let stageVisible = true;
  let dirtyFrames = 18;
  let lastIdleFrame = 0;
  let isSoftwareGL = false;
  try {
    const gl = renderer.getContext();
    const dbg = gl.getExtension('WEBGL_debug_renderer_info');
    if (dbg) {
      const rname = String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) || '');
      isSoftwareGL = /swiftshader|llvmpipe|software/i.test(rname);
    }
  } catch (_) {}

  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.needsUpdate = true;

  function wake(frames = 22) {
    dirtyFrames = Math.max(dirtyFrames, frames);
  }

  function resize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
    wake(6);
  }
  window.addEventListener('resize', resize, { passive: true });

  /* ------------------------------------------------------------------------
     Render Loop (Smart On-Demand + Offscreen Pause)
     ------------------------------------------------------------------------ */
  const clock = new THREE.Clock();
  const baseWaterPos = waterMesh.geometry.attributes.position.array.slice();
  const tempSky = new THREE.Color();
  const tempSunC = new THREE.Color();
  const tempHemiC = new THREE.Color();
  const tempSunP = new THREE.Vector3();
  const tempCamPos = new THREE.Vector3();
  const tempLook = new THREE.Vector3();

  function animate(now = 0) {
    requestAnimationFrame(animate);
    if (!stageVisible) return;

    const pDelta = Math.abs(targetScrollProgress - currentScrollProgress);
    const eDelta = Math.abs(explodeTarget - explodeCurrent);
    const isTransitioning = pDelta > 0.0008 || eDelta > 0.002 || isDragging || dirtyFrames > 0;

    // When completely idle on real GPUs, animate gentle breeze/water at ~12fps.
    // On software WebGL (SwiftShader), stay completely idle so UI/compositor stays instant.
    if (!isTransitioning) {
      if (isSoftwareGL) return;
      if (now - lastIdleFrame < 90) return;
      lastIdleFrame = now;
    } else if (dirtyFrames > 0) {
      dirtyFrames -= 1;
    }

    const t = clock.getElapsedTime();
    const lerpRate = isSoftwareGL ? 0.35 : 0.14;

    const prevP = currentScrollProgress;
    const prevE = explodeCurrent;
    currentScrollProgress = lerp(currentScrollProgress, targetScrollProgress, lerpRate);
    explodeCurrent = lerp(explodeCurrent, explodeTarget, lerpRate);
    if (Math.abs(targetScrollProgress - currentScrollProgress) < 0.0008) {
      currentScrollProgress = targetScrollProgress;
    }
    if (Math.abs(explodeTarget - explodeCurrent) < 0.002) {
      explodeCurrent = explodeTarget;
    }
    const p = currentScrollProgress;
    const geometryChanged = Math.abs(p - prevP) > 0.0004 || Math.abs(explodeCurrent - prevE) > 0.001;

    // 1. Update every architectural piece transform
    for (let i = 0; i < parts.length; i++) {
      const part = parts[i];
      const raw = range(p, part.a, part.b);

      if (raw <= 0.001) {
        part.mesh.visible = false;
        continue;
      }
      part.mesh.visible = true;

      const e = part.mode === 'drop' ? easeOutBack(raw) : easeOutCubic(raw);
      part.mesh.position.copy(part.basePos);
      part.mesh.scale.copy(part.baseScale);

      if (part.mode === 'growY') {
        const s = Math.max(0.01, e);
        part.mesh.scale.y = part.baseScale.y * s;
        part.mesh.position.y = part.basePos.y - (part.h * (1 - s)) * 0.5;
      } else if (part.mode === 'drop') {
        part.mesh.position.y = part.basePos.y + (1 - e) * part.offset;
      } else if (part.mode === 'rise') {
        part.mesh.position.y = part.basePos.y - (1 - e) * part.offset;
      } else if (part.mode === 'slideX') {
        part.mesh.position.x = part.basePos.x + (1 - e) * part.offset;
      } else if (part.mode === 'slideZ') {
        part.mesh.position.z = part.basePos.z + (1 - e) * part.offset;
      } else if (part.mode === 'pop') {
        const s = Math.max(0.01, easeOutBack(raw));
        part.mesh.scale.set(part.baseScale.x * s, part.baseScale.y * s, part.baseScale.z * s);
      }
    }

    // Fade out blueprint survey grid once foundation pours
    const gridFade = 1 - range(p, 0.24, 0.42);
    gridHelper.visible = gridFade > 0.02;
    gridHelper.material.opacity = gridFade * 0.58;
    surveyLine.visible = gridFade > 0.02;

    // 2. Vertical Layer Explode Mode (tight clean spacing so full villa stays framed!)
    layerGroups.foundation.position.y = 0;
    layerGroups.frame.position.y = explodeCurrent * 1.9;
    layerGroups.level1.position.y = explodeCurrent * 2.1;
    layerGroups.level2.position.y = explodeCurrent * 4.4;
    layerGroups.facade.position.y = explodeCurrent * 4.6;
    layerGroups.roof.position.y = explodeCurrent * 6.8;

    // 3. Gentle animated shimmering water & tree breeze
    if (waterMesh.visible && !isSoftwareGL) {
      const posAttr = waterMesh.geometry.attributes.position;
      for (let i = 0; i < posAttr.count; i++) {
        const bx = baseWaterPos[i * 3];
        const by = baseWaterPos[i * 3 + 1];
        posAttr.array[i * 3 + 2] = Math.sin(bx * 1.4 + t * 2.1) * 0.022 + Math.cos(by * 1.8 + t * 1.6) * 0.016;
      }
      posAttr.needsUpdate = true;
    }

    if (!isSoftwareGL) {
      treeMeshes.forEach((tr, i) => {
        if (tr.visible) {
          tr.rotation.z = Math.sin(t * 1.1 + i * 1.7) * 0.016;
        }
      });
    }

    // 4. Lighting Atmosphere Transition (Day -> Golden Hour -> Twilight)
    let presetA = LIGHT_PRESETS.day;
    let presetB = LIGHT_PRESETS.day;
    let blend = 0;

    if (lightOverride === 'day') {
      presetA = presetB = LIGHT_PRESETS.day;
    } else if (lightOverride === 'golden') {
      presetA = presetB = LIGHT_PRESETS.golden;
    } else if (lightOverride === 'twilight') {
      presetA = presetB = LIGHT_PRESETS.twilight;
    } else {
      if (p < 0.68) {
        presetA = presetB = LIGHT_PRESETS.day;
      } else if (p < 0.86) {
        presetA = LIGHT_PRESETS.day;
        presetB = LIGHT_PRESETS.golden;
        blend = easeInOutCubic(range(p, 0.68, 0.86));
      } else {
        presetA = LIGHT_PRESETS.golden;
        presetB = LIGHT_PRESETS.twilight;
        blend = easeInOutCubic(range(p, 0.86, 0.99));
      }
    }

    tempSky.copy(presetA.sky).lerp(presetB.sky, blend);
    tempSunC.copy(presetA.sunColor).lerp(presetB.sunColor, blend);
    tempHemiC.copy(presetA.hemiSky).lerp(presetB.hemiSky, blend);
    tempSunP.copy(presetA.sunPos).lerp(presetB.sunPos, blend);
    const glowFactor = lerp(presetA.glow, presetB.glow, blend);

    const lightBlend = isSoftwareGL ? 0.55 : 0.14;
    const sunMoved = sunLight.position.distanceToSquared(tempSunP) > 0.08;
    scene.background.lerp(tempSky, lightBlend);
    fog.color.copy(scene.background);
    sunLight.color.lerp(tempSunC, lightBlend);
    sunLight.position.lerp(tempSunP, lightBlend);
    sunLight.intensity = lerp(sunLight.intensity, lerp(presetA.sunInt, presetB.sunInt, blend), lightBlend);
    hemiLight.color.lerp(tempHemiC, lightBlend);
    hemiLight.intensity = lerp(hemiLight.intensity, lerp(presetA.hemiInt, presetB.hemiInt, blend), lightBlend);
    renderer.toneMappingExposure = lerp(renderer.toneMappingExposure, lerp(presetA.exposure, presetB.exposure, blend), lightBlend);

    // Warm interior lights glow cleanly at twilight!
    mat.interiorGlow.emissiveIntensity = lerp(mat.interiorGlow.emissiveIntensity, glowFactor, lightBlend);
    livingPoint.intensity = lerp(livingPoint.intensity, glowFactor * 14, lightBlend);
    upperPoint.intensity = lerp(upperPoint.intensity, glowFactor * 12, lightBlend);
    entryPoint.intensity = lerp(entryPoint.intensity, glowFactor * 9, lightBlend);
    poolPoint.intensity = lerp(poolPoint.intensity, glowFactor * 5.2, lightBlend);
    mat.water.emissiveIntensity = lerp(mat.water.emissiveIntensity, 0.25 + glowFactor * 0.4, lightBlend);

    // Only recompute shadow map when building geometry or sun position actually changes
    if (geometryChanged || sunMoved) {
      renderer.shadowMap.needsUpdate = true;
    }

    // 5. Camera Position (Scroll Choreography vs Interactive Free Orbit)
    const camRate = isSoftwareGL ? 0.35 : 0.14;
    if (orbitMode) {
      const lookY = 2.8 + explodeCurrent * 2.8;
      tempCamPos.set(
        Math.sin(orbitYaw) * Math.cos(orbitPitch) * orbitDist,
        Math.sin(orbitPitch) * orbitDist + 1.4,
        Math.cos(orbitYaw) * Math.cos(orbitPitch) * orbitDist
      );
      camera.position.lerp(tempCamPos, camRate);
      camera.lookAt(0, lookY, 0.3);
    } else {
      const kf = sampleCamera(p);
      kf.pos.x += pointerParallaxX * 1.05 + explodeCurrent * 3.8;
      kf.pos.y += -pointerParallaxY * 0.45 + explodeCurrent * 4.2;
      kf.pos.z += explodeCurrent * 8.5;
      tempLook.copy(kf.look);
      tempLook.y += explodeCurrent * 3.4;
      camera.position.lerp(kf.pos, camRate);
      camera.lookAt(tempLook);
    }

    // Notify UI of active stage change
    let idx = 0;
    for (let i = 0; i < BUILD_STAGES.length; i++) {
      if (p >= BUILD_STAGES[i].range[0]) idx = i;
    }
    if (idx !== activeStageIdx) {
      activeStageIdx = idx;
      if (typeof callbacks.onStageChange === 'function') {
        callbacks.onStageChange(idx, BUILD_STAGES[idx], p);
      }
    }
    if (typeof callbacks.onProgress === 'function') {
      callbacks.onProgress(p, glowFactor > 1.2 || lightOverride === 'twilight');
    }

    renderer.render(scene, camera);
  }

  animate();

  return {
    setScrollProgress(p) {
      targetScrollProgress = clamp(p, 0, 1);
      wake(18);
    },
    setLightMode(mode) {
      lightOverride = mode;
      renderer.shadowMap.needsUpdate = true;
      wake(26);
    },
    setExplode(enabled) {
      explodeTarget = enabled ? 1 : 0;
      renderer.shadowMap.needsUpdate = true;
      wake(26);
    },
    setVisible(visible) {
      stageVisible = visible;
      if (visible) wake(6);
    },
    setOrbitMode(enabled) {
      orbitMode = enabled;
      canvas.style.cursor = enabled ? 'grab' : 'default';
      if (enabled) {
        const v = camera.position;
        orbitDist = clamp(v.length(), 14, 34);
        orbitYaw = Math.atan2(v.x, v.z);
        orbitPitch = clamp(Math.asin(v.y / orbitDist), 0.18, 0.95);
      }
      wake(18);
    }
  };
}
