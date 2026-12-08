import { seedState, uid, dayOffset, STATUSES } from './data.js';
import { SYNC } from './config.js';

const KEY = 'mersad-office-state-v2';

function isStateShape(s) {
  return s && typeof s === 'object' && s.company && Array.isArray(s.members) &&
    Array.isArray(s.departments) && Array.isArray(s.projects) && Array.isArray(s.tasks);
}

export const store = {
  state: null,
  listeners: new Set(),
  syncState: 'local',      // local | saving | synced | error
  syncMessage: 'محفوظ على هذا الجهاز',
  lastSyncAt: 0,
  _timer: null,
  _busy: false,

  init() {
    let loaded = null;
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (isStateShape(parsed)) loaded = parsed;
      }
    } catch (e) { /* التخزين غير متاح: نكمل في الذاكرة */ }
    this.state = loaded || seedState();
    this.persistLocal();
    return this;
  },

  subscribe(fn) { this.listeners.add(fn); return () => this.listeners.delete(fn); },
  emit() { this.listeners.forEach((fn) => { try { fn(this.state); } catch (e) { console.error(e); } }); },

  persistLocal() {
    try { localStorage.setItem(KEY, JSON.stringify(this.state)); return true; }
    catch (e) { return false; }
  },

  setSync(state, message) {
    this.syncState = state;
    this.syncMessage = message;
    if (state === 'synced') this.lastSyncAt = Date.now();
    this.emit();
  },

  update(mutator, opts = {}) {
    const before = JSON.stringify(this.state);
    mutator(this.state);
    if (JSON.stringify(this.state) === before) return;
    this.state.updatedAt = Date.now();
    this.persistLocal();
    this.emit();
    this.queueSync();
  },

  log(text) {
    this.state.activity.unshift({ at: new Date().toISOString(), text });
    this.state.activity = this.state.activity.slice(0, 60);
  },

  queueSync() {
    if (!SYNC.topic || !this.client) {
      this.setSync('local', 'محفوظ على هذا الجهاز');
      return;
    }
    clearTimeout(this._timer);
    this._timer = setTimeout(() => this.publishState(), 900);
  },

  publishState() {
    if (!this.client || !this.connected) {
      this.setSync('local', 'محفوظ على هذا الجهاز — المزامنة غير متصلة');
      return;
    }
    try {
      this._lastPub = this.state.updatedAt;
      this.client.publish(SYNC.topic, JSON.stringify({
        app: 'mersad-office', v: 1, updatedAt: this.state.updatedAt, state: this.state,
      }), { retain: true, qos: 0 });
      this.setSync('synced', 'محفوظ ومتزامن');
    } catch (e) {
      this.setSync('error', 'محفوظ على الجهاز — تعذّرت المزامنة');
    }
  },

  startSync() {
    if (typeof window === 'undefined' || !window.mqtt || !SYNC.topic) {
      this.setSync('local', 'محفوظ على هذا الجهاز فقط');
      return Promise.resolve({ ok: false, reason: 'no-mqtt' });
    }
    if (this.client) return this._ready || Promise.resolve({ ok: true });
    this.setSync('connecting', 'جارٍ الاتصال بالمزامنة...');
    this._ready = new Promise((resolve) => {
      const done = (v) => { if (!this._settled) { this._settled = true; resolve(v); } };
      setTimeout(() => done({ ok: this.connected, timeout: true }), 7000);

      const client = window.mqtt.connect(SYNC.broker, {
        clientId: 'mersad-' + Math.random().toString(16).slice(2, 12),
        clean: true,
        connectTimeout: 8000,
        reconnectPeriod: 6000,
        keepalive: 30,
      });
      this.client = client;

      client.on('connect', () => {
        this.connected = true;
        client.subscribe(SYNC.topic, { qos: 0 }, () => {});
        // لو مفيش نسخة سحابية، نرفع النسخة المحلية
        setTimeout(() => {
          if (!this.gotRemote) { this.publishState(); done({ ok: true, seeded: true }); }
        }, 2500);
        this.setSync('synced', 'متصل — جارٍ التحقق');
      });
      client.on('message', (topic, payload) => {
        this.onRemote(payload);
        done({ ok: true, adopted: this._adopted });
      });
      client.on('reconnect', () => { this.setSync('connecting', 'جارٍ إعادة الاتصال...'); });
      client.on('close', () => { this.connected = false; this.setSync('local', 'محفوظ على هذا الجهاز — المزامنة متوقفة'); });
      client.on('error', () => { this.setSync('error', 'محفوظ على الجهاز — تعذّرت المزامنة'); });
    });
    return this._ready;
  },

  onRemote(payload) {
    let msg;
    try { msg = JSON.parse(payload.toString()); } catch (e) { return; }
    if (!msg || !isStateShape(msg.state)) return;
    this.gotRemote = true;
    const remoteTs = msg.updatedAt || 0;
    if (remoteTs > (this.state.updatedAt || 0) + 800) {
      this.state = msg.state;
      this.persistLocal();
      this._adopted = true;
      this.setSync('synced', 'تم تحميل آخر نسخة محفوظة');
      this.emit();
    } else if (remoteTs < (this.state.updatedAt || 0) - 800) {
      this.publishState();
    } else {
      this.setSync('synced', 'محفوظ ومتزامن');
    }
  },

  pull() { return this.startSync(); },

  /* ---------- عمليات على البيانات ---------- */
  member(id) { return this.state.members.find((m) => m.id === id) || null; },
  dept(id) { return this.state.departments.find((d) => d.id === id) || null; },
  project(id) { return this.state.projects.find((p) => p.id === id) || null; },
  task(id) { return this.state.tasks.find((t) => t.id === id) || null; },
  lead(id) { return this.state.leads.find((l) => l.id === id) || null; },

  addMember(m) { this.update((s) => { s.members.push({ ...m, id: uid('m') }); }); },
  updateMember(id, patch) {
    this.update((s) => {
      const m = s.members.find((x) => x.id === id);
      if (m) Object.assign(m, patch);
    });
  },
  deleteMember(id) {
    this.update((s) => {
      s.members = s.members.filter((m) => m.id !== id);
      s.tasks.forEach((t) => { if (t.assigneeId === id) t.assigneeId = null; });
    });
  },

  addDept(d) { this.update((s) => { s.departments.push({ ...d, id: uid('d') }); }); },
  updateDept(id, patch) {
    this.update((s) => {
      const d = s.departments.find((x) => x.id === id);
      if (d) Object.assign(d, patch);
    });
  },
  deleteDept(id) {
    this.update((s) => {
      s.departments = s.departments.filter((d) => d.id !== id);
      s.members.forEach((m) => { if (m.deptId === id) m.deptId = null; });
      s.tasks.forEach((t) => { if (t.deptId === id) t.deptId = null; });
    });
  },

  addTask(t) {
    this.update((s) => {
      s.tasks.unshift({ ...t, id: uid('t'), demo: !!t.demo, handoffs: t.handoffs || [] });
      this.log(`مهمة جديدة: ${t.title}`);
    });
  },
  updateTask(id, patch) {
    this.update((s) => {
      const t = s.tasks.find((x) => x.id === id);
      if (t) Object.assign(t, patch);
    });
  },
  setStatus(id, status) {
    this.update((s) => {
      const t = s.tasks.find((x) => x.id === id);
      if (!t) return;
      t.status = status;
      if (status === 'مكتملة') t.needOwnerDecision = false;
      this.log(`«${t.title}» → ${status}`);
    });
  },
  handoff(id, { toId, delivered, nextOwnerId, note }) {
    this.update((s) => {
      const t = s.tasks.find((x) => x.id === id);
      if (!t) return;
      const fromId = t.assigneeId || null;
      const entry = {
        at: new Date().toISOString().slice(0, 10),
        fromId, toId, delivered,
        nextOwnerId: nextOwnerId || toId, note: note || '',
      };
      t.handoffs = t.handoffs || [];
      t.handoffs.push(entry);
      t.assigneeId = toId;
      t.status = 'بانتظار المراجعة';
      this.log(`تسليم «${t.title}» إلى ${this.member(toId)?.name || 'قسم'}`);
    });
  },
  deleteTask(id) { this.update((s) => { s.tasks = s.tasks.filter((t) => t.id !== id); }); },

  addLead(l) { this.update((s) => { s.leads.unshift({ ...l, id: uid('l') }); }); },
  updateLead(id, patch) {
    this.update((s) => {
      const l = s.leads.find((x) => x.id === id);
      if (l) Object.assign(l, patch);
    });
  },
  deleteLead(id) { this.update((s) => { s.leads = s.leads.filter((l) => l.id !== id); }); },

  clearDemo() {
    this.update((s) => {
      const demoIds = new Set(s.members.filter((m) => m.demo).map((m) => m.id));
      s.members = s.members.filter((m) => !m.demo);
      s.tasks = s.tasks.filter((t) => !t.demo);
      s.leads = s.leads.filter((l) => !l.demo);
      s.tasks.forEach((t) => { if (demoIds.has(t.assigneeId)) t.assigneeId = null; });
      this.log('تم حذف كل البيانات التجريبية');
    });
  },

  resetAll() {
    this.state = seedState();
    this.persistLocal();
    this.emit();
    this.queueSync();
  },

  exportJSON() { return JSON.stringify(this.state, null, 2); },
  importJSON(text) {
    const parsed = JSON.parse(text);
    if (!isStateShape(parsed)) throw new Error('الملف لا يحتوي بيانات مقر صالحة');
    parsed.updatedAt = Date.now();
    this.state = parsed;
    this.persistLocal();
    this.emit();
    this.queueSync();
  },

  /* ---------- مشتقات ---------- */
  tasksOf(memberId) { return this.state.tasks.filter((t) => t.assigneeId === memberId); },
  tasksInDept(deptId) { return this.state.tasks.filter((t) => t.deptId === deptId); },
  tasksInProject(pid) { return this.state.tasks.filter((t) => t.projectId === pid); },
  membersInDept(deptId) { return this.state.members.filter((m) => m.deptId === deptId); },
  countsByStatus(list) {
    const out = {};
    STATUSES.forEach((s) => { out[s] = 0; });
    list.forEach((t) => { out[t.status] = (out[t.status] || 0) + 1; });
    return out;
  },
  today() { return new Date().toISOString().slice(0, 10); },
  isLate(t) { return t.status !== 'مكتملة' && t.due && t.due < this.today(); },
  isToday(t) { return t.due === this.today() && t.status !== 'مكتملة'; },
  needsOwner(t) { return !!t.needOwnerDecision && t.status !== 'مكتملة'; },
};

export { STATUSES, uid, dayOffset };
