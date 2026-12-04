/**
 * Realistic demo dataset for capturing Daylen's real UI (English locale).
 * "Today" in the film is Thursday 3 December 2026, 10:41.
 */
const TODAY = '2026-12-03';
// UI language of the capture: LANG_UI=tr for the Turkish edition
const TR = process.env.LANG_UI === 'tr';
const L = (en, tr) => (TR ? tr : en);
const d = (offset) => {
  const x = new Date(2026, 11, 3 + offset);
  return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`;
};
const iso = (date, hhmm) => new Date(`${date}T${hhmm}:00`).toISOString();
let n = 0;
const id = (p) => `${p}_${(++n).toString(36).padStart(6, '0')}`;

const task = (o) => ({
  id: id('t'), notes: '', priority: 'none', status: 'todo', categoryId: null, tags: [], subtasks: [], dueDate: TODAY,
  startTime: null, endTime: null, recurrence: null, projectId: null, order: n, createdAt: iso(d(-3), '09:00'),
  updatedAt: iso(d(-1), '09:00'), completedAt: null, archived: false, ...o,
});

const launch = { id: 'g_launch', kind: 'project', title: L('Launch Daylen 1.0', 'Daylen 1.0 lansmanı'), description: L('Ship the public release on web, Android and iOS.', 'Web, Android ve iOS sürümünü yayınla.'), horizon: 'short', color: '#00C8FF', targetDate: d(18),
  milestones: [
    { id: 'm1', title: L('Private beta', 'Kapalı beta'), done: true, dueDate: d(-20) },
    { id: 'm2', title: L('Store assets', 'Mağaza görselleri'), done: true, dueDate: d(-4) },
    { id: 'm3', title: L('Launch film', 'Lansman filmi'), done: false, dueDate: d(4) },
    { id: 'm4', title: L('Public release', 'Genel yayın'), done: false, dueDate: d(18) },
  ], status: 'active', createdAt: iso(d(-40), '10:00'), updatedAt: iso(d(-1), '10:00'), completedAt: null };
const marathon = { id: 'g_run', kind: 'goal', title: L('Run a half marathon', 'Yarı maraton koş'), description: L('Build up to 21 km by spring.', 'Bahara kadar 21 km’ye ulaş.'), horizon: 'long', color: '#34D399', targetDate: '2027-04-18',
  milestones: [
    { id: 'm5', title: L('5 km without stopping', 'Durmadan 5 km'), done: true, dueDate: null },
    { id: 'm6', title: L('10 km run', '10 km koşu'), done: true, dueDate: null },
    { id: 'm7', title: L('15 km run', '15 km koşu'), done: false, dueDate: null },
    { id: 'm8', title: L('Race day', 'Yarış günü'), done: false, dueDate: '2027-04-18' },
  ], status: 'active', createdAt: iso(d(-60), '10:00'), updatedAt: iso(d(-2), '10:00'), completedAt: null };
const books = { id: 'g_books', kind: 'goal', title: L('Read 24 books this year', 'Bu yıl 24 kitap oku'), description: '', horizon: 'short', color: '#8B9CFF', targetDate: '2026-12-31',
  milestones: Array.from({ length: 6 }, (_, i) => ({ id: 'mb' + i, title: L(`Books ${i * 4 + 1}–${i * 4 + 4}`, `Kitap ${i * 4 + 1}–${i * 4 + 4}`), done: i < 5, dueDate: null })),
  status: 'active', createdAt: iso(d(-300), '10:00'), updatedAt: iso(d(-5), '10:00'), completedAt: null };

const tasks = [
  task({ title: L('Finalize launch keynote', 'Lansman sunumunu tamamla'), priority: 'high', status: 'in_progress', categoryId: 'cat_work', startTime: '14:00', endTime: '15:30', projectId: 'g_launch', tags: ['launch'],
    subtasks: [ { id: 's1', title: L('Story outline', 'Hikâye taslağı'), done: true }, { id: 's2', title: L('Product demo', 'Ürün demosu'), done: true }, { id: 's3', title: L('Rehearse', 'Prova'), done: false }, { id: 's4', title: L('Final slides', 'Son slaytlar'), done: false } ] }),
  task({ title: L('Review design system tokens', 'Tasarım sistemini gözden geçir'), priority: 'high', categoryId: 'cat_work', projectId: 'g_launch' }),
  task({ title: L('Send invoice to Atlas Co.', 'Atlas’a faturayı gönder'), priority: 'medium', categoryId: 'cat_work', dueDate: d(-1) }),
  task({ title: L('Gym workout', 'Spor salonu'), priority: 'low', categoryId: 'cat_health', startTime: '18:00', endTime: '19:00' }),
  task({ title: L('Pay electricity bill', 'Elektrik faturasını öde'), categoryId: 'cat_home' }),
  task({ title: L('Read 20 pages', '20 sayfa oku'), priority: 'low', categoryId: 'cat_learning', recurrence: { freq: 'daily', interval: 1 } }),
  task({ title: L('Book flights for Lisbon', 'Lizbon uçuşlarını ayırt'), priority: 'medium', categoryId: 'cat_personal', dueDate: d(2) }),
  task({ title: L('Plan v1.1 roadmap', 'v1.1 yol haritasını planla'), priority: 'medium', categoryId: 'cat_work', dueDate: d(5), projectId: 'g_launch' }),
  task({ title: L('Morning run', 'Sabah koşusu'), categoryId: 'cat_health', status: 'done', completedAt: iso(TODAY, '07:40'), createdAt: iso(TODAY, '06:50') }),
  task({ title: L('Inbox zero', 'Gelen kutusunu sıfırla'), categoryId: 'cat_work', status: 'done', completedAt: iso(TODAY, '09:10'), createdAt: iso(TODAY, '08:00') }),
];
// completed work earlier this week (feeds the weekly chart and insights)
const doneHistory = { [-3]: 6, [-2]: 9, [-1]: 7 };
for (const [off, count] of Object.entries(doneHistory)) {
  for (let i = 0; i < count; i++) {
    tasks.push(task({ title: (TR ? ['Yol haritasını güncelle', 'Sürüm notlarını yaz', 'Android test turu', 'Planlayıcı çakışmasını düzelt', 'Basın kitini hazırla', 'Market alışverişi', 'Annemi ara', 'Diş randevusu', 'Senkron katmanını düzenle'] : ['Update roadmap', 'Write release notes', 'QA pass on Android', 'Fix planner overlap', 'Prepare press kit', 'Grocery run', 'Call mom', 'Dentist booking', 'Refactor sync layer'])[i % 9],
      categoryId: ['cat_work', 'cat_work', 'cat_work', 'cat_personal', 'cat_home', 'cat_health'][i % 6], status: 'done', dueDate: d(+off), completedAt: iso(d(+off), `${String(9 + i).padStart(2, '0')}:20`), createdAt: iso(d(+off - 1), '09:00') }));
  }
}

const ev = (o) => ({ id: id('e'), notes: '', categoryId: null, location: '', recurrence: null, exceptions: [], createdAt: iso(d(-10), '09:00'), updatedAt: iso(d(-10), '09:00'), ...o });
const events = [
  ev({ title: L('Daily standup', 'Günlük toplantı'), date: d(-10), start: '09:30', end: '09:45', categoryId: 'cat_work', recurrence: { freq: 'weekly', interval: 1, weekdays: [1, 2, 3, 4, 5], until: null } }),
  ev({ title: L('Meeting with product team', 'Ürün ekibiyle toplantı'), date: TODAY, start: '11:00', end: '12:00', categoryId: 'cat_work', location: L('Studio A', 'Stüdyo A') }),
  ev({ title: L('Lunch with Elif', 'Elif ile öğle yemeği'), date: TODAY, start: '12:30', end: '13:30', categoryId: 'cat_personal' }),
  ev({ title: L('Design review', 'Tasarım incelemesi'), date: TODAY, start: '16:00', end: '17:00', categoryId: 'cat_work' }),
  ev({ title: L('Yoga class', 'Yoga dersi'), date: d(1), start: '08:00', end: '09:00', categoryId: 'cat_health' }),
  ev({ title: L('Press interview', 'Basın röportajı'), date: d(1), start: '15:00', end: '16:00', categoryId: 'cat_work' }),
  ev({ title: L('Weekend market', 'Hafta sonu pazarı'), date: d(2), start: '10:00', end: '12:00', categoryId: 'cat_home' }),
];

const habitLog = (rate, seed, todayDone) => {
  const log = {};
  for (let i = 1; i <= 40; i++) {
    const v = Math.abs(Math.sin(i * 12.9898 + seed) * 43758.5453) % 1;
    if (v < rate) log[d(-i)] = 1;
  }
  if (todayDone) log[TODAY] = 1;
  return log;
};
const habits = [
  { id: 'h1', name: L('Morning walk', 'Sabah yürüyüşü'), icon: 'Footprints', color: '#34D399', days: [0,1,2,3,4,5,6], target: 1, reminderTime: '07:00', log: habitLog(0.86, 1, true), createdAt: iso(d(-45), '08:00'), archived: false, order: 0 },
  { id: 'h2', name: L('Read 20 minutes', '20 dakika okuma'), icon: 'BookOpen', color: '#8B9CFF', days: [0,1,2,3,4,5,6], target: 1, reminderTime: '21:30', log: habitLog(0.78, 2, false), createdAt: iso(d(-45), '08:00'), archived: false, order: 1 },
  { id: 'h3', name: L('Meditate', 'Meditasyon'), icon: 'Brain', color: '#00C8FF', days: [1,2,3,4,5], target: 1, reminderTime: null, log: habitLog(0.82, 3, true), createdAt: iso(d(-45), '08:00'), archived: false, order: 2 },
  { id: 'h4', name: L('Drink water', 'Su iç'), icon: 'Droplets', color: '#67E8F9', days: [0,1,2,3,4,5,6], target: 1, reminderTime: null, log: habitLog(0.9, 4, true), createdAt: iso(d(-45), '08:00'), archived: false, order: 3 },
];

const notes = [
  { id: 'n1', title: L('Launch checklist', 'Lansman listesi'), content: L('# Launch week\n\n**Goal:** ship Daylen 1.0 calmly.\n\n- [x] Store screenshots\n- [x] Privacy policy\n- [ ] Launch film\n- [ ] Press kit\n\n> Think less. Live more.', '# Lansman haftası\n\n**Hedef:** Daylen 1.0’ı sakince yayınlamak.\n\n- [x] Mağaza görselleri\n- [x] Gizlilik politikası\n- [ ] Lansman filmi\n- [ ] Basın kiti\n\n> Daha az düşün. Daha çok yaşa.'), pinned: true, categoryId: 'cat_work', tags: ['launch'], createdAt: iso(d(-6), '10:00'), updatedAt: iso(TODAY, '09:40') },
  { id: 'n2', title: L('Weekly reflection', 'Haftalık değerlendirme'), content: L('Energy was high on Tuesday. Protect mornings for deep work; move calls after lunch.', 'Salı enerjim yüksekti. Sabahları derin çalışmaya ayır, görüşmeleri öğleden sonraya al.'), pinned: false, categoryId: 'cat_personal', tags: ['review'], createdAt: iso(d(-2), '20:00'), updatedAt: iso(d(-2), '20:30') },
  { id: 'n3', title: L('Ideas for v1.1', 'v1.1 için fikirler'), content: L('- Widgets\n- Shared projects\n- Calendar sync', '- Widget’lar\n- Ortak projeler\n- Takvim senkronu'), pinned: false, categoryId: 'cat_learning', tags: ['ideas'], createdAt: iso(d(-1), '18:00'), updatedAt: iso(d(-1), '18:10') },
];

const sessions = [];
for (let off = -9; off <= 0; off++) {
  const count = off === 0 ? 2 : 2 + ((off * 7 + 20) % 3);
  for (let i = 0; i < count; i++) {
    const start = iso(d(off), `${String(8 + i * 2).padStart(2, '0')}:05`);
    sessions.push({ id: id('f'), kind: 'focus', startedAt: start, endedAt: start, seconds: 1500, plannedSeconds: 1500, completed: true, taskId: tasks[0].id });
  }
}

const categories = [
  { id: 'cat_work', name: L('Work', 'İş'), color: '#2563EB' },
  { id: 'cat_personal', name: L('Personal', 'Kişisel'), color: '#00C8FF' },
  { id: 'cat_health', name: L('Health', 'Sağlık'), color: '#34D399' },
  { id: 'cat_home', name: L('Home', 'Ev'), color: '#FBBF24' },
  { id: 'cat_learning', name: L('Learning', 'Öğrenme'), color: '#8B9CFF' },
];

const settings = {
  name: L('Maya', 'Deniz'), avatarColor: '#00C8FF', avatarEmoji: '', purpose: 'work', language: TR ? 'tr' : 'en', theme: 'dark', motion: 'full', weekStart: 1, onboarded: true,
  notifications: { enabled: false, tasks: true, events: true, habits: true },
  focus: { focusMinutes: 25, shortBreakMinutes: 5, longBreakMinutes: 15, longBreakEvery: 4, autoStartBreaks: false, sound: true },
  dashboard: { order: ['focus', 'stats', 'next', 'habits', 'goals', 'weekly', 'quick'], hidden: [] },
  dismissedNotifications: [], lastBackupAt: iso(TODAY, '08:00'),
};

module.exports = {
  TODAY,
  TR,
  L,
  backup: { app: 'daylen', schemaVersion: 2, exportedAt: iso(TODAY, '08:00'), settings, data: { tasks, events, habits, goals: [launch, marathon, books], notes, sessions, categories } },
};
