import { createContext, useContext } from 'react';

export type Lang = 'en' | 'tr';
export const LangContext = createContext<Lang>('en');
export const useLang = () => useContext(LangContext);

const COPY = {
  en: {
    locale: 'en-US',
    presents: 'PRESENTS',
    chaos: ['Too many tasks.', 'Too many plans.', 'Too much noise.'],
    chaosTasks: ['Reply to 14 emails', 'Quarterly report', 'Renew passport', 'Team sync', 'Pick up groceries', 'Fix login bug', 'Call the landlord', 'Book dentist', 'Pay rent', 'Update CV', 'Prepare slides', 'Water the plants', 'Gym?', 'Read contract', 'Plan the trip', 'Invoice #1042'],
    chaosAlerts: ['3 overdue', 'Meeting in 5 min', '12 unread', 'Due today', 'Reminder', '2 conflicts', 'Deadline moved', '9 new tasks'],
    chaosDays: ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'],
    chaosNotes: ['Ideas', 'Meeting notes', 'To remember', 'Shopping'],
    overdue: 'Overdue · ',
    today: 'Today · ',
    meet: 'Meet Daylen.',
    slogan: 'Make every day yours.',
    day: ['Your day.', 'Beautifully organized.'],
    planner: ['Every moment.', 'In its place.'],
    focus: ['Less distraction.', 'More focus.'],
    toast: 'Focus session complete',
    focusToday: ['Focus today', '1h 15m'],
    steps: ['Build habits.', 'Reach goals.', 'Make room for life.'],
    hero: ['Think less.', 'Live more.'],
    product: 'A Lixi Development product',
    designedBy: 'Designed and developed by',
  },
  tr: {
    locale: 'tr-TR',
    presents: 'SUNAR',
    chaos: ['Çok fazla görev.', 'Çok fazla plan.', 'Çok fazla gürültü.'],
    chaosTasks: ['14 e-postayı yanıtla', 'Çeyrek raporu', 'Pasaportu yenile', 'Ekip toplantısı', 'Market alışverişi', 'Giriş hatasını düzelt', 'Ev sahibini ara', 'Diş randevusu', 'Kirayı öde', 'CV’yi güncelle', 'Slaytları hazırla', 'Bitkileri sula', 'Spor?', 'Sözleşmeyi oku', 'Tatili planla', 'Fatura #1042'],
    chaosAlerts: ['3 gecikmiş', '5 dk sonra toplantı', '12 okunmamış', 'Bugün son gün', 'Hatırlatıcı', '2 çakışma', 'Teslim tarihi değişti', '9 yeni görev'],
    chaosDays: ['PZT', 'SAL', 'ÇAR', 'PER', 'CUM', 'CMT', 'PAZ'],
    chaosNotes: ['Fikirler', 'Toplantı notları', 'Unutma', 'Alışveriş'],
    overdue: 'Gecikmiş · ',
    today: 'Bugün · ',
    meet: 'Karşınızda Daylen.',
    slogan: 'Make every day yours.',
    day: ['Senin günün.', 'Kusursuzca düzenli.'],
    planner: ['Her an,', 'yerli yerinde.'],
    focus: ['Daha az dağınıklık.', 'Daha çok odak.'],
    toast: 'Odak oturumu tamamlandı',
    focusToday: ['Bugün odak', '1sa 15dk'],
    steps: ['Alışkanlıklar kur.', 'Hedeflerine ulaş.', 'Hayata yer aç.'],
    hero: ['Daha az düşün.', 'Daha çok yaşa.'],
    product: 'Bir Lixi Development ürünü',
    designedBy: 'Tasarlayan ve geliştiren',
  },
} as const;

export type Copy = (typeof COPY)['en'];
export const useCopy = (): Copy => COPY[useLang()] as unknown as Copy;
