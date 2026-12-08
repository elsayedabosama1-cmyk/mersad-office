import * as THREE from '../vendor/three.module.js';
import { STATUSES, STATUS_COLOR } from './data.js';

const FONT = '"Segoe UI","Noto Kufi Arabic",Tahoma,sans-serif';

function textTexture(text, opt = {}) {
  const w = opt.w || 512, h = opt.h || 128;
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const ctx = c.getContext('2d');
  if (opt.bg) { ctx.fillStyle = opt.bg; ctx.fillRect(0, 0, w, h); }
  ctx.direction = 'rtl';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `${opt.weight || 700} ${opt.size || 52}px ${FONT}`;
  ctx.fillStyle = opt.color || '#e9effb';
  ctx.fillText(text, w / 2, h / 2 + (opt.dy || 0));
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

function boardTexture(lines, opt = {}) {
  const w = 1024, h = opt.h || 420;
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#0e1930';
  roundRect(ctx, 2, 2, w - 4, h - 4, 22);
  ctx.fill();
  ctx.strokeStyle = '#2b4570'; ctx.lineWidth = 4; ctx.stroke();
  ctx.direction = 'rtl';
  ctx.textBaseline = 'top';
  ctx.textAlign = 'center';
  ctx.font = `700 40px ${FONT}`;
  ctx.fillStyle = '#e9effb';
  ctx.fillText(opt.title || '', w / 2, 22);
  if (opt.sub) {
    ctx.font = `600 24px ${FONT}`;
    ctx.fillStyle = '#95a7c6';
    ctx.fillText(opt.sub, w / 2, 72);
  }
  const cols = lines || [];
  const top = 118;
  const colW = (w - 60) / Math.max(cols.length, 1);
  cols.forEach((col, i) => {
    const x = w - 30 - colW * (i + 1) + 10;
    ctx.fillStyle = '#132442';
    roundRect(ctx, x, top, colW - 18, h - top - 30, 14);
    ctx.fill();
    ctx.fillStyle = col.color || '#5aa9ff';
    ctx.fillRect(x + 10, top + 12, colW - 38, 4);
    ctx.textAlign = 'right';
    ctx.font = `700 27px ${FONT}`;
    ctx.fillStyle = '#e9effb';
    ctx.fillText(col.name, x + colW - 30, top + 24);
    ctx.font = `700 34px ${FONT}`;
    ctx.fillStyle = col.color || '#5aa9ff';
    ctx.fillText(String(col.count), x + 46, top + 22);
    ctx.font = `500 20px ${FONT}`;
    ctx.fillStyle = '#a9bbd8';
    (col.items || []).slice(0, 3).forEach((it, j) => {
      const t = it.length > 26 ? it.slice(0, 25) + '…' : it;
      ctx.fillText(t, x + colW - 30, top + 76 + j * 30);
    });
  });
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

const DEPT_SLOTS = [
  { x: -10.5, z: -6.2 }, { x: -3.5, z: -6.2 }, { x: 3.5, z: -6.2 }, { x: 10.5, z: -6.2 },
  { x: -10.5, z: -0.6 }, { x: -3.5, z: -0.6 }, { x: 3.5, z: -0.6 }, { x: 10.5, z: -0.6 },
];

export function createOffice(canvas, opts = {}) {
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'default' });
  } catch (e) {
    return null;
  }
  if (!renderer) return null;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#0a1020');
  scene.fog = new THREE.Fog('#0a1020', 85, 190);

  const camera = new THREE.PerspectiveCamera(46, 1, 0.1, 200);
  const target = new THREE.Vector3(0, 1.5, -1.5);
  const goal = { target: target.clone(), radius: 26, theta: 0.0, phi: 0.9 };
  const cur = { radius: 26, theta: 0.0, phi: 0.9 };

  // ---- lights
  scene.add(new THREE.HemisphereLight(0x9dc3ff, 0x0a1020, 1.05));
  const dir = new THREE.DirectionalLight(0xffffff, 1.15);
  dir.position.set(9, 16, 12);
  scene.add(dir);
  const fill = new THREE.DirectionalLight(0x7fb0ff, 0.35);
  fill.position.set(-10, 8, -8);
  scene.add(fill);

  // ---- floor & walls
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(30, 20),
    new THREE.MeshLambertMaterial({ color: 0x14203a })
  );
  floor.rotation.x = -Math.PI / 2;
  scene.add(floor);

  const grid = new THREE.GridHelper(30, 30, 0x1d2f4d, 0x16243c);
  grid.position.y = 0.012;
  scene.add(grid);

  const wallMat = new THREE.MeshLambertMaterial({ color: 0x1a2842 });
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(30, 5.4, 0.35), wallMat);
  backWall.position.set(0, 2.7, -9.6);
  scene.add(backWall);
  const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.35, 5.4, 20), wallMat);
  leftWall.position.set(-14.8, 2.7, 0);
  scene.add(leftWall);

  // ---- static furniture: reception + meeting room
  const woodMat = new THREE.MeshLambertMaterial({ color: 0x2a3c5e });
  const glassMat = new THREE.MeshPhongMaterial({ color: 0x5aa9ff, transparent: true, opacity: 0.1, shininess: 90 });

  const reception = new THREE.Group();
  const desk = new THREE.Mesh(new THREE.BoxGeometry(4.2, 1.05, 1.1), woodMat);
  desk.position.set(0, 0.52, 0);
  reception.add(desk);
  const deskTop = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.12, 1.3), new THREE.MeshLambertMaterial({ color: 0x35d6b0 }));
  deskTop.position.set(0, 1.11, 0);
  reception.add(deskTop);
  const receptionSign = new THREE.Sprite(new THREE.SpriteMaterial({
    map: textTexture('الاستقبال', { w: 512, h: 128, size: 62, color: '#0a1020', bg: '#35d6b0' }),
    transparent: true,
  }));
  receptionSign.scale.set(3.4, 0.85, 1);
  receptionSign.position.set(0, 2.2, 0);
  reception.add(receptionSign);
  reception.position.set(-10.5, 0, 5.6);
  scene.add(reception);

  const meeting = new THREE.Group();
  const room = new THREE.Mesh(new THREE.BoxGeometry(6.4, 2.7, 4.4), glassMat);
  room.position.y = 1.35;
  meeting.add(room);
  const roomEdges = new THREE.LineSegments(
    new THREE.EdgesGeometry(new THREE.BoxGeometry(6.4, 2.7, 4.4)),
    new THREE.LineBasicMaterial({ color: 0x4a7dbd })
  );
  roomEdges.position.y = 1.35;
  meeting.add(roomEdges);
  const table = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.14, 1.5), woodMat);
  table.position.y = 0.76;
  meeting.add(table);
  for (let i = 0; i < 6; i++) {
    const chair = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.5, 0.55), new THREE.MeshLambertMaterial({ color: 0x22355a }));
    const side = i < 3 ? -1 : 1;
    const idx = i % 3;
    chair.position.set(-1.2 + idx * 1.2, 0.25, side * 1.05);
    meeting.add(chair);
  }
  const meetingSign = new THREE.Sprite(new THREE.SpriteMaterial({
    map: textTexture('غرفة الاجتماعات', { w: 768, h: 128, size: 52, color: '#dce9ff' }),
    transparent: true,
  }));
  meetingSign.scale.set(4.4, 0.75, 1);
  meetingSign.position.set(0, 3.3, 0);
  meeting.add(meetingSign);
  meeting.position.set(9.6, 0, 4.8);
  scene.add(meeting);

  // ---- boards on walls
  const taskBoard = new THREE.Mesh(
    new THREE.PlaneGeometry(7.6, 3.1),
    new THREE.MeshBasicMaterial({ map: boardTexture([], { title: 'لوحة المهام' }), transparent: false })
  );
  taskBoard.position.set(-5.4, 3.35, -9.38);
  taskBoard.userData.openView = 'tasks';
  scene.add(taskBoard);

  const projectBoard = new THREE.Mesh(
    new THREE.PlaneGeometry(7.6, 3.1),
    new THREE.MeshBasicMaterial({ map: boardTexture([], { title: 'المشاريع' }) })
  );
  projectBoard.position.set(4.6, 3.35, -9.38);
  projectBoard.userData.openView = 'projects';
  scene.add(projectBoard);

  // ---- dynamic groups
  const zoneGroup = new THREE.Group();
  const avatarGroup = new THREE.Group();
  scene.add(zoneGroup, avatarGroup);

  let zoneSig = '';
  let avatarSig = '';
  const pickables = [];

  function rebuildZones(state) {
    const sig = state.departments.map((d) => d.id + d.name + d.color).join('|');
    if (sig === zoneSig) return;
    zoneSig = sig;
    while (zoneGroup.children.length) {
      const ch = zoneGroup.children.pop();
      ch.traverse?.((o) => {
        if (o.geometry) o.geometry.dispose();
        if (o.material) {
          if (o.material.map) o.material.map.dispose();
          o.material.dispose();
        }
      });
    }
    state.departments.slice(0, 8).forEach((d, i) => {
      const slot = DEPT_SLOTS[i];
      const g = new THREE.Group();
      const mat = new THREE.Mesh(
        new THREE.PlaneGeometry(6, 4.4),
        new THREE.MeshLambertMaterial({ color: new THREE.Color(d.color).multiplyScalar(0.22) })
      );
      mat.rotation.x = -Math.PI / 2;
      mat.position.y = 0.02;
      mat.userData.deptId = d.id;
      g.add(mat);

      const edge = new THREE.LineSegments(
        new THREE.EdgesGeometry(new THREE.PlaneGeometry(6, 4.4)),
        new THREE.LineBasicMaterial({ color: new THREE.Color(d.color) })
      );
      edge.rotation.x = -Math.PI / 2;
      edge.position.y = 0.03;
      g.add(edge);

      const sign = new THREE.Mesh(
        new THREE.PlaneGeometry(3.1, 0.78),
        new THREE.MeshBasicMaterial({
          map: textTexture(d.name, { w: 512, h: 128, size: 56, color: '#08111f', bg: d.color }),
          transparent: true,
        })
      );
      sign.rotation.x = -Math.PI / 2;
      sign.position.set(0, 0.06, 1.55);
      g.add(sign);

      g.position.set(slot.x, 0, slot.z);
      zoneGroup.add(g);
    });
  }

  function avatarColor(m, state) {
    if (m.type === 'owner') return '#f5b642';
    if (m.type === 'assistant') return '#b07cff';
    const d = state.departments.find((x) => x.id === m.deptId);
    return d ? d.color : '#5aa9ff';
  }

  function rebuildAvatars(state) {
    const sig = state.members.map((m) => `${m.id}:${m.name}:${m.deptId}:${m.status}:${m.title}`).join('|') +
      '#' + state.departments.map((d) => d.id + d.color).join('|');
    if (sig === avatarSig) return;
    avatarSig = sig;
    while (avatarGroup.children.length) {
      const ch = avatarGroup.children.pop();
      ch.traverse?.((o) => {
        if (o.geometry) o.geometry.dispose();
        if (o.material) {
          if (o.material.map) o.material.map.dispose();
          o.material.dispose();
        }
      });
    }
    for (let i = pickables.length - 1; i >= 0; i--) pickables.splice(i, 1);

    state.members.forEach((m) => {
      const slotIdx = state.departments.findIndex((d) => d.id === m.deptId);
      const slot = slotIdx >= 0 ? DEPT_SLOTS[slotIdx] : { x: 0, z: 3 };
      const peers = state.members.filter((x) => x.deptId === m.deptId);
      const idx = peers.findIndex((x) => x.id === m.id);
      const spread = (idx - (peers.length - 1) / 2) * 1.25;

      const g = new THREE.Group();
      const col = new THREE.Color(avatarColor(m, state));
      const body = new THREE.Mesh(
        new THREE.CylinderGeometry(0.26, 0.33, 0.95, 12),
        new THREE.MeshLambertMaterial({ color: col })
      );
      body.position.y = 0.62;
      g.add(body);
      const head = new THREE.Mesh(
        new THREE.SphereGeometry(0.22, 16, 12),
        new THREE.MeshLambertMaterial({ color: 0xf0d9bd })
      );
      head.position.y = 1.33;
      g.add(head);
      const statusColor = m.status === 'متاح' ? 0x35d6b0 : m.status === 'مشغول' ? 0xf5b642 : 0x95a7c6;
      const dot = new THREE.Mesh(
        new THREE.SphereGeometry(0.075, 10, 8),
        new THREE.MeshBasicMaterial({ color: statusColor })
      );
      dot.position.set(0.26, 1.55, 0);
      g.add(dot);

      const label = new THREE.Sprite(new THREE.SpriteMaterial({
        map: textTexture(m.name, { w: 512, h: 128, size: 50, color: '#eaf1ff', bg: 'rgba(10,16,32,0.85)' }),
        transparent: true,
      }));
      label.scale.set(2.1, 0.52, 1);
      label.position.y = 1.95;
      g.add(label);

      g.position.set(slot.x + spread, 0, slot.z + 0.9);
      g.traverse((o) => { if (o.isMesh || o.isSprite) { o.userData.memberId = m.id; pickables.push(o); } });
      avatarGroup.add(g);
    });
    pickables.push(taskBoard, projectBoard);
  }

  function refreshBoards(state) {
    const counts = {};
    STATUSES.forEach((s) => { counts[s] = 0; });
    state.tasks.forEach((t) => { counts[t.status] = (counts[t.status] || 0) + 1; });
    const cols = STATUSES.map((s) => ({
      name: s, count: counts[s], color: STATUS_COLOR[s],
      items: state.tasks.filter((t) => t.status === s).slice(0, 3).map((t) => t.title),
    }));
    if (taskBoard.material.map) taskBoard.material.map.dispose();
    taskBoard.material.map = boardTexture(cols, { title: 'لوحة المهام', sub: `${state.tasks.length} مهمة` });
    taskBoard.material.needsUpdate = true;

    const pcols = state.projects.slice(0, 4).map((p) => {
      const list = state.tasks.filter((t) => t.projectId === p.id);
      const done = list.filter((t) => t.status === 'مكتملة').length;
      return { name: p.name, count: `${done}/${list.length}`, color: p.color, items: list.slice(0, 2).map((t) => t.title) };
    });
    const pcols2 = state.projects.slice(4, 8).map((p) => {
      const list = state.tasks.filter((t) => t.projectId === p.id);
      const done = list.filter((t) => t.status === 'مكتملة').length;
      return { name: p.name, count: `${done}/${list.length}`, color: p.color, items: list.slice(0, 2).map((t) => t.title) };
    });
    const all = pcols.concat(pcols2).slice(0, 4);
    if (projectBoard.material.map) projectBoard.material.map.dispose();
    projectBoard.material.map = boardTexture(all, { title: 'المشاريع', sub: `${state.projects.length} مشروع` });
    projectBoard.material.needsUpdate = true;
  }

  /* ---------- camera control ---------- */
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
  const pointers = new Map();
  let pinchStart = 0, pinchRadius = 0;

  function onPointerDown(e) {
    canvas.setPointerCapture?.(e.pointerId);
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.size === 1) {
      dragging = true; moved = 0; lastX = e.clientX; lastY = e.clientY; pid = e.pointerId;
    } else if (pointers.size === 2) {
      const [a, b] = [...pointers.values()];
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
    camera.updateProjectionMatrix();
    if (w < 700) {
      camera.fov = 52;
      camera.updateProjectionMatrix();
      goal.radius = Math.max(goal.radius, 55);
      goal.phi = Math.min(goal.phi, 0.5);
      goal.target.set(0, 0.4, -1.5);
    } else {
      camera.fov = 46;
      camera.updateProjectionMatrix();
    }
  }
  const ro = new ResizeObserver(resize);
  ro.observe(canvas.parentElement);

  let raf = 0;
  let running = false;
  function loop() {
    if (!running) return;
    applyCamera();
    renderer.render(scene, camera);
    raf = requestAnimationFrame(loop);
  }
  function start() { if (running) return; running = true; resize(); loop(); }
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
        const narrow = window.innerWidth < 700;
        goal.target.set(0, narrow ? 0.4 : 1.2, -1.5);
        goal.radius = narrow ? 55 : 26;
        goal.theta = 0;
        goal.phi = narrow ? 0.5 : 0.9;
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
