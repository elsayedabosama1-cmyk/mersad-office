import { store } from './store.js';
import { STATUSES, STATUS_CLASS, DEPT_COLORS } from './data.js';

/* ---------------- helpers ---------------- */
export function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

const AR_MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];

export function fmtDay(iso) {
  if (!iso) return 'بدون موعد';
  const t = store.today();
  if (iso === t) return 'اليوم';
  const d = new Date(iso + 'T12:00:00');
  const today = new Date(t + 'T12:00:00');
  const diff = Math.round((d - today) / 86400000);
  if (diff === 1) return 'غدًا';
  if (diff === -1) return 'أمس';
  if (diff < -1 && diff >= -30) return `متأخر ${-diff} يوم`;
  if (diff > 1 && diff <= 7) return `بعد ${diff} أيام`;
  return `${d.getDate()} ${AR_MONTHS[d.getMonth()]}`;
}

export function statusBadge(s) {
  return `<span class="badge ${STATUS_CLASS[s] || ''}">${esc(s)}</span>`;
}
export function demoBadge(o) {
  return o && o.demo ? '<span class="badge demo">تجريبي</span>' : '';
}
export function memberTypeBadge(m) {
  if (m.type === 'owner') return '<span class="badge owner">المالك</span>';
  if (m.type === 'assistant') return '<span class="badge" style="color:#d9c6ff;border-color:#4a3a78;background:#221a3a">مساعد</span>';
  return '<span class="badge">عضو فريق</span>';
}
export function avatarHtml(m, size = 26) {
  const d = store.dept(m.deptId);
  const color = m.type === 'owner' ? '#f5b642' : m.type === 'assistant' ? '#b07cff' : (d ? d.color : '#5aa9ff');
  const initial = (m.name || '؟').trim().charAt(0);
  return `<span class="ava" style="background:${esc(color)};width:${size}px;height:${size}px;font-size:${Math.round(size * 0.42)}px" title="${esc(m.name)}">${esc(initial)}</span>`;
}
export function projectOf(t) { return store.project(t.projectId); }
export function memberOf(id) { return id ? store.member(id) : null; }

/* ---------------- role filtering ---------------- */
export function visibleTasks(role) {
  const all = store.state.tasks;
  if (!role || role.mode === 'owner') return all;
  if (role.mode === 'team') {
    const me = store.member(role.memberId);
    if (!me) return [];
    return all.filter((t) => t.assigneeId === me.id || (me.deptId && t.deptId === me.deptId));
  }
  if (role.mode === 'client') return all.filter((t) => t.projectId === role.projectId);
  return all;
}

/* ---------------- small blocks ---------------- */
function kpi(label, value, extra = '') {
  return `<div class="kpi"><b>${esc(value)}</b><span>${esc(label)}</span>${extra}</div>`;
}

function taskCard(t) {
  const p = projectOf(t);
  const m = memberOf(t.assigneeId);
  const late = store.isLate(t);
  return `<button class="task-card" data-act="task" data-id="${esc(t.id)}">
    <div class="t-title">${esc(t.title)} ${demoBadge(t)}</div>
    <div class="t-meta">
      <span>${esc(p ? p.name : 'بدون مشروع')}</span>
      <span>·</span>
      <span>${esc(m ? m.name : 'بدون مسؤول')}</span>
      <span>·</span>
      <span style="${late ? 'color:#ffb0b0' : ''}">${esc(fmtDay(t.due))}</span>
    </div>
  </button>`;
}

function kanban(tasks) {
  return `<div class="kanban">${STATUSES.map((s) => {
    const list = tasks.filter((t) => t.status === s);
    return `<div class="col">
      <header><h4>${esc(s)}</h4><span class="badge">${list.length}</span></header>
      ${list.length ? list.map(taskCard).join('') : '<div class="offline-note">لا مهام</div>'}
    </div>`;
  }).join('')}</div>`;
}

function deptTile(d, role) {
  const members = store.membersInDept(d.id);
  const tasks = store.tasksInDept(d.id).filter((t) => visibleTasks(role).some((v) => v.id === t.id));
  const done = tasks.filter((t) => t.status === 'مكتملة').length;
  const pct = tasks.length ? Math.round((done / tasks.length) * 100) : 0;
  return `<button class="tile" data-act="dept" data-id="${esc(d.id)}">
    <div class="row"><span class="dot" style="background:${esc(d.color)}"></span><h3>${esc(d.name)}</h3></div>
    <div class="small muted">${esc(d.desc || '')}</div>
    <div class="row who">${members.slice(0, 6).map((m) => avatarHtml(m, 24)).join('')}${members.length ? '' : '<span class="tiny muted">لا أعضاء بعد</span>'}</div>
    <div class="row tiny muted"><span>${tasks.length} مهمة</span><span>·</span><span>${done} مكتملة</span></div>
    <div class="progress"><i style="width:${pct}%"></i></div>
  </button>`;
}

function projectTile(p) {
  const list = store.tasksInProject(p.id);
  const done = list.filter((t) => t.status === 'مكتملة').length;
  const pct = list.length ? Math.round((done / list.length) * 100) : 0;
  return `<button class="tile" data-act="project" data-id="${esc(p.id)}">
    <div class="row"><span class="dot" style="background:${esc(p.color)}"></span><h3>${esc(p.name)}</h3></div>
    <div class="small muted">${esc(p.desc || '')}</div>
    <div class="row tiny muted"><span>${list.length} مهمة</span><span>·</span><span>${done} مكتملة</span></div>
    <div class="progress"><i style="width:${pct}%"></i></div>
  </button>`;
}

/* ---------------- views ---------------- */
export function officeHTML(role) {
  const depts = store.state.departments;
  return `<div id="officeStage">
    <canvas id="officeCanvas"></canvas>
    <div class="office-overlay">
      <div class="office-help">اسحب للدوران · عجلة الماوس أو إصبعان للتقريب · اضغط على شخص أو قسم أو لوحة لفتحها</div>
      <div class="office-legend">
        <button class="pill" data-act="focus" data-kind="reception">الاستقبال</button>
        <button class="pill" data-act="focus" data-kind="meeting">غرفة الاجتماعات</button>
        ${depts.map((d) => `<button class="pill" data-act="focus" data-kind="dept" data-id="${esc(d.id)}">${esc(d.name)}</button>`).join('')}
        <button class="pill" data-act="tab" data-view="tasks">لوحة المهام</button>
        <button class="pill" data-act="tab" data-view="projects">المشاريع</button>
      </div>
      <div class="office-tools">
        <button class="pill" data-act="focus" data-kind="reset">إعادة ضبط الكاميرا</button>
        <button class="pill" data-act="tab" data-view="board">اللوحة السريعة (2D)</button>
      </div>
    </div>
  </div>`;
}

export function boardHTML(role) {
  const tasks = visibleTasks(role);
  const late = tasks.filter((t) => store.isLate(t));
  const today = tasks.filter((t) => store.isToday(t));
  const review = tasks.filter((t) => t.status === 'بانتظار المراجعة');
  const owner = tasks.filter((t) => store.needsOwner(t));
  const showLeads = store.state.company.salesEnabled && role.mode !== 'client';
  return `<div class="wrap">
    <div class="section">
      <div class="grid g4">
        ${kpi('إجمالي المهام', tasks.length)}
        ${kpi('متأخرة', late.length)}
        ${kpi('بانتظار المراجعة', review.length)}
        ${kpi('تنتظر قرار المالك', owner.length)}
      </div>
    </div>

    <div class="section">
      <div class="section-head"><h2>الأقسام</h2><span class="hint">اضغط على قسم لمتابعة شغله</span></div>
      <div class="grid g3">${store.state.departments.map((d) => deptTile(d, role)).join('') || '<div class="empty">لا أقسام بعد — أضفها من الإعدادات</div>'}</div>
    </div>

    <div class="section">
      <div class="section-head"><h2>المشاريع</h2><span class="hint">${store.state.projects.length} مشروع</span></div>
      <div class="grid g4">${store.state.projects.map(projectTile).join('')}</div>
    </div>

    <div class="section">
      <div class="section-head"><h2>المهام حسب الحالة</h2><button class="btn primary sm" data-act="new-task">+ مهمة جديدة</button></div>
      ${kanban(tasks)}
    </div>

    ${showLeads ? `<div class="section">
      <div class="section-head"><h2>العملاء المحتملون</h2><button class="btn sm" data-act="tab" data-view="leads">فتح السجل</button></div>
      ${leadsTable(store.state.leads.slice(0, 4))}
    </div>` : ''}
  </div>`;
}

function leadsTable(leads) {
  if (!leads.length) return '<div class="empty">لا يوجد عملاء محتملون مسجلون</div>';
  return `<div class="card table-wrap"><table>
    <thead><tr><th>العميل</th><th>المشروع</th><th>المرحلة</th><th>آخر تواصل</th><th>الإجراء التالي</th><th>موعده</th></tr></thead>
    <tbody>${leads.map((l) => {
      const p = store.project(l.projectId);
      return `<tr data-act="lead" data-id="${esc(l.id)}" style="cursor:pointer">
        <td>${esc(l.name)} ${demoBadge(l)}</td>
        <td class="muted">${esc(p ? p.name : '—')}</td>
        <td><span class="badge">${esc(l.stage)}</span></td>
        <td class="muted">${esc(fmtDay(l.lastContact))}</td>
        <td>${esc(l.nextAction || '—')}</td>
        <td class="muted">${esc(fmtDay(l.nextActionDate))}</td>
      </tr>`;
    }).join('')}</tbody></table></div>`;
}

export function tasksHTML(role) {
  const tasks = visibleTasks(role);
  const groups = STATUSES.map((s) => ({ s, list: tasks.filter((t) => t.status === s) }));
  return `<div class="wrap">
    <div class="section">
      <div class="section-head"><h2>كل المهام</h2><button class="btn primary sm" data-act="new-task">+ مهمة جديدة</button></div>
      <div class="stack">
        ${groups.map((g) => `<div class="card">
          <div class="spread" style="margin-bottom:10px"><h3>${esc(g.s)} <span class="badge">${g.list.length}</span></h3></div>
          <div class="list">${g.list.length ? g.list.map((t) => taskRow(t)).join('') : '<div class="offline-note">لا مهام في هذه الحالة</div>'}</div>
        </div>`).join('')}
      </div>
    </div>
  </div>`;
}

function taskRow(t) {
  const p = projectOf(t);
  const m = memberOf(t.assigneeId);
  return `<button class="item" data-act="task" data-id="${esc(t.id)}">
    <span class="main">
      <b>${esc(t.title)} ${demoBadge(t)} ${t.needOwnerDecision && t.status !== 'مكتملة' ? '<span class="badge" style="color:#ffd58a">قرارك مطلوب</span>' : ''}</b>
      <span>${esc(p ? p.name : 'بدون مشروع')} · ${esc(m ? m.name : 'بدون مسؤول')} · ${esc(fmtDay(t.due))} · المخرج: ${esc(t.output || 'غير محدد')}</span>
    </span>
    <span class="row">${statusBadge(t.status)}${store.isLate(t) ? '<span class="badge late">متأخرة</span>' : ''}</span>
  </button>`;
}

export function todayHTML(role) {
  const tasks = visibleTasks(role);
  const late = tasks.filter((t) => store.isLate(t));
  const today = tasks.filter((t) => store.isToday(t));
  const owner = tasks.filter((t) => store.needsOwner(t));
  const block = (title, list, hint) => `<div class="card">
    <div class="spread" style="margin-bottom:10px"><h3>${esc(title)} <span class="badge">${list.length}</span></h3><span class="tiny muted">${esc(hint)}</span></div>
    <div class="list">${list.length ? list.map(taskRow).join('') : '<div class="offline-note">لا شيء هنا الآن</div>'}</div>
  </div>`;
  return `<div class="wrap">
    <div class="section">
      <div class="section-head"><h2>لوحة اليوم</h2><span class="hint">${esc(new Date().toLocaleDateString('ar-EG-u-nu-latn', { weekday: 'long', day: 'numeric', month: 'long' }))}</span></div>
      <div class="stack">
        ${block('متأخر', late, 'تجاوز موعده ولم يكتمل')}
        ${block('المطلوب اليوم', today, 'موعده اليوم')}
        ${block('بانتظار قرار المالك', owner, 'يحتاج اعتمادك قبل ما يكمل')}
      </div>
    </div>
  </div>`;
}

export function projectsHTML() {
  return `<div class="wrap">
    <div class="section">
      <div class="section-head"><h2>المشاريع</h2><span class="hint">${store.state.projects.length} مشروع</span></div>
      <div class="grid g3">${store.state.projects.map(projectTile).join('')}</div>
    </div>
  </div>`;
}

export function leadsHTML(role) {
  if (!store.state.company.salesEnabled) {
    return `<div class="wrap"><div class="section"><div class="empty">
      قسم العملاء المحتملين مخفي لأن أهداف المقر لا تشمل المبيعات.
      <div style="margin-top:10px"><button class="btn sm" data-act="enable-sales">تشغيل سجل المبيعات</button></div>
    </div></div></div>`;
  }
  return `<div class="wrap">
    <div class="section">
      <div class="section-head"><h2>العملاء المحتملون</h2><button class="btn primary sm" data-act="new-lead">+ عميل محتمل</button></div>
      ${leadsTable(store.state.leads)}
    </div>
  </div>`;
}

export function settingsHTML(role) {
  const s = store.state;
  const c = s.company;
  const disabledIntegrations = ['تقويم (Google Calendar)', 'نظام عملاء (CRM)', 'إدارة مهام خارجية', 'ملفات سحابية', 'بريد إلكتروني'];
  return `<div class="wrap">
    <div class="section">
      <div class="section-head"><h2>بيانات المقر</h2><span class="hint">تُحفظ فورًا بعد الحفظ</span></div>
      <form class="card stack" data-form="company">
        <div class="grid g2">
          <div class="field"><label for="c-name">اسم الشركة أو المشروع</label><input id="c-name" name="name" value="${esc(c.name)}" required></div>
          <div class="field"><label for="c-tag">الوصف القصير</label><input id="c-tag" name="tagline" value="${esc(c.tagline || '')}"></div>
        </div>
        <div class="field"><label for="c-goals">أهم ٣ أهداف (مفصولة بفاصلة)</label><input id="c-goals" name="goals" value="${esc((c.goals || []).join('، '))}"></div>
        <div class="grid g2">
          <div class="field"><label for="c-mode">نوع المستخدمين</label>
            <select id="c-mode" name="userMode">
              ${['أنا وحدي', 'أنا والمساعد', 'فريق', 'فريق وعملاء'].map((v) => `<option ${c.userMode === v ? 'selected' : ''}>${esc(v)}</option>`).join('')}
            </select>
          </div>
          <label class="check" style="align-self:end"><input type="checkbox" name="salesEnabled" ${c.salesEnabled ? 'checked' : ''}> إظهار قسم المبيعات والعملاء المحتملين</label>
        </div>
        <div class="row"><button class="btn primary" type="submit">حفظ بيانات المقر</button></div>
      </form>
    </div>

    <div class="section">
      <div class="section-head"><h2>الأقسام</h2><button class="btn sm" data-act="new-dept">+ قسم</button></div>
      <div class="list">${s.departments.map((d) => `<div class="item">
        <span class="main"><b><span class="dot" style="display:inline-block;background:${esc(d.color)}"></span> ${esc(d.name)}</b><span>${esc(d.desc || '')} · ${store.membersInDept(d.id).length} عضو · ${store.tasksInDept(d.id).length} مهمة</span></span>
        <span class="row"><button class="btn sm" data-act="edit-dept" data-id="${esc(d.id)}">تعديل</button><button class="btn sm danger" data-act="del-dept" data-id="${esc(d.id)}">حذف</button></span>
      </div>`).join('')}</div>
    </div>

    <div class="section">
      <div class="section-head"><h2>الفريق</h2><button class="btn sm" data-act="new-member">+ عضو</button></div>
      <div class="list">${s.members.map((m) => `<div class="item">
        <span class="row main" style="gap:10px">${avatarHtml(m, 30)}<span><b>${esc(m.name)} ${demoBadge(m)}</b><span>${esc(m.title)} · ${esc(store.dept(m.deptId)?.name || 'بدون قسم')} · ${esc(m.status)}</span></span></span>
        <span class="row"><button class="btn sm" data-act="member" data-id="${esc(m.id)}">بطاقة</button><button class="btn sm" data-act="edit-member" data-id="${esc(m.id)}">تعديل</button><button class="btn sm danger" data-act="del-member" data-id="${esc(m.id)}">حذف</button></span>
      </div>`).join('')}</div>
    </div>

    <div class="section">
      <div class="section-head"><h2>البيانات والحفظ</h2><span class="hint">${esc(store.syncMessage)}</span></div>
      <div class="card stack">
        <div class="row">
          <button class="btn sm" data-act="sync-now">مزامنة الآن</button>
          <button class="btn sm" data-act="export">تصدير نسخة (JSON)</button>
          <label class="btn sm" style="display:inline-block">استيراد نسخة<input type="file" accept="application/json" data-act="import" hidden></label>
        </div>
        <div class="row">
          <button class="btn sm danger" data-act="clear-demo">حذف كل البيانات التجريبية</button>
          <button class="btn sm danger" data-act="reset-all">إعادة ضبط المقر بالكامل</button>
        </div>
        <div class="offline-note">الحفظ بيتم على الجهاز فورًا، وبعدها بيتبعت نسخة سحابية عشان تفتح نفس الشغل من الموبايل أو أي جهاز تاني. آخر مزامنة: ${store.lastSyncAt ? esc(new Date(store.lastSyncAt).toLocaleTimeString('ar-EG-u-nu-latn')) : '—'}<br>
        النسخة السحابية بتتخزن على وسيط رسائل عام تحت معرّف طويل غير قابل للتخمين — مناسبة لبيانات الشغل العادية، ومش مكان لكلمات المرور أو بيانات عملاء حساسة.</div>
      </div>
    </div>

    <div class="section">
      <div class="section-head"><h2>الصلاحيات</h2></div>
      <div class="card stack small">
        <div><b>المالك</b> — يدير الإعدادات والصلاحيات وكل الشغل.</div>
        <div><b>عضو فريق</b> — يشوف مهامه ومهام قسمه فقط. (اختبار العرض من قائمة «عرض كـ» أعلى الصفحة)</div>
        <div><b>عميل</b> — يشوف مشروعه ومخرجاته فقط.</div>
        <div class="offline-note">تنبيه: التبديل بين الأدوار هنا معاينة للعرض فقط، وليس تسجيل دخول حقيقي. الحماية الفعلية للحسابات محتاجة ربط خارجي.</div>
      </div>
    </div>

    <div class="section">
      <div class="section-head"><h2>الربط بالأدوات</h2><span class="hint">غير متصلة</span></div>
      <div class="list">${disabledIntegrations.map((i) => `<div class="item" style="opacity:.65">
        <span class="main"><b>${esc(i)}</b><span>غير متصل — التفعيل يحتاج ربط خارجي وموافقة صريحة</span></span>
        <button class="btn sm" disabled>ربط</button>
      </div>`).join('')}</div>
    </div>

    <div class="section">
      <div class="section-head"><h2>آخر التحديثات</h2></div>
      <div class="card"><div class="timeline">${(s.activity || []).slice(0, 12).map((a) => `<div class="ev"><time>${esc(new Date(a.at).toLocaleString('ar-EG-u-nu-latn', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }))}</time>${esc(a.text)}</div>`).join('') || '<div class="offline-note">لا تحديثات</div>'}</div></div>
    </div>
  </div>`;
}

/* ---------------- panels ---------------- */
export function panelHTML(kind, id) {
  if (kind === 'member') {
    const m = store.member(id);
    if (!m) return null;
    const d = store.dept(m.deptId);
    const tasks = store.tasksOf(m.id);
    const lastHandoff = store.state.tasks.flatMap((t) => (t.handoffs || []).map((h) => ({ ...h, task: t })))
      .filter((h) => h.toId === m.id || h.fromId === m.id)
      .sort((a, b) => String(b.at).localeCompare(String(a.at)))[0];
    return {
      title: m.name,
      html: `<div class="row">${avatarHtml(m, 44)}<div><div class="row">${memberTypeBadge(m)} ${demoBadge(m)}</div><div class="small muted">${esc(m.title)} · ${esc(d ? d.name : 'بدون قسم')}</div></div></div>
      <div class="field"><span class="k">حالة التوفر (تُضبط يدويًا)</span>
        <select data-act="member-status" data-id="${esc(m.id)}">
          ${['متاح', 'مشغول', 'بعيد'].map((s) => `<option ${m.status === s ? 'selected' : ''}>${esc(s)}</option>`).join('')}
        </select>
      </div>
      <div class="field"><span class="k">المسؤوليات</span><div class="v">${(m.responsibilities || []).length ? (m.responsibilities || []).map((r) => `<div>• ${esc(r)}</div>`).join('') : '<span class="muted">غير محددة</span>'}</div></div>
      <div class="field"><span class="k">اللي بيسلّمه ولمين</span><div class="v">${(m.deliverables || []).length ? (m.deliverables || []).map((r) => `<div>• ${esc(r)}</div>`).join('') : '<span class="muted">غير محدد</span>'}</div></div>
      ${m.note ? `<div class="card small">${esc(m.note)}</div>` : ''}
      <div class="field"><span class="k">المهام الحالية (${tasks.length})</span>
        <div class="list">${tasks.length ? tasks.map((t) => `<button class="item" data-act="task" data-id="${esc(t.id)}"><span class="main"><b>${esc(t.title)}</b><span>${esc(fmtDay(t.due))}</span></span>${statusBadge(t.status)}</button>`).join('') : '<div class="offline-note">لا مهام مسندة</div>'}</div>
      </div>
      <div class="field"><span class="k">آخر تحديث</span><div class="v small">${lastHandoff ? `${esc(fmtDay(lastHandoff.at))} — ${esc(lastHandoff.delivered || 'تسليم')} (${esc(lastHandoff.task.title)})` : '<span class="muted">لا يوجد تحديث مسجل</span>'}</div></div>
      <div class="row">
        <button class="btn sm" data-act="edit-member" data-id="${esc(m.id)}">تعديل البيانات</button>
        <button class="btn sm" data-act="assign-task" data-id="${esc(m.id)}">إسناد مهمة</button>
        <button class="btn sm" data-act="focus" data-kind="member" data-id="${esc(m.id)}">إظهار في المكتب</button>
      </div>`,
    };
  }
  if (kind === 'dept') {
    const d = store.dept(id);
    if (!d) return null;
    const members = store.membersInDept(d.id);
    const tasks = store.tasksInDept(d.id);
    const counts = store.countsByStatus(tasks);
    return {
      title: d.name,
      html: `<div class="row"><span class="dot" style="background:${esc(d.color)};width:12px;height:12px"></span><span class="small muted">${esc(d.desc || '')}</span></div>
      <div class="grid g2">${kpi('مهام القسم', tasks.length)}${kpi('مكتملة', counts['مكتملة'] || 0)}</div>
      <div class="field"><span class="k">الأعضاء (${members.length})</span>
        <div class="list">${members.length ? members.map((m) => `<button class="item" data-act="member" data-id="${esc(m.id)}"><span class="row main" style="gap:8px">${avatarHtml(m, 24)}<span><b>${esc(m.name)}</b><span>${esc(m.title)}</span></span></span><span class="badge">${esc(m.status)}</span></button>`).join('') : '<div class="offline-note">لا أعضاء</div>'}</div>
      </div>
      <div class="field"><span class="k">مهام القسم (${tasks.length})</span>
        <div class="list">${tasks.length ? tasks.map((t) => `<button class="item" data-act="task" data-id="${esc(t.id)}"><span class="main"><b>${esc(t.title)}</b><span>${esc(fmtDay(t.due))}</span></span>${statusBadge(t.status)}</button>`).join('') : '<div class="offline-note">لا مهام</div>'}</div>
      </div>
      <div class="row"><button class="btn sm" data-act="edit-dept" data-id="${esc(d.id)}">تعديل القسم</button><button class="btn sm" data-act="new-task" data-dept="${esc(d.id)}">+ مهمة للقسم</button></div>`,
    };
  }
  if (kind === 'project') {
    const p = store.project(id);
    if (!p) return null;
    const tasks = store.tasksInProject(p.id);
    const done = tasks.filter((t) => t.status === 'مكتملة').length;
    const leads = store.state.leads.filter((l) => l.projectId === p.id);
    return {
      title: p.name,
      html: `<div class="small muted">${esc(p.desc || '')}</div>
      <div class="grid g2">${kpi('مهام المشروع', tasks.length)}${kpi('مكتملة', done)}</div>
      <div class="field"><span class="k">المهام</span>
        <div class="list">${tasks.length ? tasks.map((t) => `<button class="item" data-act="task" data-id="${esc(t.id)}"><span class="main"><b>${esc(t.title)}</b><span>${esc(memberOf(t.assigneeId)?.name || 'بدون مسؤول')} · ${esc(fmtDay(t.due))}</span></span>${statusBadge(t.status)}</button>`).join('') : '<div class="offline-note">لا مهام</div>'}</div>
      </div>
      ${leads.length ? `<div class="field"><span class="k">عملاء محتملون</span><div class="list">${leads.map((l) => `<button class="item" data-act="lead" data-id="${esc(l.id)}"><span class="main"><b>${esc(l.name)}</b><span>${esc(l.stage)} · ${esc(l.nextAction || '')}</span></span></button>`).join('')}</div></div>` : ''}
      <div class="row"><button class="btn sm" data-act="new-task" data-project="${esc(p.id)}">+ مهمة للمشروع</button></div>`,
    };
  }
  if (kind === 'task') {
    const t = store.task(id);
    if (!t) return null;
    const p = projectOf(t);
    const m = memberOf(t.assigneeId);
    const d = store.dept(t.deptId);
    return {
      title: t.title,
      html: `<div class="row">${statusBadge(t.status)} ${demoBadge(t)} ${store.isLate(t) ? '<span class="badge late">متأخرة</span>' : ''} ${t.needOwnerDecision && t.status !== 'مكتملة' ? '<span class="badge" style="color:#ffd58a;border-color:#6b5320;background:#2b2310">قرارك مطلوب</span>' : ''}</div>
      <div class="grid g2">
        <div class="field"><span class="k">المشروع</span><div class="v">${esc(p ? p.name : 'بدون')}</div></div>
        <div class="field"><span class="k">القسم</span><div class="v">${esc(d ? d.name : 'بدون')}</div></div>
        <div class="field"><span class="k">المسؤول عن التسليم</span><div class="v">${esc(m ? m.name : 'بدون')}</div></div>
        <div class="field"><span class="k">الموعد</span><div class="v">${esc(fmtDay(t.due))}</div></div>
      </div>
      <div class="field"><span class="k">المخرج المطلوب</span><div class="v">${esc(t.output || 'غير محدد')}</div></div>
      <div class="field"><span class="k">تغيير الحالة</span>
        <div class="row">${STATUSES.map((s) => `<button class="btn sm ${t.status === s ? 'primary' : ''}" data-act="set-status" data-id="${esc(t.id)}" data-status="${esc(s)}">${esc(s)}</button>`).join('')}</div>
      </div>
      <label class="check"><input type="checkbox" data-act="toggle-decision" data-id="${esc(t.id)}" ${t.needOwnerDecision ? 'checked' : ''}> ينتظر قرار المالك</label>
      <div class="field"><span class="k">سجل التسليم بين الأقسام (${(t.handoffs || []).length})</span>
        ${(t.handoffs || []).length ? `<div class="timeline">${t.handoffs.slice().reverse().map((h) => `<div class="ev"><time>${esc(fmtDay(h.at))}</time>من <b>${esc(memberOf(h.fromId)?.name || 'غير محدد')}</b> إلى <b>${esc(memberOf(h.toId)?.name || 'غير محدد')}</b><br>اتسلّم: ${esc(h.delivered || '—')}<br>الخطوة الجاية على: ${esc(memberOf(h.nextOwnerId)?.name || '—')}${h.note ? `<br><span class="muted">${esc(h.note)}</span>` : ''}</div>`).join('')}</div>` : '<div class="offline-note">لا تسليمات مسجلة</div>'}
      </div>
      <div class="row">
        <button class="btn sm primary" data-act="handoff" data-id="${esc(t.id)}">تسليم لقسم تاني</button>
        <button class="btn sm" data-act="edit-task" data-id="${esc(t.id)}">تعديل</button>
        <button class="btn sm danger" data-act="del-task" data-id="${esc(t.id)}">حذف</button>
      </div>`,
    };
  }
  if (kind === 'lead') {
    const l = store.lead(id);
    if (!l) return null;
    const p = store.project(l.projectId);
    return {
      title: l.name,
      html: `<div class="row"><span class="badge">${esc(l.stage)}</span>${demoBadge(l)}</div>
      <div class="grid g2">
        <div class="field"><span class="k">المشروع</span><div class="v">${esc(p ? p.name : 'بدون')}</div></div>
        <div class="field"><span class="k">آخر تواصل</span><div class="v">${esc(fmtDay(l.lastContact))}</div></div>
        <div class="field"><span class="k">الإجراء التالي</span><div class="v">${esc(l.nextAction || '—')}</div></div>
        <div class="field"><span class="k">موعد الإجراء</span><div class="v">${esc(fmtDay(l.nextActionDate))}</div></div>
      </div>
      <div class="row"><button class="btn sm" data-act="edit-lead" data-id="${esc(l.id)}">تعديل</button><button class="btn sm danger" data-act="del-lead" data-id="${esc(l.id)}">حذف</button></div>`,
    };
  }
  return null;
}

/* ---------------- modals / forms ---------------- */
function opts(list, selected) {
  return list.map((o) => `<option value="${esc(o.v)}" ${String(o.v) === String(selected) ? 'selected' : ''}>${esc(o.t)}</option>`).join('');
}

export function modalHTML(kind, id, extra = {}) {
  const s = store.state;
  if (kind === 'task') {
    const t = id ? store.task(id) : null;
    const presetProject = extra.project || t?.projectId || s.projects[0]?.id;
    const presetDept = extra.dept || t?.deptId || s.departments[0]?.id;
    return {
      title: t ? 'تعديل مهمة' : 'مهمة جديدة',
      html: `<form data-form="task" data-id="${esc(t?.id || '')}">
        <div class="modal-body">
          <div class="field"><label>عنوان المهمة</label><input name="title" required value="${esc(t?.title || '')}" placeholder="مثال: ريل يومي"></div>
          <div class="grid g2">
            <div class="field"><label>المشروع</label><select name="projectId">${opts(s.projects.map((p) => ({ v: p.id, t: p.name })), presetProject)}</select></div>
            <div class="field"><label>القسم</label><select name="deptId">${opts(s.departments.map((d) => ({ v: d.id, t: d.name })), presetDept)}</select></div>
            <div class="field"><label>المسؤول عن التسليم</label><select name="assigneeId"><option value="">بدون</option>${opts(s.members.map((m) => ({ v: m.id, t: `${m.name} — ${m.title}` })), t?.assigneeId || '')}</select></div>
            <div class="field"><label>الموعد</label><input type="date" name="due" value="${esc(t?.due || store.today())}"></div>
            <div class="field"><label>الحالة</label><select name="status">${opts(STATUSES.map((x) => ({ v: x, t: x })), t?.status || 'جديدة')}</select></div>
            <div class="field"><label>المخرج المطلوب</label><input name="output" value="${esc(t?.output || '')}" placeholder="مثال: ريل 60 ثانية + غلاف"></div>
          </div>
          <label class="check"><input type="checkbox" name="needOwnerDecision" ${t?.needOwnerDecision ? 'checked' : ''}> ينتظر قرار المالك</label>
        </div>
        <div class="modal-foot"><button class="btn primary" type="submit">حفظ</button><button class="btn" type="button" data-act="close-modal">إلغاء</button></div>
      </form>`,
    };
  }
  if (kind === 'member') {
    const m = id ? store.member(id) : null;
    return {
      title: m ? 'تعديل عضو' : 'عضو جديد',
      html: `<form data-form="member" data-id="${esc(m?.id || '')}">
        <div class="modal-body">
          <div class="grid g2">
            <div class="field"><label>الاسم</label><input name="name" required value="${esc(m?.name || '')}" placeholder="اسم الشخص أو الدور"></div>
            <div class="field"><label>المسمى</label><input name="title" value="${esc(m?.title || '')}" placeholder="مثال: مدير تشغيل"></div>
            <div class="field"><label>القسم</label><select name="deptId"><option value="">بدون</option>${opts(s.departments.map((d) => ({ v: d.id, t: d.name })), m?.deptId || '')}</select></div>
            <div class="field"><label>النوع</label><select name="type">${opts([{ v: 'team', t: 'عضو فريق' }, { v: 'owner', t: 'المالك' }, { v: 'assistant', t: 'مساعد' }], m?.type || 'team')}</select></div>
            <div class="field"><label>حالة التوفر</label><select name="status">${opts(['متاح', 'مشغول', 'بعيد'].map((x) => ({ v: x, t: x })), m?.status || 'متاح')}</select></div>
            <div class="field"><label>علامة تجريبي</label><label class="check"><input type="checkbox" name="demo" ${m?.demo ? 'checked' : ''}> بيانات تجريبية</label></div>
          </div>
          <div class="field"><label>المسؤوليات (سطر لكل واحدة)</label><textarea name="responsibilities">${esc((m?.responsibilities || []).join('\n'))}</textarea></div>
          <div class="field"><label>اللي بيسلّمه ولمين (سطر لكل واحدة)</label><textarea name="deliverables">${esc((m?.deliverables || []).join('\n'))}</textarea></div>
          <div class="field"><label>ملاحظة</label><input name="note" value="${esc(m?.note || '')}"></div>
        </div>
        <div class="modal-foot"><button class="btn primary" type="submit">حفظ</button><button class="btn" type="button" data-act="close-modal">إلغاء</button></div>
      </form>`,
    };
  }
  if (kind === 'dept') {
    const d = id ? store.dept(id) : null;
    return {
      title: d ? 'تعديل قسم' : 'قسم جديد',
      html: `<form data-form="dept" data-id="${esc(d?.id || '')}">
        <div class="modal-body">
          <div class="field"><label>اسم القسم</label><input name="name" required value="${esc(d?.name || '')}"></div>
          <div class="field"><label>الوصف</label><input name="desc" value="${esc(d?.desc || '')}"></div>
          <div class="field"><label>اللون</label><select name="color">${opts(DEPT_COLORS.map((c) => ({ v: c, t: c })), d?.color || DEPT_COLORS[s.departments.length % DEPT_COLORS.length])}</select></div>
        </div>
        <div class="modal-foot"><button class="btn primary" type="submit">حفظ</button><button class="btn" type="button" data-act="close-modal">إلغاء</button></div>
      </form>`,
    };
  }
  if (kind === 'lead') {
    const l = id ? store.lead(id) : null;
    return {
      title: l ? 'تعديل عميل محتمل' : 'عميل محتمل جديد',
      html: `<form data-form="lead" data-id="${esc(l?.id || '')}">
        <div class="modal-body">
          <div class="field"><label>الاسم</label><input name="name" required value="${esc(l?.name || '')}"></div>
          <div class="grid g2">
            <div class="field"><label>المشروع</label><select name="projectId">${opts(s.projects.map((p) => ({ v: p.id, t: p.name })), l?.projectId || s.projects[0]?.id)}</select></div>
            <div class="field"><label>المرحلة</label><select name="stage">${opts(['تواصل أولي', 'مؤهل', 'عرض مقدّم', 'تفاوض', 'مغلق — كسب', 'مغلق — خسارة'].map((x) => ({ v: x, t: x })), l?.stage || 'تواصل أولي')}</select></div>
            <div class="field"><label>آخر تواصل</label><input type="date" name="lastContact" value="${esc(l?.lastContact || store.today())}"></div>
            <div class="field"><label>موعد الإجراء التالي</label><input type="date" name="nextActionDate" value="${esc(l?.nextActionDate || store.today())}"></div>
          </div>
          <div class="field"><label>الإجراء التالي</label><input name="nextAction" value="${esc(l?.nextAction || '')}" placeholder="مثال: إرسال عرض سعر"></div>
        </div>
        <div class="modal-foot"><button class="btn primary" type="submit">حفظ</button><button class="btn" type="button" data-act="close-modal">إلغاء</button></div>
      </form>`,
    };
  }
  if (kind === 'handoff') {
    const t = store.task(id);
    if (!t) return null;
    return {
      title: 'تسليم المهمة',
      html: `<form data-form="handoff" data-id="${esc(t.id)}">
        <div class="modal-body">
          <div class="small muted">«${esc(t.title)}» — المسؤول الحالي: ${esc(memberOf(t.assigneeId)?.name || 'بدون')}</div>
          <div class="field"><label>المستلم</label><select name="toId" required>${opts(s.members.map((m) => ({ v: m.id, t: `${m.name} — ${m.title}` })), '')}</select></div>
          <div class="field"><label>اتسلّم إيه؟</label><textarea name="delivered" required placeholder="مثال: نسخة أولى من الكاروسيل"></textarea></div>
          <div class="field"><label>الخطوة الجاية على مين؟</label><select name="nextOwnerId">${opts([{ v: '', t: 'نفس المستلم' }].concat(s.members.map((m) => ({ v: m.id, t: m.name }))), '')}</select></div>
          <div class="field"><label>ملاحظة</label><input name="note"></div>
          <div class="offline-note">بعد التسليم بتتحول حالة المهمة إلى «بانتظار المراجعة» وبيتحفظ اسم المسلّم والمستلم في سجل المهمة.</div>
        </div>
        <div class="modal-foot"><button class="btn primary" type="submit">تسليم</button><button class="btn" type="button" data-act="close-modal">إلغاء</button></div>
      </form>`,
    };
  }
  return null;
}

/* ---------------- form handling ---------------- */
export function handleForm(form) {
  const kind = form.dataset.form;
  const id = form.dataset.id;
  const fd = new FormData(form);
  const lines = (v) => String(v || '').split('\n').map((x) => x.trim()).filter(Boolean);

  if (kind === 'company') {
    store.update((s) => {
      s.company.name = fd.get('name') || s.company.name;
      s.company.tagline = fd.get('tagline') || '';
      s.company.goals = String(fd.get('goals') || '').split(/[،,]/).map((x) => x.trim()).filter(Boolean).slice(0, 6);
      s.company.userMode = fd.get('userMode') || s.company.userMode;
      s.company.salesEnabled = fd.get('salesEnabled') === 'on';
      store.log('تم تحديث بيانات المقر');
    });
    return { ok: true, msg: 'تم حفظ بيانات المقر' };
  }
  if (kind === 'task') {
    const payload = {
      title: String(fd.get('title') || '').trim(),
      projectId: fd.get('projectId'),
      deptId: fd.get('deptId'),
      assigneeId: fd.get('assigneeId') || null,
      due: fd.get('due') || store.today(),
      status: fd.get('status'),
      output: String(fd.get('output') || '').trim(),
      needOwnerDecision: fd.get('needOwnerDecision') === 'on',
    };
    if (!payload.title) return { ok: false, msg: 'العنوان مطلوب' };
    if (id) { store.updateTask(id, payload); return { ok: true, msg: 'تم تحديث المهمة' }; }
    store.addTask(payload);
    return { ok: true, msg: 'تمت إضافة المهمة' };
  }
  if (kind === 'member') {
    const payload = {
      name: String(fd.get('name') || '').trim(),
      title: String(fd.get('title') || '').trim(),
      deptId: fd.get('deptId') || null,
      type: fd.get('type'),
      status: fd.get('status'),
      demo: fd.get('demo') === 'on',
      responsibilities: lines(fd.get('responsibilities')),
      deliverables: lines(fd.get('deliverables')),
      note: String(fd.get('note') || ''),
    };
    if (!payload.name) return { ok: false, msg: 'الاسم مطلوب' };
    if (id) { store.updateMember(id, payload); return { ok: true, msg: 'تم تحديث العضو' }; }
    store.addMember(payload);
    store.log(`عضو جديد: ${payload.name}`);
    return { ok: true, msg: 'تمت إضافة العضو' };
  }
  if (kind === 'dept') {
    const payload = {
      name: String(fd.get('name') || '').trim(),
      desc: String(fd.get('desc') || ''),
      color: fd.get('color'),
    };
    if (!payload.name) return { ok: false, msg: 'الاسم مطلوب' };
    if (id) { store.updateDept(id, payload); return { ok: true, msg: 'تم تحديث القسم' }; }
    store.addDept(payload);
    store.log(`قسم جديد: ${payload.name}`);
    return { ok: true, msg: 'تمت إضافة القسم' };
  }
  if (kind === 'lead') {
    const payload = {
      name: String(fd.get('name') || '').trim(),
      projectId: fd.get('projectId'),
      stage: fd.get('stage'),
      lastContact: fd.get('lastContact'),
      nextActionDate: fd.get('nextActionDate'),
      nextAction: String(fd.get('nextAction') || ''),
    };
    if (!payload.name) return { ok: false, msg: 'الاسم مطلوب' };
    if (id) { store.updateLead(id, payload); return { ok: true, msg: 'تم تحديث العميل' }; }
    store.addLead(payload);
    return { ok: true, msg: 'تمت إضافة العميل' };
  }
  if (kind === 'handoff') {
    const toId = fd.get('toId');
    if (!toId) return { ok: false, msg: 'اختر المستلم' };
    store.handoff(id, {
      toId,
      delivered: String(fd.get('delivered') || '').trim(),
      nextOwnerId: fd.get('nextOwnerId') || toId,
      note: String(fd.get('note') || ''),
    });
    return { ok: true, msg: 'تم تسجيل التسليم' };
  }
  return { ok: false, msg: 'نموذج غير معروف' };
}
