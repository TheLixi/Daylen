/**
 * Realistic demo dataset for capturing Daylen's real UI (English locale).
 * "Today" in the film is Thursday 3 December 2026, 10:41.
 */
const TODAY = '2026-12-03';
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

const launch = { id: 'g_launch', kind: 'project', title: 'Launch Daylen 1.0', description: 'Ship the public release on web, Android and iOS.', horizon: 'short', color: '#00C8FF', targetDate: d(18),
  milestones: [
    { id: 'm1', title: 'Private beta', done: true, dueDate: d(-20) },
    { id: 'm2', title: 'Store assets', done: true, dueDate: d(-4) },
    { id: 'm3', title: 'Launch film', done: false, dueDate: d(4) },
    { id: 'm4', title: 'Public release', done: false, dueDate: d(18) },
  ], status: 'active', createdAt: iso(d(-40), '10:00'), updatedAt: iso(d(-1), '10:00'), completedAt: null };
const marathon = { id: 'g_run', kind: 'goal', title: 'Run a half marathon', description: 'Build up to 21 km by spring.', horizon: 'long', color: '#34D399', targetDate: '2027-04-18',
  milestones: [
    { id: 'm5', title: '5 km without stopping', done: true, dueDate: null },
    { id: 'm6', title: '10 km run', done: true, dueDate: null },
    { id: 'm7', title: '15 km run', done: false, dueDate: null },
    { id: 'm8', title: 'Race day', done: false, dueDate: '2027-04-18' },
  ], status: 'active', createdAt: iso(d(-60), '10:00'), updatedAt: iso(d(-2), '10:00'), completedAt: null };
const books = { id: 'g_books', kind: 'goal', title: 'Read 24 books this year', description: '', horizon: 'short', color: '#8B9CFF', targetDate: '2026-12-31',
  milestones: Array.from({ length: 6 }, (_, i) => ({ id: 'mb' + i, title: `Books ${i * 4 + 1}–${i * 4 + 4}`, done: i < 5, dueDate: null })),
  status: 'active', createdAt: iso(d(-300), '10:00'), updatedAt: iso(d(-5), '10:00'), completedAt: null };

const tasks = [
  task({ title: 'Finalize launch keynote', priority: 'high', status: 'in_progress', categoryId: 'cat_work', startTime: '14:00', endTime: '15:30', projectId: 'g_launch', tags: ['launch'],
    subtasks: [ { id: 's1', title: 'Story outline', done: true }, { id: 's2', title: 'Product demo', done: true }, { id: 's3', title: 'Rehearse', done: false }, { id: 's4', title: 'Final slides', done: false } ] }),
  task({ title: 'Review design system tokens', priority: 'high', categoryId: 'cat_work', projectId: 'g_launch' }),
  task({ title: 'Send invoice to Atlas Co.', priority: 'medium', categoryId: 'cat_work', dueDate: d(-1) }),
  task({ title: 'Gym workout', priority: 'low', categoryId: 'cat_health', startTime: '18:00', endTime: '19:00' }),
  task({ title: 'Pay electricity bill', categoryId: 'cat_home' }),
  task({ title: 'Read 20 pages', priority: 'low', categoryId: 'cat_learning', recurrence: { freq: 'daily', interval: 1 } }),
  task({ title: 'Book flights for Lisbon', priority: 'medium', categoryId: 'cat_personal', dueDate: d(2) }),
  task({ title: 'Plan v1.1 roadmap', priority: 'medium', categoryId: 'cat_work', dueDate: d(5), projectId: 'g_launch' }),
  task({ title: 'Morning run', categoryId: 'cat_health', status: 'done', completedAt: iso(TODAY, '07:40'), createdAt: iso(TODAY, '06:50') }),
  task({ title: 'Inbox zero', categoryId: 'cat_work', status: 'done', completedAt: iso(TODAY, '09:10'), createdAt: iso(TODAY, '08:00') }),
];
// completed work earlier this week (feeds the weekly chart and insights)
const doneHistory = { [-3]: 6, [-2]: 9, [-1]: 7 };
for (const [off, count] of Object.entries(doneHistory)) {
  for (let i = 0; i < count; i++) {
    tasks.push(task({ title: ['Update roadmap', 'Write release notes', 'QA pass on Android', 'Fix planner overlap', 'Prepare press kit', 'Grocery run', 'Call mom', 'Dentist booking', 'Refactor sync layer'][i % 9],
      categoryId: ['cat_work', 'cat_work', 'cat_work', 'cat_personal', 'cat_home', 'cat_health'][i % 6], status: 'done', dueDate: d(+off), completedAt: iso(d(+off), `${String(9 + i).padStart(2, '0')}:20`), createdAt: iso(d(+off - 1), '09:00') }));
  }
}

const ev = (o) => ({ id: id('e'), notes: '', categoryId: null, location: '', recurrence: null, exceptions: [], createdAt: iso(d(-10), '09:00'), updatedAt: iso(d(-10), '09:00'), ...o });
const events = [
  ev({ title: 'Daily standup', date: d(-10), start: '09:30', end: '09:45', categoryId: 'cat_work', recurrence: { freq: 'weekly', interval: 1, weekdays: [1, 2, 3, 4, 5], until: null } }),
  ev({ title: 'Meeting with product team', date: TODAY, start: '11:00', end: '12:00', categoryId: 'cat_work', location: 'Studio A' }),
  ev({ title: 'Lunch with Elif', date: TODAY, start: '12:30', end: '13:30', categoryId: 'cat_personal' }),
  ev({ title: 'Design review', date: TODAY, start: '16:00', end: '17:00', categoryId: 'cat_work' }),
  ev({ title: 'Yoga class', date: d(1), start: '08:00', end: '09:00', categoryId: 'cat_health' }),
  ev({ title: 'Press interview', date: d(1), start: '15:00', end: '16:00', categoryId: 'cat_work' }),
  ev({ title: 'Weekend market', date: d(2), start: '10:00', end: '12:00', categoryId: 'cat_home' }),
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
  { id: 'h1', name: 'Morning walk', icon: 'Footprints', color: '#34D399', days: [0,1,2,3,4,5,6], target: 1, reminderTime: '07:00', log: habitLog(0.86, 1, true), createdAt: iso(d(-45), '08:00'), archived: false, order: 0 },
  { id: 'h2', name: 'Read 20 minutes', icon: 'BookOpen', color: '#8B9CFF', days: [0,1,2,3,4,5,6], target: 1, reminderTime: '21:30', log: habitLog(0.78, 2, false), createdAt: iso(d(-45), '08:00'), archived: false, order: 1 },
  { id: 'h3', name: 'Meditate', icon: 'Brain', color: '#00C8FF', days: [1,2,3,4,5], target: 1, reminderTime: null, log: habitLog(0.82, 3, true), createdAt: iso(d(-45), '08:00'), archived: false, order: 2 },
  { id: 'h4', name: 'Drink water', icon: 'Droplets', color: '#67E8F9', days: [0,1,2,3,4,5,6], target: 1, reminderTime: null, log: habitLog(0.9, 4, true), createdAt: iso(d(-45), '08:00'), archived: false, order: 3 },
];

const notes = [
  { id: 'n1', title: 'Launch checklist', content: '# Launch week\n\n**Goal:** ship Daylen 1.0 calmly.\n\n- [x] Store screenshots\n- [x] Privacy policy\n- [ ] Launch film\n- [ ] Press kit\n\n> Think less. Live more.', pinned: true, categoryId: 'cat_work', tags: ['launch'], createdAt: iso(d(-6), '10:00'), updatedAt: iso(TODAY, '09:40') },
  { id: 'n2', title: 'Weekly reflection', content: 'Energy was high on Tuesday. Protect mornings for deep work; move calls after lunch.', pinned: false, categoryId: 'cat_personal', tags: ['review'], createdAt: iso(d(-2), '20:00'), updatedAt: iso(d(-2), '20:30') },
  { id: 'n3', title: 'Ideas for v1.1', content: '- Widgets\n- Shared projects\n- Calendar sync', pinned: false, categoryId: 'cat_learning', tags: ['ideas'], createdAt: iso(d(-1), '18:00'), updatedAt: iso(d(-1), '18:10') },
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
  { id: 'cat_work', name: 'Work', color: '#2563EB' },
  { id: 'cat_personal', name: 'Personal', color: '#00C8FF' },
  { id: 'cat_health', name: 'Health', color: '#34D399' },
  { id: 'cat_home', name: 'Home', color: '#FBBF24' },
  { id: 'cat_learning', name: 'Learning', color: '#8B9CFF' },
];

const settings = {
  name: 'Maya', avatarColor: '#00C8FF', avatarEmoji: '', purpose: 'work', language: 'en', theme: 'dark', motion: 'full', weekStart: 1, onboarded: true,
  notifications: { enabled: false, tasks: true, events: true, habits: true },
  focus: { focusMinutes: 25, shortBreakMinutes: 5, longBreakMinutes: 15, longBreakEvery: 4, autoStartBreaks: false, sound: true },
  dashboard: { order: ['focus', 'stats', 'next', 'habits', 'goals', 'weekly', 'quick'], hidden: [] },
  dismissedNotifications: [], lastBackupAt: iso(TODAY, '08:00'),
};

module.exports = {
  TODAY,
  backup: { app: 'daylen', schemaVersion: 2, exportedAt: iso(TODAY, '08:00'), settings, data: { tasks, events, habits, goals: [launch, marathon, books], notes, sessions, categories } },
};
