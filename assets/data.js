// بيانات المقر: تُستخدم كنسخة أولى فقط، وبعدها كل شيء يُحفظ في التخزين المحلي + المزامنة.
export const STATUSES = ['جديدة', 'قيد التنفيذ', 'بانتظار المراجعة', 'مكتملة'];
export const STATUS_CLASS = {
  'جديدة': 'st-new',
  'قيد التنفيذ': 'st-prog',
  'بانتظار المراجعة': 'st-rev',
  'مكتملة': 'st-done',
};
export const STATUS_COLOR = {
  'جديدة': '#5aa9ff',
  'قيد التنفيذ': '#f5b642',
  'بانتظار المراجعة': '#b07cff',
  'مكتملة': '#35d6b0',
};

export const DEPT_COLORS = ['#35d6b0', '#5aa9ff', '#f5b642', '#b07cff', '#f26d6d', '#4dd0e1'];

export function uid(prefix) {
  return prefix + '-' + Math.random().toString(36).slice(2, 8) + Date.now().toString(36).slice(-3);
}

export function dayOffset(n) {
  const d = new Date();
  d.setHours(12, 0, 0, 0);
  d.setDate(d.getDate() + n);
  return d.toISOString().slice(0, 10);
}

export function seedState() {
  const projects = [
    { id: 'p-econ', name: 'مرصد الاقتصادية', desc: 'موقع + منصة + ريل يومي', color: '#35d6b0' },
    { id: 'p-btw', name: 'By the Way', desc: 'بوستات وريلز', color: '#5aa9ff' },
    { id: 'p-mahalla', name: 'بتوقيت المحلة', desc: 'ريلز', color: '#f5b642' },
    { id: 'p-mp', name: 'شغل النائب', desc: 'بوستات وكاروسيل', color: '#b07cff' },
    { id: 'p-comedy', name: 'مسلسل الكوميديا', desc: 'حلقات ومونتاج', color: '#f26d6d' },
    { id: 'p-monitor', name: 'وحدة الرصد والتتبع', desc: 'متابعة ورصد', color: '#4dd0e1' },
    { id: 'p-command', name: 'مركز القيادة', desc: 'لوحة متابعة', color: '#8bc34a' },
    { id: 'p-android', name: 'تطبيق Mirsad للأندرويد', desc: 'تطبيق الموبايل', color: '#ffa726' },
  ];

  const departments = [
    { id: 'd-admin', name: 'الإدارة', desc: 'قرارات، ميزانية، أولويات', color: '#35d6b0' },
    { id: 'd-ops', name: 'التشغيل', desc: 'تنظيم سير العمل والتسليم', color: '#5aa9ff' },
    { id: 'd-prod', name: 'الإنتاج والتنفيذ', desc: 'تصوير، مونتاج، كتابة', color: '#f5b642' },
    { id: 'd-growth', name: 'التسويق والمبيعات', desc: 'عملاء محتملون وعروض', color: '#b07cff' },
    { id: 'd-support', name: 'خدمة العملاء', desc: 'متابعة الطلبات والردود', color: '#f26d6d' },
  ];

  const members = [
    {
      id: 'm-owner', name: 'السيد محمد', title: 'المالك', deptId: 'd-admin',
      type: 'owner', demo: false, status: 'متاح',
      responsibilities: ['قرارات التسليم', 'متابعة المبيعات', 'اعتماد المخرجات'],
      deliverables: ['اعتماد النسخة النهائية', 'قرار الأولويات الأسبوعية'],
    },
    {
      id: 'm-assist', name: 'المساعد', title: 'مساعد', deptId: 'd-ops',
      type: 'assistant', demo: false, status: 'متاح', linked: false,
      responsibilities: ['متابعة المهام', 'تجميع التحديثات'],
      deliverables: ['ملخص حالة الشغل'],
      note: 'الشخصية مخصّصة للمساعد. الربط الفعلي بين هذا التطبيق والمساعد غير مفعّل في هذه النسخة، وأي مهمة مسندة له تُحدَّث يدويًا.',
    },
    {
      id: 'm-ops', name: 'مدير التشغيل', title: 'تشغيل', deptId: 'd-ops',
      type: 'team', demo: true, status: 'مشغول',
      responsibilities: ['توزيع المهام', 'متابعة المواعيد'],
      deliverables: ['خطة الأسبوع', 'تقرير التسليم'],
    },
    {
      id: 'm-content', name: 'منتج المحتوى', title: 'إنتاج وتنفيذ', deptId: 'd-prod',
      type: 'team', demo: true, status: 'متاح',
      responsibilities: ['كتابة السكربتات', 'تجهيز البوستات'],
      deliverables: ['نسخة أولى من المحتوى'],
    },
    {
      id: 'm-editor', name: 'المونتير', title: 'تنفيذ', deptId: 'd-prod',
      type: 'team', demo: true, status: 'مشغول',
      responsibilities: ['مونتاج الريلز', 'تصحيح النسخ'],
      deliverables: ['ريل نهائي جاهز للنشر'],
    },
    {
      id: 'm-marketing', name: 'مسؤول التسويق', title: 'تسويق ومبيعات', deptId: 'd-growth',
      type: 'team', demo: true, status: 'متاح',
      responsibilities: ['متابعة العملاء المحتملين', 'تجهيز العروض'],
      deliverables: ['عرض سعر', 'خطة نشر'],
    },
    {
      id: 'm-support', name: 'مسؤول العملاء', title: 'خدمة عملاء', deptId: 'd-support',
      type: 'team', demo: true, status: 'بعيد',
      responsibilities: ['الرد على الاستفسارات', 'متابعة الطلبات'],
      deliverables: ['سجل الردود الأسبوعي'],
    },
  ];

  const tasks = [
    {
      id: 't-1', title: 'ريل يومي — مرصد الاقتصادية', projectId: 'p-econ', deptId: 'd-prod',
      assigneeId: 'm-editor', due: dayOffset(0), status: 'قيد التنفيذ',
      output: 'ريل 60 ثانية + غلاف', demo: true, needOwnerDecision: false, handoffs: [],
    },
    {
      id: 't-2', title: 'كاروسيل — شغل النائب', projectId: 'p-mp', deptId: 'd-prod',
      assigneeId: 'm-content', due: dayOffset(-1), status: 'بانتظار المراجعة',
      output: 'كاروسيل 8 بطاقات', demo: true, needOwnerDecision: false,
      handoffs: [{
        at: dayOffset(-1), fromId: 'm-content', toId: 'm-owner',
        delivered: 'نسخة أولى من الكاروسيل (8 بطاقات)', nextOwnerId: 'm-owner',
        note: 'محتاج مراجعة النصوص قبل النشر',
      }],
    },
    {
      id: 't-3', title: 'مونتاج ريلز بتوقيت المحلة', projectId: 'p-mahalla', deptId: 'd-prod',
      assigneeId: 'm-editor', due: dayOffset(1), status: 'جديدة',
      output: '3 ريلز قصيرة', demo: true, needOwnerDecision: false, handoffs: [],
    },
    {
      id: 't-4', title: 'خطة نشر By the Way', projectId: 'p-btw', deptId: 'd-growth',
      assigneeId: 'm-marketing', due: dayOffset(2), status: 'قيد التنفيذ',
      output: 'خطة نشر شهرية', demo: true, needOwnerDecision: false, handoffs: [],
    },
    {
      id: 't-5', title: 'مراجعة حلقة مسلسل الكوميديا', projectId: 'p-comedy', deptId: 'd-admin',
      assigneeId: 'm-owner', due: dayOffset(-2), status: 'بانتظار المراجعة',
      output: 'قرار بالموافقة أو التعديلات', demo: true, needOwnerDecision: true, handoffs: [],
    },
    {
      id: 't-6', title: 'تحديث وحدة الرصد والتتبع', projectId: 'p-monitor', deptId: 'd-ops',
      assigneeId: 'm-ops', due: dayOffset(3), status: 'جديدة',
      output: 'قائمة المصادر المحدثة', demo: true, needOwnerDecision: false, handoffs: [],
    },
    {
      id: 't-7', title: 'تحسين لوحة مركز القيادة', projectId: 'p-command', deptId: 'd-ops',
      assigneeId: 'm-ops', due: dayOffset(-4), status: 'مكتملة',
      output: 'لوحة محدثة', demo: true, needOwnerDecision: false, handoffs: [],
    },
    {
      id: 't-8', title: 'إصدار تجريبي لتطبيق Mirsad', projectId: 'p-android', deptId: 'd-prod',
      assigneeId: 'm-content', due: dayOffset(5), status: 'قيد التنفيذ',
      output: 'نسخة تجريبية قابلة للتثبيت', demo: true, needOwnerDecision: false, handoffs: [],
    },
    {
      id: 't-9', title: 'رد على استفسارات العملاء هذا الأسبوع', projectId: 'p-econ', deptId: 'd-support',
      assigneeId: 'm-support', due: dayOffset(0), status: 'جديدة',
      output: 'سجل الردود', demo: true, needOwnerDecision: false, handoffs: [],
    },
    {
      id: 't-10', title: 'تقرير أداء الأسبوع', projectId: 'p-command', deptId: 'd-admin',
      assigneeId: 'm-owner', due: dayOffset(1), status: 'جديدة',
      output: 'تقرير صفحة واحدة', demo: true, needOwnerDecision: false, handoffs: [],
    },
  ];

  const leads = [
    {
      id: 'l-1', name: 'عميل — إعلان مرصد الاقتصادية', projectId: 'p-econ',
      stage: 'تواصل أولي', lastContact: dayOffset(-2), nextAction: 'إرسال عرض سعر',
      nextActionDate: dayOffset(1), demo: true,
    },
    {
      id: 'l-2', name: 'وكالة — تعاون By the Way', projectId: 'p-btw',
      stage: 'عرض مقدّم', lastContact: dayOffset(-5), nextAction: 'متابعة الرد',
      nextActionDate: dayOffset(0), demo: true,
    },
    {
      id: 'l-3', name: 'متجر — محتوى ريلز شهري', projectId: 'p-mahalla',
      stage: 'مؤهل', lastContact: dayOffset(-1), nextAction: 'اجتماع تعريفي',
      nextActionDate: dayOffset(3), demo: true,
    },
  ];

  return {
    version: 2,
    updatedAt: Date.now(),
    company: {
      name: 'مقر مرصد',
      tagline: 'مقر العمل الافتراضي',
      goals: ['متابعة التسليم', 'تنظيم الفريق', 'إدارة المبيعات'],
      salesEnabled: true,
      userMode: 'أنا والمساعد',
    },
    departments,
    projects,
    members,
    tasks,
    leads,
    activity: [
      { at: new Date().toISOString(), text: 'تم إنشاء المقر ببيانات تجريبية قابلة للحذف والتعديل' },
    ],
  };
}
