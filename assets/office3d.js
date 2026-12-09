import * as THREE from '../vendor/three.module.js';
import { STATUSES, STATUS_COLOR } from './data.js';

const FONT = '"Segoe UI","Noto Kufi Arabic",Tahoma,sans-serif';

/* ---------------- نسيج نصّي ---------------- */
function textTexture(text, opt = {}) {
  const w = opt.w || 512, h = opt.h || 128;
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, w, h);
  if (opt.plate !== false) {
    const pad = opt.pad || 10;
    ctx.fillStyle = opt.bg || 'rgba(8,12,18,0.88)';
    roundRect(ctx, pad, pad, w - pad * 2, h - pad * 2, opt.radius || 26);
    ctx.fill();
    if (opt.accent) {
      ctx.fillStyle = opt.accent;
      roundRect(ctx, w - pad - 14, pad + 10, 8, h - pad * 2 - 20, 4);
      ctx.fill();
    }
    if (opt.border) {
      ctx.strokeStyle = opt.border;
      ctx.lineWidth = 3;
      roundRect(ctx, pad, pad, w - pad * 2, h - pad * 2, opt.radius || 26);
      ctx.stroke();
    }
  }
  ctx.direction = 'rtl';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `${opt.weight || 700} ${opt.size || 52}px ${FONT}`;
  ctx.fillStyle = opt.color || '#eaf6ff';
  if (opt.glow) {
    ctx.shadowColor = opt.glow;
    ctx.shadowBlur = 18;
  }
  ctx.fillText(text, w / 2 + (opt.dx || 0), h / 2 + (opt.dy || 0));
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/* ---------------- لوحة الشاشة ---------------- */
function screenTexture(cols, opt = {}) {
  const w = 1024, h = opt.h || 420;
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const ctx = c.getContext('2d');
  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, '#0a121b');
  bg.addColorStop(1, '#060a10');
  ctx.fillStyle = bg;
  roundRect(ctx, 2, 2, w - 4, h - 4, 20);
  ctx.fill();
  ctx.strokeStyle = '#1d3b4f'; ctx.lineWidth = 3; ctx.stroke();

  ctx.direction = 'rtl';
  ctx.textBaseline = 'top';
  ctx.textAlign = 'center';
  ctx.font = `700 40px ${FONT}`;
  ctx.fillStyle = '#8ef7e4';
  ctx.shadowColor = 'rgba(60,240,215,0.55)';
  ctx.shadowBlur = 16;
  ctx.fillText(opt.title || '', w / 2, 20);
  ctx.shadowBlur = 0;
  if (opt.sub) {
    ctx.font = `600 23px ${FONT}`;
    ctx.fillStyle = '#6f8ba3';
    ctx.fillText(opt.sub, w / 2, 70);
  }
  const list = cols || [];
  const top = 112;
  const colW = (w - 56) / Math.max(list.length, 1);
  list.forEach((col, i) => {
    const x = w - 28 - colW * (i + 1) + 8;
    ctx.fillStyle = 'rgba(18,34,48,0.85)';
    roundRect(ctx, x, top, colW - 16, h - top - 28, 12);
    ctx.fill();
    ctx.fillStyle = col.color || '#3ce0c8';
    ctx.shadowColor = col.color || '#3ce0c8';
    ctx.shadowBlur = 12;
    ctx.fillRect(x + 10, top + 12, colW - 36, 3);
    ctx.shadowBlur = 0;
    ctx.textAlign = 'right';
    ctx.font = `700 25px ${FONT}`;
    ctx.fillStyle = '#dcecf8';
    ctx.fillText(col.name, x + colW - 28, top + 24);
    ctx.font = `700 32px ${FONT}`;
    ctx.fillStyle = col.color || '#3ce0c8';
    ctx.fillText(String(col.count), x + 44, top + 22);
    ctx.font = `500 19px ${FONT}`;
    ctx.fillStyle = '#8ba6bd';
    (col.items || []).slice(0, 3).forEach((it, j) => {
      const t = it.length > 26 ? it.slice(0, 25) + '…' : it;
      ctx.fillText(t, x + colW - 28, top + 74 + j * 28);
    });
  });
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/* ---------------- بيئة الانعكاس ---------------- */
function buildEnv(renderer) {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 256;
  const ctx = c.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 0, 256);
  g.addColorStop(0, '#0a0f16');
  g.addColorStop(0.45, '#1b2530');
  g.addColorStop(1, '#04070b');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 256);
  ctx.fillStyle = 'rgba(70,240,215,0.9)';
  ctx.fillRect(20, 108, 190, 8);
  ctx.fillStyle = 'rgba(255,186,92,0.85)';
  ctx.fillRect(300, 116, 160, 7);
  ctx.fillStyle = 'rgba(120,170,255,0.3)';
  ctx.fillRect(0, 42, 512, 3);
  const tex = new THREE.CanvasTexture(c);
  tex.mapping = THREE.EquirectangularReflectionMapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  const pmrem = new THREE.PMREMGenerator(renderer);
  const env = pmrem.fromEquirectangular(tex).texture;
  pmrem.dispose();
  tex.dispose();
  return env;
}

const DEPT_SLOTS = [
  { x: -10.5, z: -6.2 }, { x: -3.5, z: -6.2 }, { x: 3.5, z: -6.2 }, { x: 10.5, z: -6.2 },
  { x: -10.5, z: -0.6 }, { x: -3.5, z: -0.6 }, { x: 3.5, z: -0.6 }, { x: 10.5, z: -0.6 },
];

const TEAL = 0x35f0d0;
const AMBER = 0xffb347;

export function createOffice(canvas, opts = {}) {
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'default' });
  } catch (e) {
    return null;
  }
  if (!renderer) return null;
  const narrow = () => window.innerWidth < 700;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, narrow() ? 1.6 : 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#05070b');
  scene.fog = new THREE.Fog('#05070b', 85, 190);
  scene.environment = buildEnv(renderer);
  scene.environmentIntensity = 1.25;

  const camera = new THREE.PerspectiveCamera(46, 1, 0.1, 200);
  const target = new THREE.Vector3(0, 1.5, -1.5);
  const goal = { target: target.clone(), radius: 26, theta: 0.0, phi: 0.9 };
  const cur = { radius: 26, theta: 0.0, phi: 0.9 };

  /* ---------- إضاءة ---------- */
  scene.add(new THREE.HemisphereLight(0x4a6280, 0x0a1018, 1.5));
  const key = new THREE.DirectionalLight(0xd6e8ff, 1.35);
  key.position.set(7, 15, 11);
  scene.add(key);
  const tealLight = new THREE.PointLight(TEAL, 130, 38, 2);
  tealLight.position.set(-9.5, 3.6, -2.5);
  scene.add(tealLight);
  const amberLight = new THREE.PointLight(AMBER, 110, 34, 2);
  amberLight.position.set(9.5, 3.4, 1.5);
  scene.add(amberLight);
  const coolFill = new THREE.PointLight(0x9cc6ff, 40, 30, 2);
  coolFill.position.set(0, 5.2, 8.5);
  scene.add(coolFill);
  const recLight = new THREE.PointLight(0xd8f6ff, 45, 15, 2);
  recLight.position.set(-10.5, 3.4, 4.6);
  scene.add(recLight);
  const meetLight = new THREE.PointLight(AMBER, 65, 14, 2);
  meetLight.position.set(9.6, 2.9, 4.8);
  scene.add(meetLight);

  /* ---------- أرضية ---------- */
  const floorMat = new THREE.MeshStandardMaterial({
    color: 0x22282f, roughness: 0.3, metalness: 0.55, envMapIntensity: 1.2,
  });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(30, 20), floorMat);
  floor.rotation.x = -Math.PI / 2;
  scene.add(floor);

  const grid = new THREE.GridHelper(30, 30, 0x1a3a48, 0x121c26);
  grid.position.y = 0.012;
  grid.material.opacity = 0.22;
  grid.material.transparent = true;
  scene.add(grid);

  // برك ضوء ناعمة على الأرض (تأثير انعكاس رخيص)
  const poolTex = (() => {
    const c = document.createElement('canvas');
    c.width = 256; c.height = 256;
    const ctx = c.getContext('2d');
    const g = ctx.createRadialGradient(128, 128, 4, 128, 128, 126);
    g.addColorStop(0, 'rgba(255,255,255,0.85)');
    g.addColorStop(0.45, 'rgba(255,255,255,0.16)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 256);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  })();
  function lightPool(x, z, color, sx, sz, op) {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(sx, sz),
      new THREE.MeshBasicMaterial({ map: poolTex, color, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    m.rotation.x = -Math.PI / 2;
    m.position.set(x, 0.03, z);
    scene.add(m);
  }
  lightPool(-9.5, -2.5, TEAL, 18, 15, 0.26);
  lightPool(9.5, 1.5, AMBER, 17, 14, 0.30);
  lightPool(-10.5, 5.6, TEAL, 8, 6.5, 0.10);
  lightPool(9.6, 4.8, AMBER, 8, 6.5, 0.13);

  /* ---------- حوائط + نيون ---------- */
  const wallMat = new THREE.MeshStandardMaterial({ color: 0x252c35, roughness: 0.66, metalness: 0.32 });
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(30, 5.6, 0.4), wallMat);
  backWall.position.set(0, 2.8, -9.6);
  scene.add(backWall);
  const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.4, 5.6, 20), wallMat);
  leftWall.position.set(-14.8, 2.8, 0);
  scene.add(leftWall);

  const metalMat = new THREE.MeshStandardMaterial({ color: 0x2a3038, roughness: 0.35, metalness: 0.9 });
  const neonTeal = new THREE.MeshBasicMaterial({ color: TEAL });
  const neonAmber = new THREE.MeshBasicMaterial({ color: AMBER });
  const neonSoft = new THREE.MeshBasicMaterial({ color: 0x8fd8ff });

  function neonBar(mat, w, h, d, x, y, z, ry = 0) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z);
    m.rotation.y = ry;
    scene.add(m);
    return m;
  }
  // شرائط نيون أفقية على الحائط الخلفي
  neonBar(neonTeal, 29, 0.06, 0.06, 0, 5.25, -9.36);
  neonBar(neonAmber, 12, 0.05, 0.05, 7.6, 0.16, -9.36);
  neonBar(neonTeal, 0.06, 5.0, 0.06, -14.56, 2.6, -4.2);
  // أعمدة معدنية رأسية
  for (let i = 0; i < 6; i++) {
    const rib = new THREE.Mesh(new THREE.BoxGeometry(0.08, 5.2, 0.1), metalMat);
    rib.position.set(-13 + i * 5.2, 2.6, -9.36);
    scene.add(rib);
  }

  // شرائط إضاءة على الحوائط
  const stripMat = new THREE.MeshBasicMaterial({ color: 0x8fe9e0, transparent: true, opacity: 0.55 });
  [3.05].forEach((y, i) => {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(28, 0.05, 0.05), stripMat);
    bar.position.set(0, y, -9.6 + 0.25);
    scene.add(bar);
  });
  [-14.7, 14.7].forEach((x) => {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 17), stripMat);
    bar.position.set(x, 2.6, 0);
    scene.add(bar);
  });

  /* ---------- الاستقبال ---------- */
  const reception = new THREE.Group();
  const stoneMat = new THREE.MeshStandardMaterial({ color: 0x39414c, roughness: 0.28, metalness: 0.55 });
  const counter = new THREE.Mesh(new THREE.BoxGeometry(4.4, 1.1, 1.2), stoneMat);
  counter.position.set(0, 0.55, 0);
  reception.add(counter);
  const counterTop = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.1, 1.35), new THREE.MeshStandardMaterial({ color: 0x39424d, roughness: 0.45, metalness: 0.15 }));
  counterTop.position.set(0, 1.14, 0);
  reception.add(counterTop);
  const counterGlow = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.05, 1.22), neonAmber);
  counterGlow.position.set(0, 0.06, 0);
  reception.add(counterGlow);
  const counterFace = new THREE.Mesh(new THREE.BoxGeometry(4.3, 0.05, 0.04), new THREE.MeshBasicMaterial({ color: 0x5ff0dd }));
  counterFace.position.set(0, 0.78, 0.62);
  reception.add(counterFace);
  const recSign = new THREE.Mesh(
    new THREE.PlaneGeometry(2.9, 0.72),
    new THREE.MeshBasicMaterial({
      map: textTexture('الاستقبال', { w: 512, h: 128, size: 56, color: '#0a0f14', bg: '#35f0d0', accent: null, glow: null, pad: 12 }),
      transparent: true,
    })
  );
  recSign.position.set(0, 1.55, 0.05);
  reception.add(recSign);
  reception.position.set(-10.5, 0, 5.6);
  scene.add(reception);

  /* ---------- ركن الجلوس ---------- */
  const lounge = new THREE.Group();
  const sofaMat = new THREE.MeshStandardMaterial({ color: 0x2b333d, roughness: 0.85, metalness: 0.1 });
  [[-2.6, 0.55, 0, 0], [2.6, 0.55, 0, 0]].forEach(([x, y, z]) => {
    const sofa = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.55, 1.15), sofaMat);
    sofa.position.set(x, y * 0.55, 0);
    lounge.add(sofa);
    const back = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.75, 0.25), sofaMat);
    back.position.set(x, 0.62, 0.5);
    lounge.add(back);
  });
  const cTable = new THREE.Mesh(
    new THREE.CylinderGeometry(0.95, 0.95, 0.08, 24),
    new THREE.MeshStandardMaterial({ color: 0x3a434f, roughness: 0.15, metalness: 0.8 })
  );
  cTable.position.set(0, 0.42, 0);
  lounge.add(cTable);
  const cLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.12, 0.42, 12), metalMat);
  cLeg.position.set(0, 0.21, 0);
  lounge.add(cLeg);
  const cGlow = new THREE.Mesh(
    new THREE.RingGeometry(1.0, 1.12, 32),
    new THREE.MeshBasicMaterial({ color: TEAL, transparent: true, opacity: 0.5, side: THREE.DoubleSide })
  );
  cGlow.rotation.x = -Math.PI / 2;
  cGlow.position.set(0, 0.03, 0);
  lounge.add(cGlow);

  // نباتات
  function plant(x, z, sc = 1) {
    const g = new THREE.Group();
    const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.24, 0.42, 12), new THREE.MeshStandardMaterial({ color: 0x2f3742, roughness: 0.6, metalness: 0.4 }));
    pot.position.y = 0.21;
    g.add(pot);
    const leafMat = new THREE.MeshStandardMaterial({ color: 0x1f6b52, roughness: 0.9, emissive: 0x0b2a20, emissiveIntensity: 0.6 });
    [[0.85, 0.42], [1.15, 0.32], [0.65, 0.3]].forEach(([h, r], i) => {
      const leaf = new THREE.Mesh(new THREE.ConeGeometry(r, h, 7), leafMat);
      leaf.position.y = 0.42 + h / 2 + i * 0.08;
      leaf.rotation.y = i;
      g.add(leaf);
    });
    g.position.set(x, 0, z);
    g.scale.setScalar(sc);
    return g;
  }
  [[-12.6, 8.4], [12.4, -3.2]].forEach(([x, z]) => scene.add(plant(x, z, 1.15)));
  lounge.add(plant(-4.6, 1.1, 0.9), plant(4.6, 1.1, 0.9));
  lounge.position.set(0, 0, 5.0);
  lounge.scale.setScalar(0.92);
  scene.add(lounge);

  /* ---------- غرفة الاجتماعات (زجاج) ---------- */
  const meeting = new THREE.Group();
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0x9fd8ff, roughness: 0.06, metalness: 0.9, transparent: true, opacity: 0.13,
    envMapIntensity: 1.6, side: THREE.DoubleSide, depthWrite: false,
  });
  const room = new THREE.Mesh(new THREE.BoxGeometry(6.4, 2.75, 4.4), glassMat);
  room.position.y = 1.38;
  meeting.add(room);
  const frameMat = new THREE.MeshStandardMaterial({ color: 0x39424d, roughness: 0.3, metalness: 0.95 });
  const frames = [
    [6.4, 0.09, 0.09, 0, 2.76, 2.2], [6.4, 0.09, 0.09, 0, 2.76, -2.2],
    [6.4, 0.09, 0.09, 0, 0.02, 2.2], [6.4, 0.09, 0.09, 0, 0.02, -2.2],
    [0.09, 2.8, 0.09, 3.2, 1.38, 2.2], [0.09, 2.8, 0.09, -3.2, 1.38, 2.2],
    [0.09, 2.8, 0.09, 3.2, 1.38, -2.2], [0.09, 2.8, 0.09, -3.2, 1.38, -2.2],
    [6.4, 0.09, 0.09, 0, 2.76, 0], [6.4, 0.06, 0.06, 0, 1.38, 2.2],
  ];
  frames.forEach(([w, h, d, x, y, z]) => {
    const f = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), frameMat);
    f.position.set(x, y, z);
    meeting.add(f);
  });
  const table = new THREE.Mesh(new THREE.BoxGeometry(3.9, 0.14, 1.5), new THREE.MeshStandardMaterial({ color: 0x1d222a, roughness: 0.12, metalness: 0.7 }));
  table.position.y = 0.78;
  meeting.add(table);
  const tableLeg = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.7, 0.9), metalMat);
  tableLeg.position.y = 0.36;
  meeting.add(tableLeg);
  const pendant = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.06, 0.16), neonAmber);
  pendant.position.set(0, 2.5, 0);
  meeting.add(pendant);
  for (let i = 0; i < 6; i++) {
    const chair = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.52, 0.55), new THREE.MeshStandardMaterial({ color: 0x232932, roughness: 0.6, metalness: 0.3 }));
    chair.position.set(-1.3 + (i % 3) * 1.3, 0.26, (i < 3 ? -1 : 1) * 1.05);
    meeting.add(chair);
  }
  const meetSign = new THREE.Mesh(
    new THREE.PlaneGeometry(3.4, 0.62),
    new THREE.MeshBasicMaterial({
      map: textTexture('غرفة الاجتماعات', { w: 768, h: 128, size: 50, color: '#dff2ff', bg: 'rgba(8,14,20,0.86)', border: 'rgba(120,200,255,0.6)' }),
      transparent: true,
    })
  );
  meetSign.position.set(0, 3.35, 0);
  meeting.add(meetSign);
  meeting.position.set(9.6, 0, 4.8);
  scene.add(meeting);

  /* ---------- شاشات على الحائط ---------- */
  function screen(w, h, x, y, z, ry = 0, openView = null) {
    const g = new THREE.Group();
    const panel = new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({ map: screenTexture([], { title: ' ' }) })
    );
    g.add(panel);
    const bezel = new THREE.Mesh(
      new THREE.BoxGeometry(w + 0.18, h + 0.18, 0.12),
      new THREE.MeshStandardMaterial({ color: 0x0b0f14, roughness: 0.4, metalness: 0.8 })
    );
    bezel.position.z = -0.08;
    g.add(bezel);
    const glowEdge = new THREE.Mesh(new THREE.BoxGeometry(w + 0.22, h + 0.22, 0.03), new THREE.MeshBasicMaterial({ color: 0x1d4a5c }));
    glowEdge.position.z = -0.13;
    g.add(glowEdge);
    g.position.set(x, y, z);
    g.rotation.y = ry;
    if (openView) {
      panel.userData.openView = openView;
      bezel.userData.openView = openView;
    }
    scene.add(g);
    return { group: g, panel };
  }
  const taskBoard = screen(7.6, 3.1, -5.4, 3.35, -9.34, 0, 'tasks');
  const projectBoard = screen(7.6, 3.1, 4.6, 3.35, -9.34, 0, 'projects');

  /* ---------- مجموعات متحركة ---------- */
  const zoneGroup = new THREE.Group();
  const avatarGroup = new THREE.Group();
  scene.add(zoneGroup, avatarGroup);

  let zoneSig = '';
  let avatarSig = '';
  const pickables = [taskBoard.panel, projectBoard.panel];

  function disposeNode(n) {
    n.traverse?.((o) => {
      if (o.geometry) o.geometry.dispose();
      if (o.material) {
        if (o.material.map) o.material.map.dispose();
        o.material.dispose();
      }
    });
  }

  function rebuildZones(state) {
    const sig = state.departments.map((d) => d.id + d.name + d.color).join('|');
    if (sig === zoneSig) return;
    zoneSig = sig;
    while (zoneGroup.children.length) disposeNode(zoneGroup.children.pop());
    state.departments.slice(0, 8).forEach((d, i) => {
      const slot = DEPT_SLOTS[i];
      const g = new THREE.Group();
      const col = new THREE.Color(d.color);

      const mat = new THREE.Mesh(
        new THREE.PlaneGeometry(6, 4.4),
        new THREE.MeshStandardMaterial({ color: col.clone().multiplyScalar(0.10), roughness: 0.35, metalness: 0.5, transparent: true, opacity: 0.95 })
      );
      mat.rotation.x = -Math.PI / 2;
      mat.position.y = 0.02;
      mat.userData.deptId = d.id;
      g.add(mat);

      // حدّ مضيء حول مساحة القسم
      const pts = [
        new THREE.Vector3(-3, 0.05, -2.2), new THREE.Vector3(3, 0.05, -2.2),
        new THREE.Vector3(3, 0.05, 2.2), new THREE.Vector3(-3, 0.05, 2.2),
        new THREE.Vector3(-3, 0.05, -2.2),
      ];
      const line = new THREE.Line(
        new THREE.BufferGeometry().setFromPoints(pts),
        new THREE.LineBasicMaterial({ color: col, transparent: true, opacity: 0.85 })
      );
      g.add(line);

      // لافتة القسم على الأرض
      const sign = new THREE.Mesh(
        new THREE.PlaneGeometry(3.05, 0.76),
        new THREE.MeshBasicMaterial({
          map: textTexture(d.name, { w: 512, h: 128, size: 52, color: '#eaf6ff', bg: 'rgba(8,12,18,0.9)', accent: d.color, border: 'rgba(255,255,255,0.10)' }),
          transparent: true,
        })
      );
      sign.rotation.x = -Math.PI / 2;
      sign.position.set(0, 0.06, 1.55);
      g.add(sign);

      // بركة ضوء بلون القسم
      const zp = new THREE.Mesh(
        new THREE.PlaneGeometry(6.4, 4.8),
        new THREE.MeshBasicMaterial({ map: poolTex, color: col, transparent: true, opacity: 0.07, blending: THREE.AdditiveBlending, depthWrite: false })
      );
      zp.rotation.x = -Math.PI / 2;
      zp.position.y = 0.035;
      g.add(zp);

      // مكاتب القسم
      [-1.55, 1.55].forEach((dx) => {
        const desk = new THREE.Group();
        const top = new THREE.Mesh(
          new THREE.BoxGeometry(2.2, 0.09, 1.0),
          new THREE.MeshStandardMaterial({ color: 0x39424e, roughness: 0.3, metalness: 0.6 })
        );
        top.position.y = 0.76;
        desk.add(top);
        [-0.95, 0.95].forEach((lx) => {
          const leg = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.72, 0.85), metalMat);
          leg.position.set(lx, 0.36, 0);
          desk.add(leg);
        });
        const monitor = new THREE.Mesh(
          new THREE.BoxGeometry(0.78, 0.46, 0.04),
          new THREE.MeshStandardMaterial({ color: 0x0a0f14, emissive: new THREE.Color(d.color).multiplyScalar(0.55), emissiveIntensity: 1.1, roughness: 0.3 })
        );
        monitor.position.set(0, 1.06, -0.22);
        desk.add(monitor);
        const stand = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.24, 0.06), metalMat);
        stand.position.set(0, 0.9, -0.22);
        desk.add(stand);
        const chair = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.1, 0.5), new THREE.MeshStandardMaterial({ color: 0x1d232b, roughness: 0.6 }));
        chair.position.set(0, 0.48, 0.72);
        desk.add(chair);
        const back = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.5, 0.08), new THREE.MeshStandardMaterial({ color: 0x1d232b, roughness: 0.6 }));
        back.position.set(0, 0.74, 0.95);
        desk.add(back);
        desk.position.set(dx, 0, -0.85);
        g.add(desk);
      });

      g.position.set(slot.x, 0, slot.z);
      zoneGroup.add(g);
    });
  }

  function avatarColor(m, state) {
    if (m.type === 'owner') return '#ffb347';
    if (m.type === 'assistant') return '#b07cff';
    const d = state.departments.find((x) => x.id === m.deptId);
    return d ? d.color : '#5aa9ff';
  }

  function rebuildAvatars(state) {
    const sig = state.members.map((m) => `${m.id}:${m.name}:${m.deptId}:${m.status}:${m.title}`).join('|') +
      '#' + state.departments.map((d) => d.id + d.color).join('|');
    if (sig === avatarSig) return;
    avatarSig = sig;
    while (avatarGroup.children.length) disposeNode(avatarGroup.children.pop());
    for (let i = pickables.length - 1; i >= 0; i--) {
      if (pickables[i].userData.memberId) pickables.splice(i, 1);
    }

    state.members.forEach((m) => {
      const slotIdx = state.departments.findIndex((d) => d.id === m.deptId);
      const slot = slotIdx >= 0 ? DEPT_SLOTS[slotIdx] : { x: 0, z: 3 };
      const peers = state.members.filter((x) => x.deptId === m.deptId);
      const idx = peers.findIndex((x) => x.id === m.id);
      const spread = (idx - (peers.length - 1) / 2) * 1.3;

      const g = new THREE.Group();
      const col = new THREE.Color(avatarColor(m, state));

      const bodyMat = new THREE.MeshStandardMaterial({ color: col, roughness: 0.45, metalness: 0.35, envMapIntensity: 0.8 });
      const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.27, 0.62, 6, 12), bodyMat);
      body.position.y = 0.66;
      g.add(body);

      const head = new THREE.Mesh(
        new THREE.SphereGeometry(0.23, 18, 14),
        new THREE.MeshStandardMaterial({ color: 0xe8d3bb, roughness: 0.55, metalness: 0.05 })
      );
      head.position.y = 1.38;
      g.add(head);

      // حلقة إضاءة عند القدمين
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(0.3, 0.44, 24),
        new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.55, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false })
      );
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = 0.04;
      g.add(ring);

      const statusColor = m.status === 'متاح' ? TEAL : m.status === 'مشغول' ? AMBER : 0x8fa6bd;
      const dot = new THREE.Mesh(new THREE.SphereGeometry(0.072, 12, 10), new THREE.MeshBasicMaterial({ color: statusColor }));
      dot.position.set(0.28, 1.58, 0);
      g.add(dot);

      const label = new THREE.Mesh(
        new THREE.PlaneGeometry(1.55, 0.39),
        new THREE.MeshBasicMaterial({
          map: textTexture(m.name, { w: 512, h: 128, size: 52, color: '#eaf6ff', bg: 'rgba(6,10,16,0.9)', accent: '#' + col.getHexString(), pad: 14, radius: 30 }),
          transparent: true,
          depthWrite: false,
        })
      );
      label.position.y = 2.08;
      label.userData.billboard = true;
      g.add(label);

      g.position.set(slot.x + spread, 0, slot.z + 0.9);
      g.traverse((o) => { if (o.isMesh || o.isSprite) { o.userData.memberId = m.id; pickables.push(o); } });
      avatarGroup.add(g);
    });
  }

  function refreshBoards(state) {
    const counts = {};
    STATUSES.forEach((s) => { counts[s] = 0; });
    state.tasks.forEach((t) => { counts[t.status] = (counts[t.status] || 0) + 1; });
    const cols = STATUSES.map((s) => ({
      name: s, count: counts[s], color: STATUS_COLOR[s],
      items: state.tasks.filter((t) => t.status === s).slice(0, 3).map((t) => t.title),
    }));
    if (taskBoard.panel.material.map) taskBoard.panel.material.map.dispose();
    taskBoard.panel.material.map = screenTexture(cols, { title: 'لوحة المهام', sub: `${state.tasks.length} مهمة` });
    taskBoard.panel.material.needsUpdate = true;

    const pcols = state.projects.slice(0, 4).map((p) => {
      const list = state.tasks.filter((t) => t.projectId === p.id);
      const done = list.filter((t) => t.status === 'مكتملة').length;
      return { name: p.name, count: `${done}/${list.length}`, color: p.color, items: list.slice(0, 2).map((t) => t.title) };
    });
    if (projectBoard.panel.material.map) projectBoard.panel.material.map.dispose();
    projectBoard.panel.material.map = screenTexture(pcols, { title: 'المشاريع', sub: `${state.projects.length} مشروع` });
    projectBoard.panel.material.needsUpdate = true;
  }

  /* ---------- كاميرا ---------- */
  function applyCamera() {
    cur.radius += (goal.radius - cur.radius) * 0.12;
    cur.theta += (goal.theta - cur.theta) * 0.12;
    cur.phi += (goal.phi - cur.phi) * 0.12;
    target.lerp(goal.target, 0.12);
    const r = cur.radius, p = cur.phi, t = cur.theta;
    camera.position.set(
      target.x + r * Math.sin(p) * Math.sin(t),
      target.y + r * Math.cos(p),
      target.z + r * Math.sin(p) * Math.cos(t)
    );
    camera.lookAt(target);
  }

  let dragging = false, lastX = 0, lastY = 0, moved = 0, pid = null;
  let userMoved = false;
  const pointers = new Map();
  let pinchStart = 0, pinchRadius = 0;

  function onPointerDown(e) {
    canvas.setPointerCapture?.(e.pointerId);
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.size === 1) {
      dragging = true; moved = 0; lastX = e.clientX; lastY = e.clientY; pid = e.pointerId;
    } else if (pointers.size === 2) {
      const [a, b] = [...pointers.values()];
      userMoved = true;
      pinchStart = Math.hypot(a.x - b.x, a.y - b.y);
      pinchRadius = goal.radius;
    }
  }
  function onPointerMove(e) {
    if (!pointers.has(e.pointerId)) return;
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.size === 2) {
      const [a, b] = [...pointers.values()];
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      if (pinchStart > 0) goal.radius = THREE.MathUtils.clamp(pinchRadius * (pinchStart / d), 12, 42);
      return;
    }
    if (!dragging || e.pointerId !== pid) return;
    const dx = e.clientX - lastX, dy = e.clientY - lastY;
    lastX = e.clientX; lastY = e.clientY;
    moved += Math.abs(dx) + Math.abs(dy);
    userMoved = true;
    goal.theta -= dx * 0.005;
    goal.phi = THREE.MathUtils.clamp(goal.phi - dy * 0.004, 0.32, 1.32);
  }
  function onPointerUp(e) {
    pointers.delete(e.pointerId);
    if (pointers.size < 2) pinchStart = 0;
    if (dragging && moved < 8) pick(e);
    dragging = pointers.size > 0;
  }
  function onWheel(e) {
    userMoved = true;
    e.preventDefault();
    goal.radius = THREE.MathUtils.clamp(goal.radius * (1 + Math.sign(e.deltaY) * 0.08), 12, 42);
  }

  const ray = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  function pick(e) {
    const r = canvas.getBoundingClientRect();
    ndc.x = ((e.clientX - r.left) / r.width) * 2 - 1;
    ndc.y = -((e.clientY - r.top) / r.height) * 2 + 1;
    ray.setFromCamera(ndc, camera);
    const hits = ray.intersectObjects(pickables, true);
    if (!hits.length) return;
    const hit = hits[0].object;
    if (hit.userData.memberId) opts.onSelect?.({ kind: 'member', id: hit.userData.memberId });
    else if (hit.userData.deptId) opts.onSelect?.({ kind: 'dept', id: hit.userData.deptId });
    else if (hit.userData.openView) opts.onSelect?.({ kind: 'view', id: hit.userData.openView });
  }

  canvas.addEventListener('pointerdown', onPointerDown);
  canvas.addEventListener('pointermove', onPointerMove);
  canvas.addEventListener('pointerup', onPointerUp);
  canvas.addEventListener('pointercancel', onPointerUp);
  canvas.addEventListener('wheel', onWheel, { passive: false });

  function resize() {
    const parent = canvas.parentElement;
    if (!parent) return;
    const w = parent.clientWidth || 1, h = parent.clientHeight || 1;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    if (w < 700) {
      camera.fov = 58;
      camera.updateProjectionMatrix();
      if (!userMoved) {
        goal.radius = 41;
        goal.phi = 0.46;
        goal.theta = 0.08;
        goal.target.set(0, 1.0, 0);
      }
    } else {
      camera.fov = 46;
      camera.updateProjectionMatrix();
    }
  }
  const ro = new ResizeObserver(resize);
  ro.observe(canvas.parentElement);

  let raf = 0;
  let running = false;
  const clock = new THREE.Clock();
  function loop() {
    if (!running) return;
    const t = clock.getElapsedTime();
    // نبض خفيف في النيون
    const pulse = 0.82 + Math.sin(t * 1.4) * 0.18;
    neonTeal.color.setRGB(0.21 * pulse, 0.94 * pulse, 0.82 * pulse);
    neonAmber.color.setRGB(1.0 * pulse, 0.70 * pulse, 0.28 * pulse);
    tealLight.intensity = 130 * (0.9 + Math.sin(t * 1.1) * 0.1);
    // توجيه اللافتات نحو الكاميرا
    avatarGroup.traverse((o) => {
      if (o.userData && o.userData.billboard) o.quaternion.copy(camera.quaternion);
    });
    applyCamera();
    renderer.render(scene, camera);
    raf = requestAnimationFrame(loop);
  }
  function start() { if (running) return; running = true; resize(); clock.start(); loop(); }
  function stop() { running = false; cancelAnimationFrame(raf); }

  resize();
  applyCamera();

  return {
    update(state) {
      rebuildZones(state);
      rebuildAvatars(state);
      refreshBoards(state);
    },
    focus(kind, id, state) {
      if (kind === 'reset') {
        const narrowView = window.innerWidth < 700;
        goal.target.set(0, narrowView ? 0.4 : 1.2, -1.5);
        goal.radius = narrowView ? 55 : 26;
        goal.theta = 0;
        goal.phi = narrowView ? 0.5 : 0.9;
        return;
      }
      if (kind === 'member' && state) {
        const m = state.members.find((x) => x.id === id);
        const di = state.departments.findIndex((d) => d.id === m?.deptId);
        const slot = DEPT_SLOTS[di] || { x: 0, z: 0 };
        goal.target.set(slot.x, 1.1, slot.z + 0.9);
        goal.radius = 11;
        return;
      }
      if (kind === 'dept' && state) {
        const di = state.departments.findIndex((d) => d.id === id);
        const slot = DEPT_SLOTS[di];
        if (slot) { goal.target.set(slot.x, 1.0, slot.z); goal.radius = 15; }
        return;
      }
      if (kind === 'meeting') { goal.target.set(9.6, 1.2, 4.8); goal.radius = 13; return; }
      if (kind === 'reception') { goal.target.set(-10.5, 1.2, 5.6); goal.radius = 12; return; }
    },
    start, stop, resize,
    dispose() {
      stop();
      ro.disconnect();
      canvas.removeEventListener('pointerdown', onPointerDown);
      canvas.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('pointerup', onPointerUp);
      canvas.removeEventListener('pointercancel', onPointerUp);
      canvas.removeEventListener('wheel', onWheel);
      renderer.dispose();
    },
  };
}
