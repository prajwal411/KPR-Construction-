/* ==========================================================================
   KPR Constructions — Cinematic Realistic 3D Home Construction Engine v2
   Features:
   - Custom GLSL atmospheric sky dome (Morning → Noon → Golden Sunset → Starry Twilight)
   - Drifting cloud deck, glowing sun/moon disc, twinkling stars & circling birds
   - Animated Tower Crane that rotates, swings & lowers steel/slabs as you scroll
   - Temporary tubular scaffolding during construction that retracts cleanly before handover
   - Multi-material PBR maps (color + bump + roughness) for concrete, teak, laterite, stone
   - Detailed interior rooms (sofa + pillows, rug, dining set, kitchen island, pendant lights,
     upper bedroom suite with warm headboard, sheer curtains, recessed soffit LED downlights)
   - Infinity pool with animated caustic shimmer, sun loungers, pergola, carport & sculpted car
   - Organic multi-branch Bengaluru rain trees, curved palms, lush shrubs & distant horizon hills
   - Golden construction dust motes transitioning into subtle twilight bokeh/fireflies
   - Smart GPU-aware performance (hardware 60fps + offscreen pause + software-GL fallback)
   ========================================================================== */

import * as THREE from './vendor/three.module.js';

const clamp = (v, min = 0, max = 1) => Math.min(max, Math.max(min, v));
const lerp = (a, b, t) => a + (b - a) * t;
const range = (p, a, b) => clamp((p - a) / (b - a), 0, 1);
const easeOutCubic = (t) => 1 - Math.pow(1 - t, 3);
const easeInOutCubic = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const easeOutBack = (t) => {
  const c1 = 1.08;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
};

/* --------------------------------------------------------------------------
   Procedural PBR Texture Generator (Albedo + Bump Maps)
   -------------------------------------------------------------------------- */
function makeTex(w, h, draw, rx = 1, ry = 1, srgb = true) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(rx, ry);
  t.anisotropy = 4;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function createMaterials() {
  // Board-formed concrete albedo + bump
  const concreteMap = makeTex(512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#c9c2b6';
    ctx.fillRect(0, 0, w, h);
    const bh = 32;
    for (let y = 0; y < h; y += bh) {
      const base = 190 + Math.floor(Math.sin(y * 0.43) * 8 + (Math.random() - 0.5) * 14);
      ctx.fillStyle = `rgb(${base},${base - 6},${base - 14})`;
      ctx.fillRect(0, y, w, bh - 1);
      ctx.fillStyle = 'rgba(58,52,46,0.22)';
      ctx.fillRect(0, y + bh - 1, w, 1.5);
      // Wood formwork imprint streaks
      for (let i = 0; i < 65; i++) {
        ctx.fillStyle = `rgba(75,68,60,${Math.random() * 0.055})`;
        ctx.fillRect(Math.random() * w, y + Math.random() * bh, 14 + Math.random() * 68, 1.5);
      }
      // Subtle vertical joint
      if ((y / bh) % 2 === 0) {
        ctx.fillStyle = 'rgba(55,50,45,0.12)';
        ctx.fillRect(256, y, 2, bh);
      }
    }
    // Tie-rod cones with soft bevel ring
    for (let y = 16; y < h; y += 64) {
      for (let x = 48; x < w; x += 128) {
        ctx.fillStyle = 'rgba(255,250,240,0.18)';
        ctx.beginPath(); ctx.arc(x + 1, y + 1, 3.6, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = 'rgba(54,48,42,0.48)';
        ctx.beginPath(); ctx.arc(x, y, 2.5, 0, Math.PI * 2); ctx.fill();
      }
    }
  }, 2, 2, true);

  const concreteBump = makeTex(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 16) {
      ctx.fillStyle = `rgb(${120 + Math.floor(Math.random() * 18)},128,128)`;
      ctx.fillRect(0, y, w, 15);
      ctx.fillStyle = '#404040';
      ctx.fillRect(0, y + 15, w, 1);
    }
    for (let i = 0; i < 1600; i++) {
      const v = 100 + Math.floor(Math.random() * 55);
      ctx.fillStyle = `rgb(${v},${v},${v})`;
      ctx.fillRect(Math.random() * w, Math.random() * h, 2, 2);
    }
  }, 2, 2, false);

  // Dark RCC footing concrete
  const footingMap = makeTex(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#6c665f';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 2400; i++) {
      const v = 88 + Math.floor(Math.random() * 38);
      ctx.fillStyle = `rgb(${v},${v - 4},${v - 8})`;
      ctx.fillRect(Math.random() * w, Math.random() * h, 3, 2);
    }
  }, 3, 3, true);

  // Rich Burma Teak planks albedo + bump
  const teakMap = makeTex(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#8c4e29';
    ctx.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 2) {
      const wave = Math.sin(x * 0.19) * 14 + Math.cos(x * 0.05) * 9 + (Math.random() - 0.5) * 16;
      const r = clamp(144 + wave, 96, 178);
      const g = clamp(82 + wave * 0.62, 48, 112);
      const b = clamp(42 + wave * 0.36, 22, 62);
      ctx.fillStyle = `rgb(${r},${g},${b})`;
      ctx.fillRect(x, 0, 2, h);
    }
    ctx.fillStyle = 'rgba(34,14,6,0.52)';
    for (let x = 0; x < w; x += 32) ctx.fillRect(x, 0, 1.5, h);
  }, 2, 1, true);

  const teakBump = makeTex(128, 128, (ctx, w, h) => {
    ctx.fillStyle = '#888';
    ctx.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 16) {
      ctx.fillStyle = '#2a2a2a';
      ctx.fillRect(x, 0, 1, h);
    }
  }, 2, 1, false);

  // Hand-dressed Deccan Laterite Stone albedo + bump
  const lateriteMap = makeTex(512, 256, (ctx, w, h) => {
    ctx.fillStyle = '#5e2c1b';
    ctx.fillRect(0, 0, w, h);
    const rows = 6;
    const rh = h / rows;
    const bw = 96;
    for (let r = 0; r < rows; r++) {
      const off = r % 2 === 0 ? 0 : bw / 2;
      for (let x = -bw; x < w + bw; x += bw) {
        const s = (Math.random() - 0.5) * 28;
        ctx.fillStyle = `rgb(${Math.floor(158 + s)},${Math.floor(78 + s * 0.52)},${Math.floor(46 + s * 0.34)})`;
        ctx.fillRect(x + off + 2.5, r * rh + 2.5, bw - 5, rh - 5);
        for (let p = 0; p < 22; p++) {
          ctx.fillStyle = `rgba(48,18,8,${0.14 + Math.random() * 0.2})`;
          ctx.beginPath();
          ctx.arc(x + off + 7 + Math.random() * (bw - 14), r * rh + 7 + Math.random() * (rh - 14), 0.9 + Math.random() * 2.1, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
  }, 2, 1, true);

  const lateriteBump = makeTex(256, 128, (ctx, w, h) => {
    ctx.fillStyle = '#303030';
    ctx.fillRect(0, 0, w, h);
    const rows = 6;
    const rh = h / rows;
    const bw = 48;
    for (let r = 0; r < rows; r++) {
      const off = r % 2 === 0 ? 0 : bw / 2;
      for (let x = -bw; x < w + bw; x += bw) {
        ctx.fillStyle = '#c8c8c8';
        ctx.fillRect(x + off + 2, r * rh + 2, bw - 4, rh - 4);
      }
    }
  }, 2, 1, false);

  // Honed Travertine Paving
  const travertineMap = makeTex(512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#e3dbcd';
    ctx.fillRect(0, 0, w, h);
    const tile = 128;
    for (let y = 0; y < h; y += tile) {
      for (let x = 0; x < w; x += tile) {
        const s = (Math.random() - 0.5) * 11;
        ctx.fillStyle = `rgb(${224 + s},${215 + s},${199 + s})`;
        ctx.fillRect(x + 1.5, y + 1.5, tile - 3, tile - 3);
        ctx.fillStyle = 'rgba(130,118,98,0.09)';
        for (let k = 0; k < 28; k++) {
          ctx.fillRect(x + Math.random() * tile, y + Math.random() * tile, 14 + Math.random() * 28, 1.5);
        }
      }
    }
  }, 4, 3, true);

  // Lush Grass & Deccan Red Earth
  const grassMap = makeTex(512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#4e663d';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 8500; i++) {
      const g = 86 + Math.floor(Math.random() * 44);
      const r = 62 + Math.floor(Math.random() * 28);
      ctx.fillStyle = `rgba(${r},${g},${48 + Math.floor(Math.random() * 26)},0.68)`;
      ctx.fillRect(Math.random() * w, Math.random() * h, 2, 4);
    }
  }, 8, 8, true);

  const earthMap = makeTex(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#734b34';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 3600; i++) {
      const v = (Math.random() - 0.5) * 32;
      ctx.fillStyle = `rgba(${118 + v},${74 + v * 0.6},${48 + v * 0.4},0.72)`;
      ctx.fillRect(Math.random() * w, Math.random() * h, 4, 3);
    }
  }, 8, 8, true);

  // Pool ceramic mosaic + animated caustics
  const poolTileMap = makeTex(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#154e56';
    ctx.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 16) {
      for (let x = 0; x < w; x += 16) {
        const s = (Math.random() - 0.5) * 20;
        ctx.fillStyle = `rgb(${18 + s * 0.4},${76 + s},${88 + s})`;
        ctx.fillRect(x + 1, y + 1, 14, 14);
      }
    }
  }, 4, 2, true);

  // Solar photovoltaic cells
  const solarMap = makeTex(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#0f1c2b';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(130, 178, 225, 0.36)';
    ctx.lineWidth = 2;
    for (let x = 0; x <= w; x += 64) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke(); }
    for (let y = 0; y <= h; y += 32) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke(); }
  }, 2, 1, true);

  // Cobblestone driveway
  const cobbleMap = makeTex(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#605c55';
    ctx.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 24) {
      const off = (y / 24) % 2 === 0 ? 0 : 18;
      for (let x = -18; x < w + 18; x += 36) {
        const v = 132 + Math.floor((Math.random() - 0.5) * 26);
        ctx.fillStyle = `rgb(${v},${v - 4},${v - 10})`;
        ctx.fillRect(x + off + 2, y + 2, 32, 20);
      }
    }
  }, 2, 4, true);

  // Framed architectural artwork canvas for interior living wall
  const artMap = makeTex(256, 160, (ctx, w, h) => {
    ctx.fillStyle = '#efe6d8';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#b85a32';
    ctx.beginPath(); ctx.arc(82, 84, 48, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#1f2627';
    ctx.fillRect(118, 42, 84, 78);
    ctx.fillStyle = '#d4b287';
    ctx.fillRect(58, 108, 144, 14);
  }, 1, 1, true);

  return {
    concrete: new THREE.MeshStandardMaterial({ map: concreteMap, bumpMap: concreteBump, bumpScale: 0.04, roughness: 0.76, metalness: 0.04 }),
    concreteDark: new THREE.MeshStandardMaterial({ map: footingMap, bumpMap: concreteBump, bumpScale: 0.05, roughness: 0.88, metalness: 0.05 }),
    plaster: new THREE.MeshStandardMaterial({ color: 0xf4efe6, roughness: 0.82, metalness: 0.02 }),
    teak: new THREE.MeshStandardMaterial({ map: teakMap, bumpMap: teakBump, bumpScale: 0.03, roughness: 0.54, metalness: 0.06 }),
    laterite: new THREE.MeshStandardMaterial({ map: lateriteMap, bumpMap: lateriteBump, bumpScale: 0.075, roughness: 0.88, metalness: 0.02 }),
    travertine: new THREE.MeshStandardMaterial({ map: travertineMap, roughness: 0.44, metalness: 0.06 }),
    cobble: new THREE.MeshStandardMaterial({ map: cobbleMap, roughness: 0.86, metalness: 0.04 }),
    grass: new THREE.MeshStandardMaterial({ map: grassMap, roughness: 0.96, metalness: 0.0 }),
    earth: new THREE.MeshStandardMaterial({ map: earthMap, roughness: 0.98, metalness: 0.0 }),
    poolTile: new THREE.MeshStandardMaterial({ map: poolTileMap, roughness: 0.36, metalness: 0.1 }),
    steelDark: new THREE.MeshStandardMaterial({ color: 0x1d1c1a, roughness: 0.34, metalness: 0.82 }),
    steelGalv: new THREE.MeshStandardMaterial({ color: 0x8e959a, roughness: 0.42, metalness: 0.72 }),
    craneYellow: new THREE.MeshStandardMaterial({ color: 0xd98a22, roughness: 0.46, metalness: 0.38 }),
    rebar: new THREE.MeshStandardMaterial({ color: 0x623f2f, roughness: 0.52, metalness: 0.68 }),
    solar: new THREE.MeshStandardMaterial({ map: solarMap, roughness: 0.18, metalness: 0.74 }),
    glass: new THREE.MeshPhysicalMaterial({
      color: 0x8fb0b8,
      transparent: true,
      opacity: 0.34,
      roughness: 0.06,
      metalness: 0.16,
      reflectivity: 0.95,
      depthWrite: false
    }),
    curtain: new THREE.MeshStandardMaterial({
      color: 0xf4eee2,
      transparent: true,
      opacity: 0.46,
      roughness: 0.92,
      side: THREE.DoubleSide
    }),
    water: new THREE.MeshPhysicalMaterial({
      color: 0x1a7882,
      emissive: 0x082a33,
      emissiveIntensity: 0.28,
      transparent: true,
      opacity: 0.82,
      roughness: 0.06,
      metalness: 0.16
    }),
    interiorGlow: new THREE.MeshStandardMaterial({
      color: 0xfff0d0,
      emissive: 0xffb259,
      emissiveIntensity: 0.0,
      roughness: 0.35
    }),
    ledDot: new THREE.MeshStandardMaterial({
      color: 0xfff3da,
      emissive: 0xffc070,
      emissiveIntensity: 0.0,
      roughness: 0.2
    }),
    linen: new THREE.MeshStandardMaterial({ color: 0xe6dfd2, roughness: 0.94 }),
    pillowAccent: new THREE.MeshStandardMaterial({ color: 0xb85a32, roughness: 0.88 }),
    rug: new THREE.MeshStandardMaterial({ color: 0xc2b6a3, roughness: 0.98 }),
    art: new THREE.MeshStandardMaterial({ map: artMap, roughness: 0.65 }),
    carBody: new THREE.MeshPhysicalMaterial({ color: 0x2a2f32, roughness: 0.2, metalness: 0.72, clearcoat: 0.9, clearcoatRoughness: 0.1 }),
    carGlass: new THREE.MeshPhysicalMaterial({ color: 0x162229, roughness: 0.08, metalness: 0.4 }),
    carHeadlight: new THREE.MeshStandardMaterial({ color: 0xfff6e0, emissive: 0xffe4b0, emissiveIntensity: 0.0 }),
    foliage1: new THREE.MeshStandardMaterial({ color: 0x34552d, roughness: 0.84 }),
    foliage2: new THREE.MeshStandardMaterial({ color: 0x4b703d, roughness: 0.8 }),
    foliage3: new THREE.MeshStandardMaterial({ color: 0x628246, roughness: 0.78 }),
    trunk: new THREE.MeshStandardMaterial({ color: 0x4c3a2c, roughness: 0.95 }),
    hillMat: new THREE.MeshStandardMaterial({ color: 0x7b857e, roughness: 1.0, fog: true }),
    stake: new THREE.MeshStandardMaterial({ color: 0xd96b38, roughness: 0.6 }),
    safetyNet: new THREE.MeshBasicMaterial({ color: 0x2d6d5a, transparent: true, opacity: 0.24, side: THREE.DoubleSide })
  };
}

/* --------------------------------------------------------------------------
   Build Stages Metadata
   -------------------------------------------------------------------------- */
export const BUILD_STAGES = [
  {
    num: '01',
    short: 'Survey',
    title: 'Site & Survey',
    range: [0.0, 0.12],
    elevation: '±0.0m Grade',
    desc: 'Total-station boundary staking, laser datum grid, site tower crane mobilization, and plot excavation.'
  },
  {
    num: '02',
    short: 'Foundation',
    title: 'Rebar & Raft',
    range: [0.12, 0.25],
    elevation: '-2.4m Footing',
    desc: 'Isolated RCC footings, Fe550D rebar cages, grade beams, plinth slab, and infinity pool excavation.'
  },
  {
    num: '03',
    short: 'Structure',
    title: 'Columns & Core',
    range: [0.25, 0.4],
    elevation: '+3.6m Frame',
    desc: 'Board-formed columns, shear core, Deccan laterite spine wall, scaffolding, and crane-lifted steel beams.'
  },
  {
    num: '04',
    short: 'Pavilion',
    title: 'Living & Stair',
    range: [0.4, 0.55],
    elevation: '+3.8m Deck',
    desc: 'Interior living room, artwork wall, sofa & rug, 13 floating Burma teak stair treads, and shimmering pool.'
  },
  {
    num: '05',
    short: 'Cantilever',
    title: 'Upper Deck',
    range: [0.55, 0.7],
    elevation: '+7.2m Slab',
    desc: 'Crane lowers the cantilevered upper concrete slab onto the core with warm teak soffit & recessed LEDs.'
  },
  {
    num: '06',
    short: 'Facade',
    title: 'Glass & Teak',
    range: [0.7, 0.82],
    elevation: '+7.8m Skin',
    desc: 'Scaffolding clears as bronze Low-E curtain glazing, sheer curtains, and 16 cascading teak louvers lock in.'
  },
  {
    num: '07',
    short: 'Canopy',
    title: 'Roof & Garden',
    range: [0.82, 0.92],
    elevation: '+10.6m Roof',
    desc: 'Floating roof overhang, pergola, skylight, solar array, driveway SUV, loungers, rain trees & palms complete.'
  },
  {
    num: '08',
    short: 'Twilight',
    title: 'Lights & Handover',
    range: [0.92, 1.0],
    elevation: 'Complete Home',
    desc: 'Starry blue-hour twilight settles over Bengaluru as interior pendants, soffit LEDs, and pool glow alive.'
  }
];

/* --------------------------------------------------------------------------
   Custom GLSL Gradient Sky Dome Shader
   -------------------------------------------------------------------------- */
function createSkyDome() {
  const geo = new THREE.SphereGeometry(125, 32, 20);
  const uniforms = {
    uTopColor: { value: new THREE.Color(0x6e9bc9) },
    uHorizonColor: { value: new THREE.Color(0xefe6d8) },
    uBottomColor: { value: new THREE.Color(0xcabaa4) },
    uSunDir: { value: new THREE.Vector3(0.55, 0.42, -0.72).normalize() },
    uSunColor: { value: new THREE.Color(0xfff1cc) },
    uSunGlow: { value: 0.45 }
  };

  const mat = new THREE.ShaderMaterial({
    uniforms,
    side: THREE.BackSide,
    depthWrite: false,
    vertexShader: /* glsl */ `
      varying vec3 vWorldDir;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldDir = normalize(position);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uTopColor;
      uniform vec3 uHorizonColor;
      uniform vec3 uBottomColor;
      uniform vec3 uSunDir;
      uniform vec3 uSunColor;
      uniform float uSunGlow;
      varying vec3 vWorldDir;
      void main() {
        float h = vWorldDir.y;
        vec3 col = h >= 0.0
          ? mix(uHorizonColor, uTopColor, pow(clamp(h, 0.0, 1.0), 0.58))
          : mix(uHorizonColor, uBottomColor, pow(clamp(-h, 0.0, 1.0), 0.65));
        float sunAmt = max(dot(normalize(vWorldDir), normalize(uSunDir)), 0.0);
        col += uSunColor * pow(sunAmt, 8.0) * 0.35 * uSunGlow;
        col += uSunColor * smoothstep(0.996, 0.9992, sunAmt) * 1.15 * uSunGlow;
        gl_FragColor = vec4(col, 1.0);
      }
    `
  });

  const mesh = new THREE.Mesh(geo, mat);
  return { mesh, uniforms };
}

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

  let isSoftwareGL = false;
  try {
    const gl = renderer.getContext();
    const dbg = gl.getExtension('WEBGL_debug_renderer_info');
    if (dbg) {
      isSoftwareGL = /swiftshader|llvmpipe|software/i.test(String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) || ''));
    }
  } catch (_) {}

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isSoftwareGL ? 1.25 : 1.75));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.06;

  const scene = new THREE.Scene();
  const fog = new THREE.FogExp2(0xe6dfd3, 0.0092);
  scene.fog = fog;
  scene.background = new THREE.Color(0xe6dfd3);

  const camera = new THREE.PerspectiveCamera(40, window.innerWidth / window.innerHeight, 0.25, 220);

  // Subtle sky reflection environment
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color(0xcadbe9);
  const envFloor = new THREE.Mesh(new THREE.PlaneGeometry(50, 50), new THREE.MeshBasicMaterial({ color: 0x6a5c49 }));
  envFloor.rotation.x = -Math.PI / 2;
  envFloor.position.y = -4;
  envScene.add(envFloor);
  const envSunBall = new THREE.Mesh(new THREE.SphereGeometry(4, 12, 12), new THREE.MeshBasicMaterial({ color: 0xfff0c8 }));
  envSunBall.position.set(16, 12, -14);
  envScene.add(envSunBall);
  scene.environment = pmrem.fromScene(envScene).texture;
  pmrem.dispose();

  const mat = createMaterials();

  /* ------------------------------------------------------------------------
     Atmospheric Background: Sky Dome, Clouds, Stars, Distant Hills & Birds
     ------------------------------------------------------------------------ */
  const sky = createSkyDome();
  scene.add(sky.mesh);

  // Twinkling Starfield (visible at twilight!)
  const starCount = 260;
  const starPos = new Float32Array(starCount * 3);
  for (let i = 0; i < starCount; i++) {
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(0.18 + Math.random() * 0.82);
    const r = 98 + Math.random() * 14;
    starPos[i * 3] = Math.sin(phi) * Math.cos(theta) * r;
    starPos[i * 3 + 1] = Math.cos(phi) * r;
    starPos[i * 3 + 2] = Math.sin(phi) * Math.sin(theta) * r;
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
  const starMat = new THREE.PointsMaterial({ color: 0xf4f7ff, size: 0.72, transparent: true, opacity: 0.0, sizeAttenuation: true });
  const stars = new THREE.Points(starGeo, starMat);
  scene.add(stars);

  // Soft Drifting Volumetric Cloud Deck
  const cloudsGroup = new THREE.Group();
  const cloudMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0xffffff,
    emissiveIntensity: 0.25,
    roughness: 1.0,
    transparent: true,
    opacity: 0.62,
    fog: true
  });
  const clouds = [];
  for (let c = 0; c < 14; c++) {
    const cg = new THREE.Group();
    const angle = (c / 14) * Math.PI * 2 + Math.random() * 0.35;
    const dist = 42 + Math.random() * 34;
    cg.position.set(Math.cos(angle) * dist, 24 + Math.random() * 14, Math.sin(angle) * dist);
    const puffs = 3 + (c % 3);
    for (let k = 0; k < puffs; k++) {
      const m = new THREE.Mesh(new THREE.SphereGeometry(2.6 + Math.random() * 2.4, 8, 6), cloudMat);
      m.position.set((k - 1.2) * 3.1, Math.random() * 0.9, (Math.random() - 0.5) * 1.8);
      m.scale.set(1.5, 0.42, 0.9);
      cg.add(m);
    }
    cg.userData = { speed: 0.32 + Math.random() * 0.3, angle, dist };
    cloudsGroup.add(cg);
    clouds.push(cg);
  }
  scene.add(cloudsGroup);

  // Distant Rolling Deccan Plateau Hills & Faint Skyline Silhouettes
  const horizonGroup = new THREE.Group();
  for (let h = 0; h < 20; h++) {
    const a = (h / 20) * Math.PI * 2;
    const rad = 64 + (h % 3) * 11;
    const w = 18 + Math.random() * 16;
    const hh = 5.5 + Math.random() * 8.5;
    const hill = new THREE.Mesh(new THREE.SphereGeometry(w, 10, 6), mat.hillMat);
    hill.position.set(Math.cos(a) * rad, -2.5, Math.sin(a) * rad);
    hill.scale.set(1.4, hh / w, 0.65);
    horizonGroup.add(hill);
  }
  // Subtle distant Bengaluru low-rise building silhouettes
  const skylineMat = new THREE.MeshStandardMaterial({ color: 0x878d91, roughness: 0.95, transparent: true, opacity: 0.55 });
  for (let b = 0; b < 18; b++) {
    const a = (b / 18) * Math.PI * 2 + 0.14;
    const dist = 54 + Math.random() * 12;
    const bh = 3.5 + Math.random() * 9.5;
    const bw = 2.6 + Math.random() * 3.8;
    const tower = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bw * 0.8), skylineMat);
    tower.position.set(Math.cos(a) * dist, bh * 0.5 - 0.8, Math.sin(a) * dist);
    tower.rotation.y = Math.random() * Math.PI;
    horizonGroup.add(tower);
  }
  scene.add(horizonGroup);

  // Animated Circling Birds (subtle living silhouettes in the sky!)
  const birds = [];
  const birdMat = new THREE.MeshBasicMaterial({ color: 0x242628, side: THREE.DoubleSide });
  for (let i = 0; i < 6; i++) {
    const bg = new THREE.Group();
    const lw = new THREE.Mesh(new THREE.PlaneGeometry(0.55, 0.14), birdMat);
    lw.position.x = -0.27;
    const rw = new THREE.Mesh(new THREE.PlaneGeometry(0.55, 0.14), birdMat);
    rw.position.x = 0.27;
    bg.add(lw, rw);
    bg.userData = {
      radius: 16 + i * 2.8,
      height: 12 + (i % 3) * 2.6,
      speed: 0.26 + i * 0.035,
      phase: i * 1.1,
      lw, rw
    };
    scene.add(bg);
    birds.push(bg);
  }

  // Ambient Floating Motes (construction dust motes → golden fireflies at twilight!)
  const moteCount = 90;
  const motePos = new Float32Array(moteCount * 3);
  const moteBase = [];
  for (let i = 0; i < moteCount; i++) {
    const mx = (Math.random() - 0.5) * 26;
    const my = 0.6 + Math.random() * 9.5;
    const mz = (Math.random() - 0.5) * 22;
    motePos[i * 3] = mx;
    motePos[i * 3 + 1] = my;
    motePos[i * 3 + 2] = mz;
    moteBase.push([mx, my, mz, Math.random() * Math.PI * 2]);
  }
  const moteGeo = new THREE.BufferGeometry();
  moteGeo.setAttribute('position', new THREE.BufferAttribute(motePos, 3));
  const moteMat = new THREE.PointsMaterial({ color: 0xffdba4, size: 0.14, transparent: true, opacity: 0.42 });
  const motes = new THREE.Points(moteGeo, moteMat);
  scene.add(motes);

  /* ------------------------------------------------------------------------
     Lighting Rig
     ------------------------------------------------------------------------ */
  const hemiLight = new THREE.HemisphereLight(0xf6f0e6, 0x6b533e, 0.78);
  scene.add(hemiLight);

  const sunLight = new THREE.DirectionalLight(0xfff1dc, 2.45);
  sunLight.position.set(18, 22, 12);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(isSoftwareGL ? 1024 : 2048, isSoftwareGL ? 1024 : 2048);
  sunLight.shadow.camera.near = 2;
  sunLight.shadow.camera.far = 70;
  const sd = 19;
  sunLight.shadow.camera.left = -sd;
  sunLight.shadow.camera.right = sd;
  sunLight.shadow.camera.top = sd;
  sunLight.shadow.camera.bottom = -sd;
  sunLight.shadow.bias = -0.00045;
  sunLight.shadow.normalBias = 0.025;
  scene.add(sunLight);

  const rimLight = new THREE.DirectionalLight(0x9ec0df, 0.52);
  rimLight.position.set(-18, 11, -15);
  scene.add(rimLight);

  // Interior & Architectural Accent Lights
  const livingPoint = new THREE.PointLight(0xffb45e, 0, 15, 1.45);
  livingPoint.position.set(1.9, 2.8, -0.7);
  scene.add(livingPoint);

  const diningPoint = new THREE.PointLight(0xffba6b, 0, 12, 1.5);
  diningPoint.position.set(-4.0, 2.8, -0.7);
  scene.add(diningPoint);

  const upperPoint = new THREE.PointLight(0xffc278, 0, 13, 1.45);
  upperPoint.position.set(1.8, 5.7, -0.9);
  scene.add(upperPoint);

  const upperLeftPoint = new THREE.PointLight(0xffb35e, 0, 11, 1.5);
  upperLeftPoint.position.set(-5.2, 5.6, -1.2);
  scene.add(upperLeftPoint);

  const poolPoint = new THREE.PointLight(0x3ad8e2, 0, 12, 1.5);
  poolPoint.position.set(2.2, 0.4, 4.9);
  scene.add(poolPoint);

  const carHeadPoint = new THREE.PointLight(0xffe6ba, 0, 9, 1.6);
  carHeadPoint.position.set(-9.4, 0.9, 8.6);
  scene.add(carHeadPoint);

  /* ------------------------------------------------------------------------
     Scene Groups & Construction Part Registry
     ------------------------------------------------------------------------ */
  const root = new THREE.Group();
  scene.add(root);

  const parts = [];
  const layerGroups = {
    ground: new THREE.Group(),
    foundation: new THREE.Group(),
    frame: new THREE.Group(),
    level1: new THREE.Group(),
    level2: new THREE.Group(),
    facade: new THREE.Group(),
    roof: new THREE.Group(),
    landscape: new THREE.Group(),
    tempSite: new THREE.Group() // Crane + scaffolding (retracts cleanly before handover!)
  };
  Object.values(layerGroups).forEach((g) => root.add(g));

  function addBox(group, w, h, d, x, y, z, material, opts = {}) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
    mesh.position.set(x, y, z);
    mesh.castShadow = opts.castShadow !== false;
    mesh.receiveShadow = opts.receiveShadow !== false;
    if (opts.rx) mesh.rotation.x = opts.rx;
    if (opts.ry) mesh.rotation.y = opts.ry;
    if (opts.rz) mesh.rotation.z = opts.rz;
    group.add(mesh);

    if (opts.a !== undefined && opts.b !== undefined) {
      parts.push({
        mesh,
        a: opts.a,
        b: opts.b,
        mode: opts.mode || 'rise',
        basePos: mesh.position.clone(),
        baseScale: mesh.scale.clone(),
        offset: opts.offset ?? 6.5,
        h
      });
    }
    return mesh;
  }

  /* ------------------------------------------------------------------------
     ANIMATED SITE TOWER CRANE (Rotates, lowers trolley & lifts during build!)
     ------------------------------------------------------------------------ */
  const crane = new THREE.Group();
  crane.position.set(9.6, 0, -4.4);
  // Heavy concrete base ballast
  const cBase = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.7, 2.8), mat.concreteDark);
  cBase.position.y = 0.35;
  cBase.castShadow = true;
  crane.add(cBase);
  // Vertical lattice mast segments
  for (let m = 0; m < 10; m++) {
    const mastSeg = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.35, 0.95), mat.craneYellow);
    mastSeg.position.y = 1.3 + m * 1.42;
    mastSeg.material = mat.craneYellow;
    mastSeg.castShadow = true;
    const wire = new THREE.LineSegments(
      new THREE.EdgesGeometry(new THREE.BoxGeometry(0.98, 1.36, 0.98)),
      new THREE.LineBasicMaterial({ color: 0x3b280e })
    );
    wire.position.copy(mastSeg.position);
    crane.add(wire);
    // Corner vertical steel angles
    [[-0.44, -0.44], [0.44, -0.44], [-0.44, 0.44], [0.44, 0.44]].forEach(([px, pz]) => {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.11, 1.45, 0.11), mat.craneYellow);
      leg.position.set(px, mastSeg.position.y, pz);
      crane.add(leg);
    });
  }
  // Rotating Crane Jib & Operator Cabin
  const craneTop = new THREE.Group();
  craneTop.position.y = 15.2;
  const cab = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.3, 1.4), mat.steelDark);
  cab.position.set(0.4, 0.1, 0.6);
  craneTop.add(cab);
  const cabGlass = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.75, 0.1), mat.glass);
  cabGlass.position.set(0.4, 0.25, 1.3);
  craneTop.add(cabGlass);
  // Main horizontal boom jib
  const jib = new THREE.Mesh(new THREE.BoxGeometry(18.5, 0.62, 0.72), mat.craneYellow);
  jib.position.set(-7.5, 1.1, 0);
  jib.castShadow = true;
  craneTop.add(jib);
  // Counter-jib & concrete counterweight
  const counterJib = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.55, 0.7), mat.craneYellow);
  counterJib.position.set(3.2, 1.1, 0);
  craneTop.add(counterJib);
  const ballast = new THREE.Mesh(new THREE.BoxGeometry(2.1, 1.15, 1.45), mat.concreteDark);
  ballast.position.set(5.1, 0.9, 0);
  craneTop.add(ballast);
  // A-frame apex spire & tension stay cables
  const spire = new THREE.Mesh(new THREE.ConeGeometry(0.55, 2.8, 4), mat.craneYellow);
  spire.position.set(0, 2.6, 0);
  spire.rotation.y = Math.PI / 4;
  craneTop.add(spire);
  const cableMat = new THREE.LineBasicMaterial({ color: 0x333333 });
  craneTop.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(0, 3.85, 0), new THREE.Vector3(-14.5, 1.4, 0)
  ]), cableMat));
  craneTop.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(0, 3.85, 0), new THREE.Vector3(5.2, 1.4, 0)
  ]), cableMat));
  // Sliding trolley & dropping hook cable
  const trolley = new THREE.Group();
  trolley.position.set(-9.5, 0.75, 0);
  const trolleyBox = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.35, 0.85), mat.steelDark);
  trolley.add(trolleyBox);
  const hookLineGeo = new THREE.BoxGeometry(0.05, 1.0, 0.05);
  hookLineGeo.translate(0, -0.5, 0);
  const hookLine = new THREE.Mesh(hookLineGeo, mat.steelDark);
  trolley.add(hookLine);
  const hookBlock = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.28, 0.32), mat.craneYellow);
  trolley.add(hookBlock);
  craneTop.add(trolley);
  crane.add(craneTop);
  layerGroups.tempSite.add(crane);

  /* ------------------------------------------------------------------------
     TEMPORARY TUBULAR SCAFFOLDING (Stages 03–06, retracts before handover!)
     ------------------------------------------------------------------------ */
  const scaffold = new THREE.Group();
  for (let i = 0; i < 6; i++) {
    const sx = -6.8 + i * 2.7;
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 6.8, 6), mat.steelGalv);
    pole.position.set(sx, 3.4, 2.55);
    scaffold.add(pole);
  }
  [1.9, 3.9, 5.9].forEach((sy) => {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(13.8, 0.06, 0.06), mat.steelGalv);
    rail.position.set(-0.05, sy, 2.55);
    scaffold.add(rail);
  });
  const net = new THREE.Mesh(new THREE.PlaneGeometry(13.5, 5.2), mat.safetyNet);
  net.position.set(-0.05, 3.9, 2.58);
  scaffold.add(net);
  layerGroups.tempSite.add(scaffold);

  /* ------------------------------------------------------------------------
     STAGE 01: PLOT, EXCAVATION, BLUEPRINT GRID & SURVEY STAKES
     ------------------------------------------------------------------------ */
  const farGround = new THREE.Mesh(new THREE.CircleGeometry(118, 48), mat.earth);
  farGround.rotation.x = -Math.PI / 2;
  farGround.position.y = -0.34;
  farGround.receiveShadow = true;
  scene.add(farGround);

  const plotSlab = new THREE.Mesh(new THREE.BoxGeometry(31, 0.54, 26), mat.earth);
  plotSlab.position.set(-0.8, -0.27, 0.5);
  plotSlab.receiveShadow = true;
  layerGroups.ground.add(plotSlab);

  const lawnMesh = new THREE.Mesh(new THREE.BoxGeometry(30.2, 0.1, 25.2), mat.grass);
  lawnMesh.position.set(-0.8, 0.01, 0.5);
  lawnMesh.receiveShadow = true;
  layerGroups.landscape.add(lawnMesh);
  parts.push({ mesh: lawnMesh, a: 0.77, b: 0.89, mode: 'growY', basePos: lawnMesh.position.clone(), baseScale: lawnMesh.scale.clone(), h: 0.1 });

  // Cobblestone Driveway apron on left
  const drive = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.08, 12.2), mat.cobble);
  drive.position.set(-10.4, 0.05, 4.6);
  drive.receiveShadow = true;
  layerGroups.landscape.add(drive);
  parts.push({ mesh: drive, a: 0.78, b: 0.86, mode: 'growY', basePos: drive.position.clone(), baseScale: drive.scale.clone(), h: 0.08 });

  // Blueprint laser datum grid
  const gridHelper = new THREE.GridHelper(24, 24, 0xb85a32, 0x8b7b67);
  gridHelper.position.set(-0.3, 0.04, 0.5);
  gridHelper.material.transparent = true;
  gridHelper.material.opacity = 0.6;
  layerGroups.ground.add(gridHelper);

  const digPad = new THREE.Mesh(new THREE.PlaneGeometry(15.6, 12.6), mat.concreteDark);
  digPad.rotation.x = -Math.PI / 2;
  digPad.position.set(-0.2, 0.03, 0.6);
  digPad.receiveShadow = true;
  layerGroups.ground.add(digPad);
  parts.push({ mesh: digPad, a: 0.03, b: 0.13, mode: 'pop', basePos: digPad.position.clone(), baseScale: digPad.scale.clone(), h: 0.02 });

  const stakesCoords = [[-7.9, -5.3], [7.4, -5.3], [7.4, 6.6], [-7.9, 6.6], [-7.9, 0.6], [7.4, 0.6]];
  const stakesGroup = new THREE.Group();
  stakesCoords.forEach(([sx, sz], i) => {
    addBox(stakesGroup, 0.15, 1.1, 0.15, sx, 0.55, sz, mat.stake, { a: 0.01 + i * 0.01, b: 0.08 + i * 0.01, mode: 'drop', offset: 3.4 });
  });
  const surveyLine = new THREE.Line(
    new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(-7.9, 0.88, -5.3),
      new THREE.Vector3(7.4, 0.88, -5.3),
      new THREE.Vector3(7.4, 0.88, 6.6),
      new THREE.Vector3(-7.9, 0.88, 6.6),
      new THREE.Vector3(-7.9, 0.88, -5.3)
    ]),
    new THREE.LineBasicMaterial({ color: 0xeb6a2f, transparent: true, opacity: 0.92 })
  );
  stakesGroup.add(surveyLine);
  layerGroups.ground.add(stakesGroup);

  /* ------------------------------------------------------------------------
     STAGE 02: REBAR, FOOTINGS, GRADE BEAMS & PLINTH
     ------------------------------------------------------------------------ */
  const colPositions = [
    [-6.2, -3.4], [-1.8, -3.4], [2.6, -3.4], [6.2, -3.4],
    [-6.2, 1.6], [-1.8, 1.6], [2.6, 1.6], [6.2, 1.6]
  ];
  colPositions.forEach(([cx, cz], i) => {
    const t0 = 0.12 + i * 0.008;
    addBox(layerGroups.foundation, 1.6, 0.44, 1.6, cx, 0.17, cz, mat.concreteDark, { a: t0, b: t0 + 0.07, mode: 'growY' });
    [[-0.14, -0.14], [0.14, -0.14], [-0.14, 0.14], [0.14, 0.14]].forEach(([rx, rz]) => {
      addBox(layerGroups.foundation, 0.04, 1.45, 0.04, cx + rx, 0.8, cz + rz, mat.rebar, { a: t0 + 0.02, b: t0 + 0.08, mode: 'growY', castShadow: false });
    });
  });
  addBox(layerGroups.foundation, 13.4, 0.36, 0.38, 0, 0.28, -3.4, mat.concreteDark, { a: 0.16, b: 0.22, mode: 'pop' });
  addBox(layerGroups.foundation, 13.4, 0.36, 0.38, 0, 0.28, 1.6, mat.concreteDark, { a: 0.17, b: 0.23, mode: 'pop' });
  addBox(layerGroups.foundation, 0.38, 0.36, 5.4, -6.2, 0.28, -0.9, mat.concreteDark, { a: 0.18, b: 0.24, mode: 'pop' });
  addBox(layerGroups.foundation, 0.38, 0.36, 5.4, 6.2, 0.28, -0.9, mat.concreteDark, { a: 0.19, b: 0.25, mode: 'pop' });

  addBox(layerGroups.foundation, 14.8, 0.44, 7.8, 0, 0.22, -0.9, mat.travertine, { a: 0.19, b: 0.25, mode: 'growY' });
  addBox(layerGroups.foundation, 14.8, 0.32, 4.4, 0, 0.16, 5.0, mat.travertine, { a: 0.2, b: 0.26, mode: 'growY' });
  // Recessed infinity lap pool basin & coping edge
  addBox(layerGroups.foundation, 8.4, 0.18, 3.2, 2.2, 0.24, 4.95, mat.poolTile, { a: 0.21, b: 0.26, mode: 'pop', castShadow: false });
  addBox(layerGroups.foundation, 8.8, 0.25, 0.26, 2.2, 0.32, 6.62, mat.concrete, { a: 0.22, b: 0.27, mode: 'growY' });
  addBox(layerGroups.foundation, 0.26, 0.25, 3.5, 6.48, 0.32, 4.95, mat.concrete, { a: 0.22, b: 0.27, mode: 'growY' });

  /* ------------------------------------------------------------------------
     STAGE 03: COLUMNS, SHEAR CORE & LATERITE SPINE
     ------------------------------------------------------------------------ */
  colPositions.forEach(([cx, cz], i) => {
    addBox(layerGroups.frame, 0.4, 3.3, 0.4, cx, 2.08, cz, mat.concrete, { a: 0.25 + i * 0.011, b: 0.33 + i * 0.011, mode: 'growY' });
  });
  addBox(layerGroups.frame, 0.44, 6.65, 3.2, -1.8, 3.74, -2.0, mat.concrete, { a: 0.27, b: 0.38, mode: 'growY' });
  addBox(layerGroups.frame, 0.48, 3.35, 5.5, -6.2, 2.1, -0.9, mat.laterite, { a: 0.29, b: 0.38, mode: 'growY' });
  addBox(layerGroups.frame, 12.8, 3.35, 0.4, 0, 2.1, -3.4, mat.concrete, { a: 0.31, b: 0.39, mode: 'growY' });
  addBox(layerGroups.frame, 13.0, 0.36, 0.36, 0, 3.65, 1.6, mat.steelDark, { a: 0.33, b: 0.4, mode: 'drop', offset: 6.5 });
  addBox(layerGroups.frame, 13.0, 0.36, 0.36, 0, 3.65, -3.4, mat.steelDark, { a: 0.34, b: 0.4, mode: 'drop', offset: 6.5 });

  /* ------------------------------------------------------------------------
     STAGE 04: DETAILED INTERIORS, FLOATING STAIR, POOL & LOUNGERS
     ------------------------------------------------------------------------ */
  addBox(layerGroups.level1, 8.2, 3.15, 0.24, 2.1, 2.0, -3.08, mat.plaster, { a: 0.4, b: 0.47, mode: 'growY' });
  addBox(layerGroups.level1, 0.36, 3.25, 3.5, 6.2, 2.06, -1.65, mat.concrete, { a: 0.42, b: 0.49, mode: 'growY' });

  // Framed interior art piece on plaster wall
  addBox(layerGroups.level1, 2.1, 1.32, 0.08, 2.05, 2.15, -2.92, mat.art, { a: 0.46, b: 0.52, mode: 'pop', castShadow: false });
  addBox(layerGroups.level1, 2.22, 1.44, 0.06, 2.05, 2.15, -2.94, mat.steelDark, { a: 0.46, b: 0.52, mode: 'pop', castShadow: false });

  // Woven rug + plush L-sofa + terracotta accent pillows + travertine coffee table
  addBox(layerGroups.level1, 4.6, 0.04, 3.0, 2.1, 0.46, -0.85, mat.rug, { a: 0.44, b: 0.5, mode: 'pop', castShadow: false });
  addBox(layerGroups.level1, 3.7, 0.44, 1.15, 2.1, 0.68, -1.72, mat.linen, { a: 0.45, b: 0.51, mode: 'slideZ', offset: 3.4 });
  addBox(layerGroups.level1, 3.7, 0.46, 0.26, 2.1, 1.0, -2.18, mat.linen, { a: 0.46, b: 0.52, mode: 'slideZ', offset: 3.4 });
  addBox(layerGroups.level1, 1.15, 0.44, 2.2, 3.85, 0.68, -0.78, mat.linen, { a: 0.47, b: 0.53, mode: 'slideX', offset: 3.1 });
  addBox(layerGroups.level1, 0.46, 0.34, 0.16, 1.05, 0.98, -1.9, mat.pillowAccent, { a: 0.48, b: 0.54, mode: 'pop', rz: 0.14 });
  addBox(layerGroups.level1, 0.46, 0.34, 0.16, 3.05, 0.98, -1.9, mat.pillowAccent, { a: 0.48, b: 0.54, mode: 'pop', rz: -0.14 });
  addBox(layerGroups.level1, 1.55, 0.32, 0.92, 1.9, 0.6, -0.45, mat.travertine, { a: 0.48, b: 0.54, mode: 'pop' });

  // Dining table & warm kitchen island in left wing
  addBox(layerGroups.level1, 2.4, 0.12, 1.15, -4.0, 1.24, -0.85, mat.teak, { a: 0.46, b: 0.52, mode: 'drop', offset: 2.8 });
  addBox(layerGroups.level1, 0.12, 0.78, 0.85, -4.9, 0.83, -0.85, mat.steelDark, { a: 0.46, b: 0.52, mode: 'growY' });
  addBox(layerGroups.level1, 0.12, 0.78, 0.85, -3.1, 0.83, -0.85, mat.steelDark, { a: 0.46, b: 0.52, mode: 'growY' });

  // Sculptural warm pendant lamp bar over dining table
  addBox(layerGroups.level1, 1.65, 0.08, 0.16, -4.0, 2.55, -0.85, mat.interiorGlow, { a: 0.49, b: 0.55, mode: 'drop', offset: 1.5, castShadow: false });
  addBox(layerGroups.level1, 6.2, 0.08, 2.2, 2.1, 3.46, -0.8, mat.interiorGlow, { a: 0.48, b: 0.54, mode: 'pop', castShadow: false });
  addBox(layerGroups.level1, 3.0, 0.08, 1.8, -4.0, 3.46, -0.8, mat.interiorGlow, { a: 0.49, b: 0.55, mode: 'pop', castShadow: false });

  // 13 floating Burma teak staircase treads
  for (let s = 0; s < 13; s++) {
    addBox(layerGroups.level1, 1.42, 0.09, 0.35, -0.9, 0.68 + s * 0.255, 0.95 - s * 0.31, mat.teak, {
      a: 0.41 + s * 0.009, b: 0.46 + s * 0.009, mode: 'slideX', offset: -3.2
    });
  }

  // Animated Infinity Pool Water Surface
  const waterMesh = new THREE.Mesh(new THREE.PlaneGeometry(8.3, 3.15, 18, 8), mat.water);
  waterMesh.rotation.x = -Math.PI / 2;
  waterMesh.position.set(2.2, 0.38, 4.95);
  waterMesh.receiveShadow = true;
  layerGroups.level1.add(waterMesh);
  parts.push({ mesh: waterMesh, a: 0.48, b: 0.56, mode: 'pop', basePos: waterMesh.position.clone(), baseScale: waterMesh.scale.clone(), h: 0.05 });

  // Two minimalist teak pool deck sun loungers
  [-3.2, -1.6].forEach((lx, i) => {
    addBox(layerGroups.level1, 0.85, 0.24, 1.95, lx, 0.42, 4.95, mat.teak, { a: 0.5 + i * 0.02, b: 0.55 + i * 0.02, mode: 'drop', offset: 2.0 });
    addBox(layerGroups.level1, 0.78, 0.11, 1.85, lx, 0.56, 4.95, mat.linen, { a: 0.51 + i * 0.02, b: 0.56 + i * 0.02, mode: 'pop', castShadow: false });
  });

  // Stepping stone garden walk
  for (let p = 0; p < 5; p++) {
    addBox(layerGroups.level1, 1.4, 0.09, 0.68, -5.0, 0.1, 4.0 + p * 0.96, mat.concrete, { a: 0.44 + p * 0.015, b: 0.5 + p * 0.015, mode: 'drop', offset: 2.2 });
  }

  /* ------------------------------------------------------------------------
     STAGE 05: CANTILEVERED UPPER FLOOR, SOFFIT LEDS & BEDROOM SUITE
     ------------------------------------------------------------------------ */
  addBox(layerGroups.level2, 16.4, 0.48, 9.0, -0.45, 3.92, -0.4, mat.concrete, { a: 0.55, b: 0.64, mode: 'drop', offset: 8.5 });
  addBox(layerGroups.level2, 16.0, 0.08, 2.5, -0.45, 3.65, 2.8, mat.teak, { a: 0.59, b: 0.65, mode: 'drop', offset: 7.2, castShadow: false });
  // Recessed glowing soffit LED downlights along the overhang!
  for (let d = 0; d < 7; d++) {
    const led = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.04, 12), mat.ledDot);
    led.position.set(-6.8 + d * 2.15, 3.61, 2.7);
    layerGroups.level2.add(led);
    parts.push({ mesh: led, a: 0.62 + d * 0.008, b: 0.66 + d * 0.008, mode: 'pop', basePos: led.position.clone(), baseScale: led.scale.clone(), h: 0.04 });
  }

  addBox(layerGroups.level2, 9.8, 2.95, 0.38, 2.2, 5.62, -3.55, mat.concrete, { a: 0.61, b: 0.68, mode: 'growY' });
  addBox(layerGroups.level2, 0.38, 2.95, 6.0, 6.9, 5.62, -0.7, mat.laterite, { a: 0.62, b: 0.69, mode: 'growY' });
  addBox(layerGroups.level2, 0.38, 2.95, 4.7, -2.55, 5.62, -1.25, mat.concrete, { a: 0.63, b: 0.69, mode: 'growY' });
  addBox(layerGroups.level2, 5.7, 2.95, 0.38, -5.4, 5.62, -3.55, mat.plaster, { a: 0.63, b: 0.7, mode: 'growY' });
  addBox(layerGroups.level2, 0.4, 2.95, 5.3, -8.1, 5.62, -1.0, mat.concrete, { a: 0.64, b: 0.7, mode: 'growY' });

  // Upper master bed with warm teak headboard
  addBox(layerGroups.level2, 2.2, 0.42, 2.3, 2.4, 4.4, -1.65, mat.linen, { a: 0.64, b: 0.7, mode: 'pop' });
  addBox(layerGroups.level2, 2.5, 1.1, 0.14, 2.4, 4.75, -2.85, mat.teak, { a: 0.65, b: 0.7, mode: 'growY' });
  addBox(layerGroups.level2, 7.2, 0.08, 3.6, 2.2, 6.96, -1.1, mat.interiorGlow, { a: 0.65, b: 0.71, mode: 'pop', castShadow: false });
  addBox(layerGroups.level2, 4.2, 0.08, 2.8, -5.3, 6.96, -1.3, mat.interiorGlow, { a: 0.66, b: 0.71, mode: 'pop', castShadow: false });

  // Frameless glass balcony balustrade
  addBox(layerGroups.level2, 9.4, 1.06, 0.06, 2.1, 4.68, 3.82, mat.glass, { a: 0.66, b: 0.71, mode: 'growY', castShadow: false });
  addBox(layerGroups.level2, 9.4, 0.06, 0.08, 2.1, 5.21, 3.82, mat.steelDark, { a: 0.67, b: 0.72, mode: 'drop', offset: 2.0 });

  /* ------------------------------------------------------------------------
     STAGE 06: BRONZE GLAZING, SHEER CURTAINS & 16 TEAK LOUVERS
     ------------------------------------------------------------------------ */
  addBox(layerGroups.facade, 11.8, 3.16, 0.08, 0.1, 1.98, 1.48, mat.glass, { a: 0.7, b: 0.76, mode: 'slideX', offset: 6.0, castShadow: false });
  // Subtle billowing sheer interior curtains behind glass
  addBox(layerGroups.facade, 1.65, 3.05, 0.05, 4.9, 1.96, 1.15, mat.curtain, { a: 0.73, b: 0.78, mode: 'growY', castShadow: false });
  addBox(layerGroups.facade, 1.55, 3.05, 0.05, -2.6, 1.96, 1.15, mat.curtain, { a: 0.74, b: 0.79, mode: 'growY', castShadow: false });
  [-5.8, -3.4, -1.0, 1.4, 3.8, 6.0].forEach((mx, i) => {
    addBox(layerGroups.facade, 0.09, 3.18, 0.16, mx, 1.99, 1.48, mat.steelDark, { a: 0.71 + i * 0.008, b: 0.76 + i * 0.008, mode: 'drop', offset: 3.8 });
  });

  addBox(layerGroups.facade, 9.2, 2.88, 0.08, 2.15, 5.58, 2.02, mat.glass, { a: 0.72, b: 0.78, mode: 'slideX', offset: -6.0, castShadow: false });
  addBox(layerGroups.facade, 1.4, 2.75, 0.05, 5.8, 5.55, 1.72, mat.curtain, { a: 0.74, b: 0.79, mode: 'growY', castShadow: false });
  [-2.4, -0.1, 2.15, 4.4, 6.7].forEach((mx, i) => {
    addBox(layerGroups.facade, 0.09, 2.9, 0.16, mx, 5.58, 2.02, mat.steelDark, { a: 0.73 + i * 0.008, b: 0.78 + i * 0.008, mode: 'drop', offset: 3.2 });
  });

  for (let l = 0; l < 16; l++) {
    addBox(layerGroups.facade, 0.11, 2.96, 0.24, -7.65 + l * 0.31, 5.62, 1.74, mat.teak, {
      a: 0.73 + l * 0.0045, b: 0.79 + l * 0.0045, mode: 'drop', offset: 4.8
    });
  }

  /* ------------------------------------------------------------------------
     STAGE 07: ROOF CANOPY, SKYLIGHT, SOLAR, CARPORT SUV & LANDSCAPE
     ------------------------------------------------------------------------ */
  addBox(layerGroups.roof, 18.8, 0.46, 9.6, -0.6, 7.28, -0.3, mat.concrete, { a: 0.82, b: 0.89, mode: 'drop', offset: 7.5 });
  addBox(layerGroups.roof, 18.4, 0.08, 9.2, -0.6, 7.02, -0.3, mat.teak, { a: 0.83, b: 0.89, mode: 'drop', offset: 7.0, castShadow: false });
  addBox(layerGroups.roof, 18.88, 0.15, 9.68, -0.6, 7.48, -0.3, mat.steelDark, { a: 0.85, b: 0.9, mode: 'drop', offset: 5.5 });

  // Upper canopy soffit LED downlights
  for (let d = 0; d < 7; d++) {
    const led = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.04, 12), mat.ledDot);
    led.position.set(-7.6 + d * 2.35, 6.98, 3.6);
    layerGroups.roof.add(led);
    parts.push({ mesh: led, a: 0.85 + d * 0.005, b: 0.9 + d * 0.005, mode: 'pop', basePos: led.position.clone(), baseScale: led.scale.clone(), h: 0.04 });
  }

  for (let r = 0; r < 9; r++) {
    addBox(layerGroups.roof, 0.14, 0.22, 4.7, -8.1 + r * 0.68, 7.62, 1.9, mat.teak, { a: 0.86 + r * 0.004, b: 0.91 + r * 0.004, mode: 'drop', offset: 3.6 });
  }
  addBox(layerGroups.roof, 4.5, 0.24, 2.6, -0.8, 7.58, -1.5, mat.steelDark, { a: 0.85, b: 0.9, mode: 'pop' });
  addBox(layerGroups.roof, 4.2, 0.08, 2.3, -0.8, 7.72, -1.5, mat.glass, { a: 0.86, b: 0.91, mode: 'pop', castShadow: false });

  for (let s = 0; s < 4; s++) {
    addBox(layerGroups.roof, 1.55, 0.06, 2.3, 1.8 + s * 1.75, 7.82, -1.6, mat.solar, {
      a: 0.87 + s * 0.008, b: 0.92 + s * 0.008, mode: 'drop', offset: 3.0, rx: 0.22
    });
  }

  // Grounded Deccan Laterite Front Boundary Wall & Timber Gate
  addBox(layerGroups.landscape, 7.6, 1.2, 0.38, -7.8, 0.6, 9.5, mat.laterite, { a: 0.76, b: 0.82, mode: 'growY' });
  addBox(layerGroups.landscape, 9.8, 1.2, 0.38, 7.1, 0.6, 9.5, mat.laterite, { a: 0.77, b: 0.82, mode: 'growY' });
  addBox(layerGroups.landscape, 5.8, 1.3, 0.14, -0.9, 0.65, 9.5, mat.teak, { a: 0.78, b: 0.83, mode: 'slideX', offset: -4.2 });

  // Sleek Minimalist Architectural SUV parked in Driveway!
  const car = new THREE.Group();
  car.position.set(-10.2, 0.1, 5.2);
  const cLower = new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.72, 4.55), mat.carBody);
  cLower.position.y = 0.68; cLower.castShadow = true; car.add(cLower);
  const cCabin = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.62, 2.55), mat.carGlass);
  cCabin.position.set(0, 1.28, -0.25); cCabin.castShadow = true; car.add(cCabin);
  const cRoof = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.09, 2.35), mat.carBody);
  cRoof.position.set(0, 1.6, -0.25); car.add(cRoof);
  [[-0.95, 1.35], [0.95, 1.35], [-0.95, -1.35], [0.95, -1.35]].forEach(([wx, wz]) => {
    const wh = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.24, 16), mat.steelDark);
    wh.rotation.z = Math.PI / 2;
    wh.position.set(wx, 0.38, wz);
    car.add(wh);
  });
  [-0.68, 0.68].forEach((hx) => {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.1, 0.06), mat.carHeadlight);
    hl.position.set(hx, 0.78, 2.28);
    car.add(hl);
  });
  layerGroups.landscape.add(car);
  parts.push({ mesh: car, a: 0.87, b: 0.94, mode: 'slideZ', basePos: car.position.clone(), baseScale: car.scale.clone(), offset: 5.5, h: 1.6 });

  // Multi-Branch Organic Bengaluru Rain Trees
  const treeMeshes = [];
  function createRainTree(x, z, scale = 1, aStart = 0.84) {
    const tree = new THREE.Group();
    tree.position.set(x, 0, z);

    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.16 * scale, 0.32 * scale, 2.8 * scale, 8), mat.trunk);
    trunk.position.y = 1.4 * scale;
    trunk.rotation.z = (Math.random() - 0.5) * 0.08;
    trunk.castShadow = true;
    tree.add(trunk);

    // 3 angled secondary branches
    for (let b = 0; b < 3; b++) {
      const ang = (b / 3) * Math.PI * 2 + 0.4;
      const br = new THREE.Mesh(new THREE.CylinderGeometry(0.07 * scale, 0.13 * scale, 1.8 * scale, 6), mat.trunk);
      br.position.set(Math.cos(ang) * 0.5 * scale, 2.75 * scale, Math.sin(ang) * 0.5 * scale);
      br.rotation.z = Math.cos(ang) * -0.58;
      br.rotation.x = Math.sin(ang) * 0.58;
      tree.add(br);
    }

    const puffs = [
      [0, 3.6, 0, 1.7, mat.foliage1],
      [-1.15, 3.15, 0.65, 1.15, mat.foliage2],
      [1.1, 3.25, -0.5, 1.25, mat.foliage1],
      [0.15, 4.25, 0.55, 1.05, mat.foliage3],
      [-0.4, 3.4, -0.95, 1.08, mat.foliage2]
    ];
    puffs.forEach(([px, py, pz, r, fmat]) => {
      const pf = new THREE.Mesh(new THREE.IcosahedronGeometry(r * scale, 1), fmat);
      pf.position.set(px * scale, py * scale, pz * scale);
      pf.scale.y = 0.62;
      pf.castShadow = true;
      pf.receiveShadow = true;
      tree.add(pf);
    });
    layerGroups.landscape.add(tree);
    treeMeshes.push(tree);
    parts.push({ mesh: tree, a: aStart, b: Math.min(0.95, aStart + 0.08), mode: 'pop', basePos: tree.position.clone(), baseScale: tree.scale.clone(), h: 4 * scale });
  }

  // Tall Slender Tropical Palm Tree
  function createPalm(x, z, scale = 1, aStart = 0.86) {
    const palm = new THREE.Group();
    palm.position.set(x, 0, z);
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.11 * scale, 0.19 * scale, 5.2 * scale, 7), mat.trunk);
    stem.position.y = 2.6 * scale;
    stem.rotation.z = 0.06;
    stem.castShadow = true;
    palm.add(stem);
    for (let f = 0; f < 7; f++) {
      const ang = (f / 7) * Math.PI * 2;
      const frond = new THREE.Mesh(new THREE.ConeGeometry(0.45 * scale, 2.5 * scale, 4), f % 2 === 0 ? mat.foliage2 : mat.foliage3);
      frond.position.set(Math.cos(ang) * 1.15 * scale, 5.1 * scale, Math.sin(ang) * 1.15 * scale);
      frond.rotation.z = -Math.cos(ang) * 1.15;
      frond.rotation.x = Math.sin(ang) * 1.15;
      frond.scale.y = 0.9;
      palm.add(frond);
    }
    layerGroups.landscape.add(palm);
    treeMeshes.push(palm);
    parts.push({ mesh: palm, a: aStart, b: Math.min(0.95, aStart + 0.07), mode: 'pop', basePos: palm.position.clone(), baseScale: palm.scale.clone(), h: 5 * scale });
  }

  createRainTree(-12.2, -1.6, 1.45, 0.83);
  createRainTree(-10.6, -6.2, 1.2, 0.85);
  createRainTree(9.9, -2.5, 1.38, 0.85);
  createRainTree(10.2, 6.2, 1.0, 0.88);
  createRainTree(-1.8, -7.8, 1.3, 0.87);
  createPalm(8.4, 2.2, 1.05, 0.86);
  createPalm(-7.8, 6.8, 0.88, 0.88);

  [[-6.8, 4.9], [-6.8, 6.4], [7.9, 4.1], [7.9, 5.6], [7.9, 7.1], [-12.6, 3.2], [-12.6, 7.2]].forEach(([bx, bz], i) => {
    const bush = new THREE.Mesh(new THREE.IcosahedronGeometry(0.55 + (i % 2) * 0.16, 1), i % 2 === 0 ? mat.foliage1 : mat.foliage2);
    bush.position.set(bx, 0.45, bz);
    bush.scale.y = 0.72;
    bush.castShadow = true;
    layerGroups.landscape.add(bush);
    parts.push({ mesh: bush, a: 0.85 + i * 0.008, b: 0.92 + i * 0.008, mode: 'pop', basePos: bush.position.clone(), baseScale: bush.scale.clone(), h: 0.7 });
  });

  // Glowing garden path bollards
  [-3.8, -5.8, 3.8, 6.2].forEach((lx) => {
    addBox(layerGroups.landscape, 0.12, 0.56, 0.12, lx, 0.34, 8.2, mat.steelDark, { a: 0.88, b: 0.93, mode: 'growY' });
    addBox(layerGroups.landscape, 0.14, 0.1, 0.14, lx, 0.58, 8.2, mat.ledDot, { a: 0.88, b: 0.93, mode: 'pop', castShadow: false });
  });

  /* ------------------------------------------------------------------------
     Cinematic Drone Camera Keyframes
     ------------------------------------------------------------------------ */
  const camKeyframes = [
    { p: 0.0, pos: [23, 14.5, 24], look: [0.5, 1.2, 0.4] },
    { p: 0.16, pos: [17, 7.6, 17.5], look: [0, 0.8, 0.8] },
    { p: 0.32, pos: [-16, 6.4, 17.5], look: [0, 2.5, -0.4] },
    { p: 0.48, pos: [13.5, 4.4, 15.8], look: [0.5, 2.0, 0.6] },
    { p: 0.64, pos: [-16, 8.8, 19], look: [-0.4, 3.8, 0.2] },
    { p: 0.78, pos: [15.8, 6.4, 18.2], look: [-0.5, 3.8, 0.4] },
    { p: 0.9, pos: [19.5, 10.4, 22.8], look: [-0.6, 3.6, 0.6] },
    { p: 1.0, pos: [14.6, 5.1, 20.5], look: [-0.8, 3.2, 0.8] }
  ];

  function sampleCamera(progress) {
    let k0 = camKeyframes[0];
    let k1 = camKeyframes[camKeyframes.length - 1];
    for (let i = 0; i < camKeyframes.length - 1; i++) {
      if (progress >= camKeyframes[i].p && progress <= camKeyframes[i + 1].p) {
        k0 = camKeyframes[i]; k1 = camKeyframes[i + 1]; break;
      }
    }
    const t = easeInOutCubic(range(progress, k0.p, k1.p));
    return {
      pos: new THREE.Vector3(lerp(k0.pos[0], k1.pos[0], t), lerp(k0.pos[1], k1.pos[1], t), lerp(k0.pos[2], k1.pos[2], t)),
      look: new THREE.Vector3(lerp(k0.look[0], k1.look[0], t), lerp(k0.look[1], k1.look[1], t), lerp(k0.look[2], k1.look[2], t))
    };
  }

  /* ------------------------------------------------------------------------
     Atmosphere Presets (Day → Golden Hour Sunset → Starry Blue-Hour Twilight)
     ------------------------------------------------------------------------ */
  const LIGHT_PRESETS = {
    day: {
      top: new THREE.Color(0x6c9bca),
      horizon: new THREE.Color(0xeee5d8),
      bottom: new THREE.Color(0xc2b29d),
      fog: new THREE.Color(0xe6dfd3),
      sunDir: new THREE.Vector3(0.55, 0.58, -0.6),
      sunPos: new THREE.Vector3(18, 24, 13),
      sunColor: new THREE.Color(0xfff4e0),
      sunInt: 2.45,
      sunGlow: 0.42,
      hemiSky: new THREE.Color(0xdce8f4),
      hemiInt: 0.82,
      cloudCol: new THREE.Color(0xffffff),
      cloudOp: 0.68,
      stars: 0.0,
      glow: 0.0,
      moteCol: new THREE.Color(0xffe1b5),
      exposure: 1.05
    },
    golden: {
      top: new THREE.Color(0x4b5c80),
      horizon: new THREE.Color(0xf0b17f),
      bottom: new THREE.Color(0x8a6452),
      fog: new THREE.Color(0xdfb38e),
      sunDir: new THREE.Vector3(-0.78, 0.24, -0.58),
      sunPos: new THREE.Vector3(-22, 9.2, 11),
      sunColor: new THREE.Color(0xffb26b),
      sunInt: 2.75,
      sunGlow: 0.95,
      hemiSky: new THREE.Color(0xffcda0),
      hemiInt: 0.58,
      cloudCol: new THREE.Color(0xffcfa8),
      cloudOp: 0.62,
      stars: 0.08,
      glow: 0.72,
      moteCol: new THREE.Color(0xffc982),
      exposure: 1.06
    },
    twilight: {
      top: new THREE.Color(0x0b1220),
      horizon: new THREE.Color(0x23334e),
      bottom: new THREE.Color(0x0f1520),
      fog: new THREE.Color(0x162030),
      sunDir: new THREE.Vector3(-0.52, 0.34, -0.78),
      sunPos: new THREE.Vector3(-18, 12, -16),
      sunColor: new THREE.Color(0x7ca0d0),
      sunInt: 0.68,
      sunGlow: 0.18,
      hemiSky: new THREE.Color(0x293e5e),
      hemiInt: 0.45,
      cloudCol: new THREE.Color(0x3a4962),
      cloudOp: 0.38,
      stars: 0.92,
      glow: 2.65,
      moteCol: new THREE.Color(0xffcf78),
      exposure: 1.22
    }
  };

  /* ------------------------------------------------------------------------
     State & Input Controls
     ------------------------------------------------------------------------ */
  let targetScrollProgress = 0;
  let currentScrollProgress = 0;
  let lightOverride = 'auto';
  let explodeTarget = 0;
  let explodeCurrent = 0;
  let orbitMode = false;
  let orbitYaw = 0.72;
  let orbitPitch = 0.32;
  let orbitDist = 26;
  let isDragging = false;
  let lastPtrX = 0;
  let lastPtrY = 0;
  let pointerParallaxX = 0;
  let pointerParallaxY = 0;
  let activeStageIdx = -1;
  let stageVisible = true;
  let dirtyFrames = 20;
  let lastIdleFrame = 0;

  renderer.shadowMap.needsUpdate = true;
  const wake = (f = 24) => { dirtyFrames = Math.max(dirtyFrames, f); };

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
    orbitYaw -= (e.clientX - lastPtrX) * 0.0075;
    orbitPitch = clamp(orbitPitch + (e.clientY - lastPtrY) * 0.006, 0.08, 1.15);
    lastPtrX = e.clientX;
    lastPtrY = e.clientY;
    wake(8);
  });

  window.addEventListener('pointerup', () => { isDragging = false; });

  canvas.addEventListener('wheel', (e) => {
    if (!orbitMode) return;
    e.preventDefault();
    orbitDist = clamp(orbitDist + e.deltaY * 0.015, 11, 42);
    wake(8);
  }, { passive: false });

  window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
    wake(6);
  }, { passive: true });

  /* ------------------------------------------------------------------------
     Main Render Loop
     ------------------------------------------------------------------------ */
  const clock = new THREE.Clock();
  const baseWaterPos = waterMesh.geometry.attributes.position.array.slice();
  const tmpTop = new THREE.Color();
  const tmpHor = new THREE.Color();
  const tmpBot = new THREE.Color();
  const tmpFog = new THREE.Color();
  const tmpSunC = new THREE.Color();
  const tmpHemiC = new THREE.Color();
  const tmpCloudC = new THREE.Color();
  const tmpMoteC = new THREE.Color();
  const tmpSunDir = new THREE.Vector3();
  const tmpSunPos = new THREE.Vector3();
  const tmpCamPos = new THREE.Vector3();
  const tmpLook = new THREE.Vector3();

  function animate(now = 0) {
    requestAnimationFrame(animate);
    if (!stageVisible) return;

    const pDelta = Math.abs(targetScrollProgress - currentScrollProgress);
    const eDelta = Math.abs(explodeTarget - explodeCurrent);
    const transitioning = pDelta > 0.0008 || eDelta > 0.002 || isDragging || dirtyFrames > 0;

    if (!transitioning) {
      if (isSoftwareGL) return;
      if (now - lastIdleFrame < 50) return;
      lastIdleFrame = now;
    } else if (dirtyFrames > 0) {
      dirtyFrames -= 1;
    }

    const t = clock.getElapsedTime();
    const rate = isSoftwareGL ? 0.36 : 0.14;
    const prevP = currentScrollProgress;
    const prevE = explodeCurrent;

    currentScrollProgress = lerp(currentScrollProgress, targetScrollProgress, rate);
    explodeCurrent = lerp(explodeCurrent, explodeTarget, rate);
    if (Math.abs(targetScrollProgress - currentScrollProgress) < 0.0008) currentScrollProgress = targetScrollProgress;
    if (Math.abs(explodeTarget - explodeCurrent) < 0.002) explodeCurrent = explodeTarget;
    const p = currentScrollProgress;
    const geomChanged = Math.abs(p - prevP) > 0.0004 || Math.abs(explodeCurrent - prevE) > 0.001;

    // 1. Update every villa piece transform
    for (let i = 0; i < parts.length; i++) {
      const part = parts[i];
      const raw = range(p, part.a, part.b);
      if (raw <= 0.001) { part.mesh.visible = false; continue; }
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

    // 2. Animated Tower Crane & Retracting Scaffolding Choreography
    const craneVis = 1 - range(p, 0.85, 0.94);
    crane.visible = craneVis > 0.02;
    if (crane.visible) {
      crane.scale.setScalar(Math.max(0.01, easeOutCubic(craneVis)));
      craneTop.rotation.y = 0.42 + p * 2.1 + Math.sin(t * 0.35) * 0.04;
      const hookLen = 2.8 + Math.sin(p * Math.PI * 3.5) * 2.6 + 2.6;
      trolley.position.x = -7.2 - Math.sin(p * Math.PI * 2) * 3.4;
      hookLine.scale.y = hookLen;
      hookBlock.position.y = -hookLen;
    }
    const scaffIn = range(p, 0.24, 0.34);
    const scaffOut = 1 - range(p, 0.69, 0.77);
    const scaffK = Math.min(scaffIn, scaffOut);
    scaffold.visible = scaffK > 0.02;
    if (scaffold.visible) {
      scaffold.scale.y = Math.max(0.01, easeOutCubic(scaffK));
      scaffold.position.y = -(1 - scaffK) * 0.5;
    }

    // Blueprint grid fade
    const gridFade = 1 - range(p, 0.24, 0.42);
    gridHelper.visible = gridFade > 0.02;
    gridHelper.material.opacity = gridFade * 0.56;
    surveyLine.visible = gridFade > 0.02;

    // 3. Vertical Explode cutaway (boundary wall stays grounded!)
    layerGroups.frame.position.y = explodeCurrent * 1.9;
    layerGroups.level1.position.y = explodeCurrent * 2.1;
    layerGroups.level2.position.y = explodeCurrent * 4.4;
    layerGroups.facade.position.y = explodeCurrent * 4.6;
    layerGroups.roof.position.y = explodeCurrent * 6.8;

    // 4. Living Background Animations (Clouds, Birds, Water, Trees, Motes)
    if (!isSoftwareGL) {
      clouds.forEach((c) => {
        c.userData.angle += c.userData.speed * 0.0022;
        c.position.x = Math.cos(c.userData.angle) * c.userData.dist;
        c.position.z = Math.sin(c.userData.angle) * c.userData.dist;
        c.lookAt(0, c.position.y, 0);
      });
      birds.forEach((b) => {
        const a = t * b.userData.speed + b.userData.phase;
        b.position.set(Math.cos(a) * b.userData.radius, b.userData.height + Math.sin(a * 2) * 0.8, Math.sin(a) * b.userData.radius);
        b.rotation.y = -a;
        const flap = Math.sin(t * 7.5 + b.userData.phase) * 0.45;
        b.userData.lw.rotation.z = flap;
        b.userData.rw.rotation.z = -flap;
      });
      if (waterMesh.visible) {
        const pa = waterMesh.geometry.attributes.position;
        for (let i = 0; i < pa.count; i++) {
          pa.array[i * 3 + 2] = Math.sin(baseWaterPos[i * 3] * 1.45 + t * 2.2) * 0.028 + Math.cos(baseWaterPos[i * 3 + 1] * 1.85 + t * 1.7) * 0.02;
        }
        pa.needsUpdate = true;
      }
      treeMeshes.forEach((tr, i) => {
        if (tr.visible) tr.rotation.z = Math.sin(t * 1.05 + i * 1.4) * 0.018;
      });
      const mp = moteGeo.attributes.position;
      for (let i = 0; i < moteCount; i++) {
        const [bx, by, bz, ph] = moteBase[i];
        mp.array[i * 3] = bx + Math.sin(t * 0.35 + ph) * 0.65;
        mp.array[i * 3 + 1] = by + Math.cos(t * 0.45 + ph * 1.3) * 0.4;
        mp.array[i * 3 + 2] = bz + Math.sin(t * 0.28 + ph * 0.7) * 0.55;
      }
      mp.needsUpdate = true;
    }

    // 5. Sky Dome, Clouds, Stars & Lighting Atmosphere
    let aP = LIGHT_PRESETS.day;
    let bP = LIGHT_PRESETS.day;
    let blend = 0;
    if (lightOverride === 'day') aP = bP = LIGHT_PRESETS.day;
    else if (lightOverride === 'golden') aP = bP = LIGHT_PRESETS.golden;
    else if (lightOverride === 'twilight') aP = bP = LIGHT_PRESETS.twilight;
    else if (p >= 0.66 && p < 0.85) {
      aP = LIGHT_PRESETS.day; bP = LIGHT_PRESETS.golden;
      blend = easeInOutCubic(range(p, 0.66, 0.85));
    } else if (p >= 0.85) {
      aP = LIGHT_PRESETS.golden; bP = LIGHT_PRESETS.twilight;
      blend = easeInOutCubic(range(p, 0.85, 0.99));
    }

    tmpTop.copy(aP.top).lerp(bP.top, blend);
    tmpHor.copy(aP.horizon).lerp(bP.horizon, blend);
    tmpBot.copy(aP.bottom).lerp(bP.bottom, blend);
    tmpFog.copy(aP.fog).lerp(bP.fog, blend);
    tmpSunC.copy(aP.sunColor).lerp(bP.sunColor, blend);
    tmpHemiC.copy(aP.hemiSky).lerp(bP.hemiSky, blend);
    tmpCloudC.copy(aP.cloudCol).lerp(bP.cloudCol, blend);
    tmpMoteC.copy(aP.moteCol).lerp(bP.moteCol, blend);
    tmpSunDir.copy(aP.sunDir).lerp(bP.sunDir, blend);
    tmpSunPos.copy(aP.sunPos).lerp(bP.sunPos, blend);
    const glowFactor = lerp(aP.glow, bP.glow, blend);
    const lb = isSoftwareGL ? 0.55 : 0.14;

    sky.uniforms.uTopColor.value.lerp(tmpTop, lb);
    sky.uniforms.uHorizonColor.value.lerp(tmpHor, lb);
    sky.uniforms.uBottomColor.value.lerp(tmpBot, lb);
    sky.uniforms.uSunDir.value.lerp(tmpSunDir, lb);
    sky.uniforms.uSunColor.value.lerp(tmpSunC, lb);
    sky.uniforms.uSunGlow.value = lerp(sky.uniforms.uSunGlow.value, lerp(aP.sunGlow, bP.sunGlow, blend), lb);
    cloudMat.color.lerp(tmpCloudC, lb);
    cloudMat.opacity = lerp(cloudMat.opacity, lerp(aP.cloudOp, bP.cloudOp, blend), lb);
    starMat.opacity = lerp(starMat.opacity, lerp(aP.stars, bP.stars, blend), lb);
    moteMat.color.lerp(tmpMoteC, lb);
    moteMat.opacity = lerp(moteMat.opacity, glowFactor > 0.8 ? 0.72 : 0.34, lb);

    const sunMoved = sunLight.position.distanceToSquared(tmpSunPos) > 0.08;
    scene.background.lerp(tmpFog, lb);
    fog.color.copy(scene.background);
    sunLight.color.lerp(tmpSunC, lb);
    sunLight.position.lerp(tmpSunPos, lb);
    sunLight.intensity = lerp(sunLight.intensity, lerp(aP.sunInt, bP.sunInt, blend), lb);
    hemiLight.color.lerp(tmpHemiC, lb);
    hemiLight.intensity = lerp(hemiLight.intensity, lerp(aP.hemiInt, bP.hemiInt, blend), lb);
    renderer.toneMappingExposure = lerp(renderer.toneMappingExposure, lerp(aP.exposure, bP.exposure, blend), lb);

    // Interior lights, soffit LEDs, car headlights & pool glow!
    mat.interiorGlow.emissiveIntensity = lerp(mat.interiorGlow.emissiveIntensity, glowFactor, lb);
    mat.ledDot.emissiveIntensity = lerp(mat.ledDot.emissiveIntensity, glowFactor * 1.1, lb);
    mat.carHeadlight.emissiveIntensity = lerp(mat.carHeadlight.emissiveIntensity, glowFactor * 0.9, lb);
    livingPoint.intensity = lerp(livingPoint.intensity, glowFactor * 14, lb);
    diningPoint.intensity = lerp(diningPoint.intensity, glowFactor * 10, lb);
    upperPoint.intensity = lerp(upperPoint.intensity, glowFactor * 12, lb);
    upperLeftPoint.intensity = lerp(upperLeftPoint.intensity, glowFactor * 9, lb);
    poolPoint.intensity = lerp(poolPoint.intensity, glowFactor * 6.0, lb);
    carHeadPoint.intensity = lerp(carHeadPoint.intensity, glowFactor * 4.5, lb);
    mat.water.emissiveIntensity = lerp(mat.water.emissiveIntensity, 0.28 + glowFactor * 0.42, lb);

    if (geomChanged || sunMoved) renderer.shadowMap.needsUpdate = true;

    // 6. Camera Choreography
    const camRate = isSoftwareGL ? 0.36 : 0.14;
    if (orbitMode) {
      tmpCamPos.set(
        Math.sin(orbitYaw) * Math.cos(orbitPitch) * orbitDist,
        Math.sin(orbitPitch) * orbitDist + 1.4,
        Math.cos(orbitYaw) * Math.cos(orbitPitch) * orbitDist
      );
      camera.position.lerp(tmpCamPos, camRate);
      camera.lookAt(0, 2.8 + explodeCurrent * 2.8, 0.4);
    } else {
      const kf = sampleCamera(p);
      kf.pos.x += pointerParallaxX * 1.15 + explodeCurrent * 3.8;
      kf.pos.y += -pointerParallaxY * 0.5 + explodeCurrent * 4.2;
      kf.pos.z += explodeCurrent * 8.5;
      tmpLook.copy(kf.look);
      tmpLook.y += explodeCurrent * 3.4;
      camera.position.lerp(kf.pos, camRate);
      camera.lookAt(tmpLook);
    }

    let idx = 0;
    for (let i = 0; i < BUILD_STAGES.length; i++) {
      if (p >= BUILD_STAGES[i].range[0]) idx = i;
    }
    if (idx !== activeStageIdx) {
      activeStageIdx = idx;
      if (typeof callbacks.onStageChange === 'function') callbacks.onStageChange(idx, BUILD_STAGES[idx], p);
    }
    if (typeof callbacks.onProgress === 'function') {
      callbacks.onProgress(p, glowFactor > 1.15 || lightOverride === 'twilight');
    }

    renderer.render(scene, camera);
  }

  animate();

  return {
    setScrollProgress(p) { targetScrollProgress = clamp(p, 0, 1); wake(20); },
    setLightMode(m) { lightOverride = m; renderer.shadowMap.needsUpdate = true; wake(28); },
    setExplode(en) { explodeTarget = en ? 1 : 0; renderer.shadowMap.needsUpdate = true; wake(28); },
    setVisible(v) { stageVisible = v; if (v) wake(8); },
    setOrbitMode(en) {
      orbitMode = en;
      canvas.style.cursor = en ? 'grab' : 'default';
      if (en) {
        orbitDist = clamp(camera.position.length(), 14, 38);
        orbitYaw = Math.atan2(camera.position.x, camera.position.z);
        orbitPitch = clamp(Math.asin(camera.position.y / orbitDist), 0.16, 0.96);
      }
      wake(18);
    }
  };
}
