import { store } from './store.js';
import { createOffice } from './office3d.js';
import * as ui from './ui.js';
import { STATUSES } from './data.js';

const VIEWS = [
  { id: 'office', label: 'المكتب 3D' },
  { id: 'board', label: 'اللوحة' },
  { id: 'tasks', label: 'المهام' },
  { id: 'today', label: 'اليوم' },
  { id: 'projects', label: 'المشاريع' },
  { id: 'leads', label: 'العملاء المحتملون' },
  { id: 'settings', label: 'الإعدادات' },
];

const viewEl = document.getElementById('view');
const panelEl = document.getElementById('panel');
const scrimEl = document.getElementById('scrim');
const modalRoot = document.getElementById('modalRoot');
const toastEl = document.getElementById('toast');
const tabsEl = document.getElementById('tabs');
const roleSelect = document.getElementById('roleSelect');
const roleBanner = document.getElementById('roleBanner');
const syncChip = document.getElementById('syncChip');

let view = 'office';
let office = null;
let officeFailed = false;
let toastTimer = 0;

/* ---------- role ---------- */
function getRole() {
  const raw = localStorage.getItem('mersad-role') || 'owner';
  if (raw.startsWith('team:')) return { mode: 'team', memberId: raw.slice(5) };
  if (raw.startsWith('client:')) return { mode: 'client', projectId: raw.slice(7) };
  return { mode: 'owner' };
}
function setRole(raw) {
  localStorage.setItem('mersad-role', raw);
  render();
}
function roleOptionsHTML() {
  const cur = localStorage.getItem('mersad-role') || 'owner';
  const members = store.state.members;
  const projects = store.state.projects;
  return `<option value="owner" ${cur === 'owner' ? 'selected' : ''}>المالك (كل الشغل)</option>
    ${members.filter((m) => m.type !== 'owner').map((m) => `<option value="team:${ui.esc(m.id)}" ${cur === 'team:' + m.id ? 'selected' : ''}>عضو فريق — ${ui.esc(m.name)}</option>`).join('')}
    ${projects.map((p) => `<option value="client:${ui.esc(p.id)}" ${cur === 'client:' + p.id ? 'selected' : ''}>عميل — ${ui.esc(p.name)}</option>`).join('')}`;
}

/* ---------- toast ---------- */
function toast(msg) {
  toastEl.textContent = msg;
  toastEl.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { toastEl.hidden = true; }, 2600);
}

/* ---------- render ---------- */
function renderTabs() {
  const role = getRole();
  tabsEl.innerHTML = VIEWS.filter((v) => {
    if (v.id === 'leads' && !store.state.company.salesEnabled) return false;
    if (v.id === 'settings' && role.mode !== 'owner') return true;
    return true;
  }).map((v) => `<button class="tab" role="link" data-act="tab" data-view="${v.id}" ${view === v.id ? 'aria-current="page"' : ''}>${v.label}</button>`).join('');
}

function renderSync() {
  const map = {
    synced: ['ok', 'محفوظ ومتزامن'],
    connecting: ['warn', 'جارٍ الاتصال...'],
    saving: ['warn', 'جارٍ الحفظ...'],
    local: ['', 'محفوظ على الجهاز'],
    error: ['err', 'محفوظ على الجهاز — المزامنة متوقفة'],
  };
  const [cls, text] = map[store.syncState] || ['', store.syncMessage];
  syncChip.className = 'chip ' + cls;
  syncChip.textContent = text;
}

function renderRoleBanner() {
  const role = getRole();
  if (role.mode === 'owner') { roleBanner.hidden = true; return; }
  roleBanner.hidden = false;
  if (role.mode === 'team') {
    const m = store.member(role.memberId);
    roleBanner.textContent = `وضع معاينة: عضو فريق (${m ? m.name : 'غير موجود'}) — بيشوف مهامه ومهام قسمه فقط. أنت المالك؛ ارجع لوضع المالك للتعديل.`;
  } else {
    const p = store.project(role.projectId);
    roleBanner.textContent = `وضع معاينة: عميل (${p ? p.name : 'غير موجود'}) — بيشوف مشروعه ومخرجاته فقط. أنت المالك؛ ارجع لوضع المالك للتعديل.`;
  }
}

function destroyOffice() {
  if (office) { office.dispose(); office = null; }
}

function mountOffice() {
  const canvas = document.getElementById('officeCanvas');
  if (!canvas) return;
  office = createOffice(canvas, {
    onSelect: (sel) => {
      if (sel.kind === 'member') openPanel('member', sel.id);
      else if (sel.kind === 'dept') openPanel('dept', sel.id);
      else if (sel.kind === 'view') setView(sel.id);
    },
  });
  if (!office) {
    officeFailed = true;
    viewEl.innerHTML = `<div class="wrap"><div class="section"><div class="empty">
      المتصفح ده مش قادر يشغّل العرض ثلاثي الأبعاد. استخدم اللوحة السريعة (2D) — فيها نفس الوظائف.
      <div style="margin-top:10px"><button class="btn primary sm" data-act="tab" data-view="board">فتح اللوحة</button></div>
    </div></div></div>`;
    return;
  }
  office.update(store.state);
  office.start();
}

function render() {
  const role = getRole();
  document.getElementById('brandName').textContent = store.state.company.name || 'مقر مرصد';
  document.getElementById('brandSub').textContent = store.state.company.tagline || 'مقر العمل الافتراضي';
  document.title = `${store.state.company.name || 'مقر مرصد'} — المكتب الافتراضي`;
  renderTabs();
  renderSync();
  renderRoleBanner();
  roleSelect.innerHTML = roleOptionsHTML();

  if (view === 'office' && !officeFailed) {
    if (!office) {
      viewEl.innerHTML = ui.officeHTML(role);
      mountOffice();
    } else {
      office.update(store.state);
    }
    return;
  }
  destroyOffice();
  if (view === 'office' && officeFailed) {
    viewEl.innerHTML = `<div class="wrap"><div class="section"><div class="empty">
      العرض ثلاثي الأبعاد غير متاح على المتصفح ده. اللوحة السريعة فيها نفس الوظائف.
      <div style="margin-top:10px"><button class="btn primary sm" data-act="tab" data-view="board">فتح اللوحة</button></div>
    </div></div></div>`;
    return;
  }
  if (view === 'board') viewEl.innerHTML = ui.boardHTML(role);
  else if (view === 'tasks') viewEl.innerHTML = ui.tasksHTML(role);
  else if (view === 'today') viewEl.innerHTML = ui.todayHTML(role);
  else if (view === 'projects') viewEl.innerHTML = ui.projectsHTML(role);
  else if (view === 'leads') viewEl.innerHTML = ui.leadsHTML(role);
  else if (view === 'settings') {
    if (role.mode !== 'owner') {
      viewEl.innerHTML = `<div class="wrap"><div class="section"><div class="empty">الإعدادات والصلاحيات للمالك فقط. ارجع لوضع المالك من قائمة «عرض كـ».</div></div></div>`;
    } else {
      viewEl.innerHTML = ui.settingsHTML(role);
    }
  }
  viewEl.scrollTop = 0;
}

function setView(next) {
  if (!VIEWS.some((v) => v.id === next)) next = 'board';
  view = next;
  if (location.hash !== '#' + next) history.replaceState(null, '', '#' + next);
  closePanel();
  render();
}

/* ---------- panel ---------- */
function openPanel(kind, id) {
  const data = ui.panelHTML(kind, id);
  if (!data) return;
  panelEl.innerHTML = `<div class="panel-head"><h3>${ui.esc(data.title)}</h3><button class="icon-btn" data-act="close-panel" aria-label="إغلاق">✕</button></div>
    <div class="panel-body">${data.html}</div>`;
  panelEl.hidden = false;
  scrimEl.hidden = false;
}
function refreshPanel() {
  if (panelEl.hidden) return;
  const h = panelEl.querySelector('h3');
  const title = h ? h.textContent : '';
  const kindId = panelEl.dataset.kind;
  if (!kindId) return;
  const [kind, id] = kindId.split(':');
  const data = ui.panelHTML(kind, id);
  if (data) {
    panelEl.innerHTML = `<div class="panel-head"><h3>${ui.esc(data.title)}</h3><button class="icon-btn" data-act="close-panel" aria-label="إغلاق">✕</button></div>
      <div class="panel-body">${data.html}</div>`;
  }
}
function closePanel() {
  panelEl.hidden = true;
  scrimEl.hidden = true;
  panelEl.innerHTML = '';
  delete panelEl.dataset.kind;
}

/* ---------- modal ---------- */
function openModal(kind, id, extra = {}) {
  const data = ui.modalHTML(kind, id, extra);
  if (!data) return;
  modalRoot.innerHTML = `<div class="modal" data-act="modal-bg">
    <div class="modal-card" role="dialog" aria-modal="true">
      <div class="modal-head"><h3>${ui.esc(data.title)}</h3><button class="icon-btn" data-act="close-modal" aria-label="إغلاق">✕</button></div>
      ${data.html}
    </div>
  </div>`;
  if (kind === 'task') {
    const form = modalRoot.querySelector('form[data-form="task"]');
    const assignee = form && form.querySelector('select[name="assigneeId"]');
    const deptSel = form && form.querySelector('select[name="deptId"]');
    if (assignee && deptSel) {
      assignee.addEventListener('change', () => {
        const m = store.member(assignee.value);
        if (m && m.deptId) deptSel.value = m.deptId;
      });
    }
  }
  const first = modalRoot.querySelector('input,select,textarea');
  if (first) setTimeout(() => first.focus(), 30);
}
function closeModal() { modalRoot.innerHTML = ''; }

/* ---------- actions ---------- */
document.addEventListener('click', (e) => {
  const el = e.target.closest('[data-act]');
  if (!el) return;
  const act = el.dataset.act;
  const id = el.dataset.id;

  if (act === 'tab') { setView(el.dataset.view); return; }
  if (act === 'close-panel') { closePanel(); return; }
  if (act === 'close-modal') { closeModal(); return; }
  if (act === 'modal-bg' && e.target === el) { closeModal(); return; }

  if (act === 'member') { panelEl.dataset.kind = 'member:' + id; openPanel('member', id); return; }
  if (act === 'dept') { panelEl.dataset.kind = 'dept:' + id; openPanel('dept', id); return; }
  if (act === 'project') { panelEl.dataset.kind = 'project:' + id; openPanel('project', id); return; }
  if (act === 'task') { panelEl.dataset.kind = 'task:' + id; openPanel('task', id); return; }
  if (act === 'lead') { panelEl.dataset.kind = 'lead:' + id; openPanel('lead', id); return; }

  if (act === 'new-task') { openModal('task', null, { project: el.dataset.project, dept: el.dataset.dept }); return; }
  if (act === 'edit-task') { openModal('task', id); return; }
  if (act === 'new-member') { openModal('member'); return; }
  if (act === 'edit-member') { openModal('member', id); return; }
  if (act === 'new-dept') { openModal('dept'); return; }
  if (act === 'edit-dept') { openModal('dept', id); return; }
  if (act === 'new-lead') { openModal('lead'); return; }
  if (act === 'edit-lead') { openModal('lead', id); return; }
  if (act === 'handoff') { openModal('handoff', id); return; }
  if (act === 'assign-task') {
    const m = store.member(id);
    openModal('task', null, { dept: m?.deptId || undefined });
    setTimeout(() => {
      const sel = modalRoot.querySelector('select[name="assigneeId"]');
      if (sel) sel.value = id;
    }, 40);
    return;
  }

  if (act === 'set-status') {
    store.setStatus(id, el.dataset.status);
    refreshPanel();
    toast('تم تحديث الحالة إلى «' + el.dataset.status + '»');
    return;
  }

  if (act === 'del-task') {
    if (window.confirm('حذف المهمة نهائيًا؟')) { store.deleteTask(id); closePanel(); toast('تم حذف المهمة'); }
    return;
  }
  if (act === 'del-member') {
    if (window.confirm('حذف العضو؟ المهام المسندة له هتفضل بدون مسؤول.')) { store.deleteMember(id); toast('تم حذف العضو'); }
    return;
  }
  if (act === 'del-dept') {
    if (window.confirm('حذف القسم؟ الأعضاء والمهام هتفضل بدون قسم.')) { store.deleteDept(id); toast('تم حذف القسم'); }
    return;
  }
  if (act === 'del-lead') {
    if (window.confirm('حذف العميل المحتمل؟')) { store.deleteLead(id); closePanel(); toast('تم الحذف'); }
    return;
  }

  if (act === 'focus') {
    if (!office) { setView('office'); setTimeout(() => office && office.focus(el.dataset.kind, id, store.state), 120); }
    else office.focus(el.dataset.kind, id, store.state);
    return;
  }

  if (act === 'sync-now') { store.push().then(() => toast(store.syncMessage)); return; }
  if (act === 'export') {
    const blob = new Blob([store.exportJSON()], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'mersad-office-backup.json';
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    return;
  }
  if (act === 'clear-demo') {
    if (window.confirm('حذف كل الأعضاء والمهام والعملاء المعلّمين كتجريبي؟')) { store.clearDemo(); toast('تم حذف البيانات التجريبية'); }
    return;
  }
  if (act === 'reset-all') {
    if (window.confirm('إعادة ضبط المقر بالكامل؟ كل التعديلات هتتمسح.')) { store.resetAll(); toast('تمت إعادة الضبط'); }
    return;
  }
  if (act === 'enable-sales') {
    store.update((s) => { s.company.salesEnabled = true; });
    toast('تم تشغيل سجل المبيعات');
    return;
  }
});

document.addEventListener('change', (e) => {
  const el = e.target.closest('[data-act]');
  if (!el) return;
  if (el.dataset.act === 'member-status') {
    store.updateMember(el.dataset.id, { status: el.value });
    toast('تم تحديث حالة التوفر');
    return;
  }
  if (el.dataset.act === 'toggle-decision') {
    store.updateTask(el.dataset.id, { needOwnerDecision: el.checked });
    return;
  }
  if (el.dataset.act === 'import') {
    const file = el.files && el.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try { store.importJSON(String(reader.result)); toast('تم استيراد النسخة'); }
      catch (err) { toast('الملف غير صالح: ' + err.message); }
    };
    reader.readAsText(file);
  }
});

document.addEventListener('submit', (e) => {
  const form = e.target.closest('form[data-form]');
  if (!form) return;
  e.preventDefault();
  const res = ui.handleForm(form);
  toast(res.msg);
  if (res.ok) {
    closeModal();
    refreshPanel();
    render();
  }
});

roleSelect.addEventListener('change', () => setRole(roleSelect.value));
scrimEl.addEventListener('click', closePanel);
window.addEventListener('hashchange', () => {
  const h = location.hash.replace('#', '');
  if (h && h !== view) { view = h; render(); }
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') { closeModal(); closePanel(); }
});
window.addEventListener('resize', () => { if (office) office.resize(); });
document.addEventListener('visibilitychange', () => {
  if (!office) return;
  if (document.hidden) office.stop(); else office.start();
});

/* ---------- boot ---------- */
store.init();
store.subscribe(() => {
  renderSync();
  if (view === 'office' && office) { office.update(store.state); return; }
});
const initial = location.hash.replace('#', '');
const small = window.matchMedia('(max-width: 820px)').matches;
view = VIEWS.some((v) => v.id === initial) ? initial : (small ? 'board' : 'office');
render();
store.pull().then((r) => {
  renderSync();
  if (r && r.adopted) { render(); toast('تم تحميل آخر نسخة محفوظة'); }
});
