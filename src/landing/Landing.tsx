import { useEffect, useMemo, useRef, useState } from 'react';
import { motion, useScroll, useTransform, type MotionValue } from 'motion/react';
import { ArrowRight, BarChart3, CalendarDays, Command, Download, Layers, Lock, NotebookPen, Repeat, Smartphone, Sparkles, Timer, WifiOff } from 'lucide-react';
import { Logo, LogoMark } from '@/brand/Logo';
import { GlassHero } from '@/three/GlassHero';
import { copy, type Copy } from './copy';
import { OnboardingScreen, PhoneFrame, PlannerScreen, TodayScreen } from './PhoneScreens';

type Lang = 'tr' | 'en';

function detectLang(): Lang {
  const q = new URLSearchParams(location.search).get('lang');
  if (q === 'en' || q === 'tr') return q;
  try {
    const saved = localStorage.getItem('daylen.landing.lang');
    if (saved === 'en' || saved === 'tr') return saved;
  } catch {
    /* ignore */
  }
  return navigator.language.toLowerCase().startsWith('tr') ? 'tr' : 'en';
}

const rise = {
  hidden: { opacity: 0, y: 28 },
  show: { opacity: 1, y: 0, transition: { type: 'spring' as const, stiffness: 120, damping: 20 } },
};

export function Landing() {
  const [lang, setLang] = useState<Lang>(detectLang);
  const c = copy[lang];
  useEffect(() => {
    document.documentElement.lang = lang;
    try {
      localStorage.setItem('daylen.landing.lang', lang);
    } catch {
      /* ignore */
    }
  }, [lang]);

  return (
    <div className="relative overflow-x-clip bg-[#06080d] text-[#f5f9ff]" data-theme="dark">
      <Nav c={c} lang={lang} setLang={setLang} />
      <Hero c={c} />
      <Screens c={c} />
      <Features c={c} />
      <Statement text={c.statement} />
      <Privacy c={c} />
      <FinalCta c={c} />
      <Footer c={c} />
    </div>
  );
}

function Nav({ c, lang, setLang }: { c: Copy; lang: Lang; setLang: (l: Lang) => void }) {
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 24);
    on();
    window.addEventListener('scroll', on, { passive: true });
    return () => window.removeEventListener('scroll', on);
  }, []);
  return (
    <motion.header
      initial={{ y: -30, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ type: 'spring', stiffness: 160, damping: 22, delay: 0.1 }}
      className="fixed inset-x-0 top-0 z-50 flex justify-center px-4 pt-[max(12px,env(safe-area-inset-top))]"
    >
      <nav
        className={`flex w-full max-w-6xl items-center gap-4 rounded-full px-4 py-2.5 transition-all duration-500 ${scrolled ? 'glass-strong shadow-[0_20px_50px_-20px_rgba(0,0,0,0.9)]' : 'border border-transparent'}`}
        aria-label="Main"
      >
        <a href="/" aria-label="Daylen">
          <Logo size={28} />
        </a>
        <div className="ml-6 hidden items-center gap-6 text-[13.5px] text-[#8996aa] md:flex">
          <a href="#features" className="hover:text-white">
            {c.nav.features}
          </a>
          <a href="#screens" className="hover:text-white">
            {c.nav.focus}
          </a>
          <a href="#privacy" className="hover:text-white">
            {c.nav.privacy}
          </a>
        </div>
        <div className="ml-auto flex items-center gap-2">
          <button
            onClick={() => setLang(lang === 'tr' ? 'en' : 'tr')}
            className="rounded-full border border-[#202c3d] px-3 py-1.5 text-[12px] text-[#8996aa] hover:text-white"
            aria-label="Language"
          >
            {lang === 'tr' ? 'EN' : 'TR'}
          </button>
          <a href="/app/" className="btn-neon rounded-full px-4 py-2 text-[13px] font-medium">
            {c.nav.open}
          </a>
        </div>
      </nav>
    </motion.header>
  );
}

function Hero({ c }: { c: Copy }) {
  const ref = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end start'] });
  const y = useTransform(scrollYProgress, [0, 1], [0, 160]);
  const scale = useTransform(scrollYProgress, [0, 1], [1, 0.85]);
  const opacity = useTransform(scrollYProgress, [0, 0.8], [1, 0]);
  const textY = useTransform(scrollYProgress, [0, 1], [0, -60]);

  return (
    <section ref={ref} className="relative flex min-h-[100svh] items-center overflow-hidden pt-24">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(60%_50%_at_70%_35%,rgba(0,110,255,0.32),transparent_70%),radial-gradient(40%_40%_at_10%_90%,rgba(0,200,255,0.10),transparent_70%)]" />
      <div className="dot-grid pointer-events-none absolute inset-0 opacity-60 [mask-image:radial-gradient(70%_60%_at_50%_40%,black,transparent)]" />

      <div className="relative mx-auto grid w-full max-w-6xl grid-cols-1 items-center gap-6 px-6 lg:grid-cols-[1.05fr_1fr]">
        <motion.div style={{ y: textY }} initial="hidden" animate="show" variants={{ hidden: {}, show: { transition: { staggerChildren: 0.09, delayChildren: 0.3 } } }} className="relative z-10 order-2 lg:order-1">
          <motion.p variants={rise} className="mb-5 inline-flex items-center gap-2 rounded-full border border-[#202c3d] bg-[#111722]/60 px-3 py-1.5 text-[12px] text-[#8996aa] backdrop-blur">
            <span className="pulse-dot h-1.5 w-1.5 rounded-full bg-[#00c8ff]" /> {c.hero.eyebrow}
          </motion.p>
          <h1 className="text-[clamp(46px,6.4vw,92px)] font-normal leading-[0.95] tracking-[-0.055em]">
            <motion.span variants={rise} className="block">
              {c.hero.title1}
            </motion.span>
            <motion.span variants={rise} className="block bg-gradient-to-r from-[#f5f9ff] via-[#67e8f9] to-[#00c8ff] bg-clip-text text-transparent">
              {c.hero.title2}
            </motion.span>
          </h1>
          <motion.p variants={rise} className="mt-6 max-w-lg text-[16.5px] leading-relaxed text-[#8996aa]">
            {c.hero.body}
          </motion.p>
          <motion.div variants={rise} className="mt-9 flex flex-wrap items-center gap-3">
            <a href="/app/" className="group inline-flex h-13 items-center gap-2 rounded-full bg-[#f5f9ff] px-7 text-[15px] font-medium text-[#06080d] shadow-[0_14px_40px_-12px_rgba(255,255,255,0.4)] transition-transform hover:-translate-y-0.5">
              {c.hero.cta}
              <ArrowRight size={17} className="transition-transform group-hover:translate-x-1" />
            </a>
            <a href="#screens" className="inline-flex h-13 items-center rounded-full border border-[#202c3d] px-6 text-[15px] text-[#f5f9ff]/90 hover:border-[#00c8ff]/50">
              {c.hero.secondary}
            </a>
          </motion.div>
          <motion.ul variants={rise} className="mt-8 flex flex-wrap gap-x-5 gap-y-2 text-[12.5px] text-[#8996aa]">
            {c.hero.meta.map((m) => (
              <li key={m} className="flex items-center gap-2">
                <span className="h-1 w-1 rounded-full bg-[#00c8ff]" />
                {m}
              </li>
            ))}
          </motion.ul>
        </motion.div>

        <motion.div style={{ y, scale, opacity }} className="relative order-1 h-[46svh] lg:order-2 lg:h-[78svh]">
          <motion.div initial={{ opacity: 0, scale: 0.85 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 1.4, ease: [0.22, 1, 0.36, 1] }} className="absolute inset-0">
            <GlassHero className="h-full w-full" reducedOverride={false} delay={1000} />
          </motion.div>
        </motion.div>
      </div>
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-32 bg-gradient-to-b from-transparent to-[#06080d]" />
    </section>
  );
}

function Screens({ c }: { c: Copy }) {
  const ref = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'end start'] });
  const leftX = useTransform(scrollYProgress, [0.1, 0.5], [120, 0]);
  const rightX = useTransform(scrollYProgress, [0.1, 0.5], [-120, 0]);
  const sideRotL = useTransform(scrollYProgress, [0.1, 0.5], [-14, -6]);
  const sideRotR = useTransform(scrollYProgress, [0.1, 0.5], [14, 6]);
  const centerY = useTransform(scrollYProgress, [0.1, 0.5], [80, -10]);
  const glow = useTransform(scrollYProgress, [0.2, 0.5], [0, 1]);

  return (
    <section id="screens" ref={ref} className="relative py-28 md:py-40">
      <motion.div style={{ opacity: glow }} className="pointer-events-none absolute inset-x-0 top-1/3 mx-auto h-[60%] max-w-5xl bg-[radial-gradient(50%_50%_at_50%_50%,rgba(0,110,255,0.35),transparent_70%)] blur-2xl" />
      <div className="relative mx-auto max-w-6xl px-6">
        <motion.div initial="hidden" whileInView="show" viewport={{ once: true, margin: '-15%' }} variants={{ hidden: {}, show: { transition: { staggerChildren: 0.1 } } }} className="mx-auto max-w-2xl text-center">
          <motion.h2 variants={rise} className="text-[clamp(32px,5vw,56px)] font-normal leading-[1.02] tracking-[-0.045em]">
            {c.screens.title}
          </motion.h2>
          <motion.p variants={rise} className="mt-4 text-[16px] text-[#8996aa]">
            {c.screens.body}
          </motion.p>
        </motion.div>

        <div className="relative mx-auto mt-16 flex max-w-5xl items-end justify-center gap-4 md:gap-8">
          <Phone x={leftX} rotate={sideRotL} className="hidden w-[30%] sm:block">
            <OnboardingScreen c={c.phone} />
          </Phone>
          <Phone y={centerY} className="z-10 w-[72%] sm:w-[34%]">
            <TodayScreen c={c.phone} />
          </Phone>
          <Phone x={rightX} rotate={sideRotR} className="hidden w-[30%] sm:block">
            <PlannerScreen c={c.phone} />
          </Phone>
        </div>
      </div>
    </section>
  );
}

function Phone({ children, className, x, y, rotate }: { children: React.ReactNode; className?: string; x?: MotionValue<number>; y?: MotionValue<number>; rotate?: MotionValue<number> }) {
  return (
    <motion.div style={{ x, y, rotate }} className={className}>
      <PhoneFrame>{children}</PhoneFrame>
    </motion.div>
  );
}

function Features({ c }: { c: Copy }) {
  const f = c.features.items;
  const cells: Array<{ key: keyof typeof f; icon: typeof Sparkles; span: string; visual?: React.ReactNode }> = [
    { key: 'focus', icon: Sparkles, span: 'md:col-span-4 md:row-span-2', visual: <FocusVisual label={c.phone.focus} sub={`${c.phone.light} · ${c.phone.high}`} /> },
    { key: 'planner', icon: CalendarDays, span: 'md:col-span-2 md:row-span-2', visual: <TimelineVisual /> },
    { key: 'habits', icon: Repeat, span: 'md:col-span-2', visual: <RingsVisual /> },
    { key: 'goals', icon: Layers, span: 'md:col-span-2', visual: <BarsVisual /> },
    { key: 'pomodoro', icon: Timer, span: 'md:col-span-2', visual: <TimerVisual /> },
    { key: 'notes', icon: NotebookPen, span: 'md:col-span-2' },
    { key: 'insights', icon: BarChart3, span: 'md:col-span-2', visual: <ChartVisual /> },
    { key: 'command', icon: Command, span: 'md:col-span-2', visual: <KbdVisual /> },
  ];
  return (
    <section id="features" className="relative py-24 md:py-32">
      <div className="mx-auto max-w-6xl px-6">
        <motion.div initial="hidden" whileInView="show" viewport={{ once: true, margin: '-15%' }} variants={{ hidden: {}, show: { transition: { staggerChildren: 0.1 } } }} className="max-w-2xl">
          <motion.h2 variants={rise} className="text-[clamp(32px,5vw,56px)] font-normal leading-[1.02] tracking-[-0.045em]">
            {c.features.title}
          </motion.h2>
          <motion.p variants={rise} className="mt-4 text-[16px] text-[#8996aa]">
            {c.features.body}
          </motion.p>
        </motion.div>
        <motion.div
          initial="hidden"
          whileInView="show"
          viewport={{ once: true, margin: '-10%' }}
          variants={{ hidden: {}, show: { transition: { staggerChildren: 0.06 } } }}
          className="mt-12 grid auto-rows-[minmax(190px,auto)] grid-cols-1 gap-3 md:grid-cols-8 md:gap-4"
        >
          {cells.map((cell) => {
            const Icon = cell.icon;
            const [title, body] = f[cell.key];
            return (
              <motion.article
                key={cell.key}
                variants={rise}
                whileHover={{ y: -4 }}
                className={`card group relative flex flex-col overflow-hidden p-6 ${cell.span} ${cell.key === 'focus' ? '!border-[#67e8f9]/25' : ''}`}
              >
                {cell.key === 'focus' && <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(80%_80%_at_100%_0%,rgba(0,200,255,0.25),transparent_60%),radial-gradient(70%_70%_at_80%_110%,rgba(37,99,235,0.35),transparent_60%)]" />}
                <span className="relative flex h-10 w-10 items-center justify-center rounded-2xl border border-[#00c8ff]/20 bg-[#00c8ff]/10 text-[#00c8ff]">
                  <Icon size={19} />
                </span>
                <h3 className="relative mt-5 text-[19px] font-medium tracking-tight">{title}</h3>
                <p className="relative mt-1.5 max-w-sm text-[14px] leading-relaxed text-[#8996aa]">{body}</p>
                {cell.visual && <div className="relative mt-auto pt-6">{cell.visual}</div>}
              </motion.article>
            );
          })}
        </motion.div>
      </div>
    </section>
  );
}

function FocusVisual({ label, sub }: { label: string; sub: string }) {
  return (
    <div className="neon-card max-w-md p-4">
      <p className="text-[10px] text-white/60">Daylen</p>
      <p className="text-[17px] font-medium">{label}</p>
      <p className="text-[11px] text-[#67e8f9]">{sub}</p>
      <div className="mt-3 flex flex-col gap-2">
        {[0.9, 0.7, 0.5].map((w, i) => (
          <motion.div key={i} initial={{ width: 0 }} whileInView={{ width: `${w * 100}%` }} transition={{ delay: 0.3 + i * 0.15, duration: 0.9, ease: [0.22, 1, 0.36, 1] }} className="flex h-2 items-center rounded-full bg-white/20">
            <span className="h-2 w-2 rounded-full bg-[#67e8f9] shadow-[0_0_8px_#67e8f9]" />
          </motion.div>
        ))}
      </div>
    </div>
  );
}

function TimelineVisual() {
  return (
    <div className="relative h-36">
      {[0, 1, 2, 3].map((i) => (
        <div key={i} className="absolute inset-x-0 border-t border-[#202c3d]" style={{ top: i * 36 }} />
      ))}
      {[
        { t: 6, h: 28, w: '80%' },
        { t: 44, h: 40, w: '60%' },
        { t: 96, h: 30, w: '72%' },
      ].map((b, i) => (
        <motion.div
          key={i}
          initial={{ opacity: 0, x: 20 }}
          whileInView={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.2 + i * 0.12, type: 'spring', stiffness: 160, damping: 18 }}
          className="absolute left-0 flex items-stretch gap-2 rounded-xl border border-[#202c3d] bg-[#192333]/80 p-1.5"
          style={{ top: b.t, height: b.h, width: b.w }}
        >
          <span className="w-[2px] rounded bg-[#00c8ff] shadow-[0_0_8px_#00c8ff]" />
          <span className="my-auto h-1.5 w-1/2 rounded bg-white/20" />
        </motion.div>
      ))}
      <motion.div className="absolute inset-x-0 flex items-center" initial={{ top: 20 }} whileInView={{ top: 82 }} transition={{ duration: 2.2, ease: 'easeInOut' }}>
        <span className="h-2 w-2 rounded-full bg-[#00c8ff]" />
        <span className="h-px flex-1 bg-[#00c8ff] shadow-[0_0_8px_#00c8ff]" />
      </motion.div>
    </div>
  );
}

function RingsVisual() {
  return (
    <div className="flex gap-3">
      {[0.8, 0.55, 1].map((v, i) => (
        <svg key={i} width="52" height="52" className="-rotate-90">
          <circle cx="26" cy="26" r="21" stroke="#192333" strokeWidth="5" fill="none" />
          <motion.circle
            cx="26"
            cy="26"
            r="21"
            stroke={['#00C8FF', '#67E8F9', '#2563EB'][i]}
            strokeWidth="5"
            strokeLinecap="round"
            fill="none"
            initial={{ pathLength: 0 }}
            whileInView={{ pathLength: v }}
            transition={{ delay: 0.2 + i * 0.15, duration: 1.2, ease: [0.22, 1, 0.36, 1] }}
          />
        </svg>
      ))}
    </div>
  );
}

function BarsVisual() {
  return (
    <div className="flex flex-col gap-2.5">
      {[0.72, 0.4, 0.9].map((v, i) => (
        <div key={i} className="h-1.5 overflow-hidden rounded-full bg-[#192333]">
          <motion.div className="h-full rounded-full bg-gradient-to-r from-[#2563eb] via-[#00c8ff] to-[#67e8f9]" initial={{ width: 0 }} whileInView={{ width: `${v * 100}%` }} transition={{ delay: 0.2 + i * 0.12, duration: 1.1 }} />
        </div>
      ))}
    </div>
  );
}

function TimerVisual() {
  return (
    <div className="flex items-center gap-4">
      <svg width="64" height="64" className="-rotate-90">
        <circle cx="32" cy="32" r="27" stroke="#192333" strokeWidth="5" fill="none" />
        <motion.circle cx="32" cy="32" r="27" stroke="#00C8FF" strokeWidth="5" strokeLinecap="round" fill="none" initial={{ pathLength: 1 }} whileInView={{ pathLength: 0.35 }} transition={{ duration: 3, ease: 'linear' }} style={{ filter: 'drop-shadow(0 0 6px #00c8ff)' }} />
      </svg>
      <span className="num text-[34px] font-light">25:00</span>
    </div>
  );
}

function ChartVisual() {
  const bars = [3, 5, 2, 6, 4, 7, 5];
  return (
    <div className="flex h-16 items-end gap-1.5">
      {bars.map((b, i) => (
        <motion.span
          key={i}
          className={`flex-1 rounded-md ${i === 5 ? 'bg-gradient-to-t from-[#2563eb] to-[#67e8f9] shadow-[0_0_14px_-2px_#00c8ff]' : 'bg-[#00c8ff]/25'}`}
          initial={{ height: 0 }}
          whileInView={{ height: `${(b / 7) * 100}%` }}
          transition={{ delay: i * 0.06, type: 'spring', stiffness: 120, damping: 16 }}
        />
      ))}
    </div>
  );
}

function KbdVisual() {
  return (
    <div className="flex items-center gap-2">
      {['⌘', 'K'].map((k) => (
        <kbd key={k} className="flex h-11 min-w-11 items-center justify-center rounded-xl border border-[#202c3d] bg-[#192333] px-3 text-[16px] shadow-[inset_0_-2px_0_rgba(0,0,0,0.4)]">
          {k}
        </kbd>
      ))}
      <span className="ml-2 h-px flex-1 bg-gradient-to-r from-[#00c8ff] to-transparent" />
    </div>
  );
}

function Statement({ text }: { text: string }) {
  const ref = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start 0.85', 'end 0.4'] });
  const words = useMemo(() => text.split(' '), [text]);
  return (
    <section ref={ref} className="relative py-28 md:py-40">
      <p className="mx-auto max-w-5xl px-6 text-center text-[clamp(30px,5.4vw,68px)] font-normal leading-[1.08] tracking-[-0.045em]">
        {words.map((w, i) => (
          <Word key={i} progress={scrollYProgress} range={[i / words.length, (i + 1) / words.length]}>
            {w}
          </Word>
        ))}
      </p>
    </section>
  );
}

function Word({ children, progress, range }: { children: string; progress: MotionValue<number>; range: [number, number] }) {
  const opacity = useTransform(progress, range, [0.14, 1]);
  const color = useTransform(progress, [range[0], range[1]], ['#8996aa', '#f5f9ff']);
  return (
    <motion.span style={{ opacity, color }} className="mr-[0.25em] inline-block">
      {children}
    </motion.span>
  );
}

function Privacy({ c }: { c: Copy }) {
  const icons = [WifiOff, Download, Smartphone, Lock];
  return (
    <section id="privacy" className="relative py-20 md:py-28">
      <div className="mx-auto grid max-w-6xl grid-cols-1 gap-10 px-6 md:grid-cols-2 md:items-center">
        <motion.div initial="hidden" whileInView="show" viewport={{ once: true, margin: '-15%' }} variants={{ hidden: {}, show: { transition: { staggerChildren: 0.1 } } }}>
          <motion.h2 variants={rise} className="text-[clamp(32px,4.6vw,52px)] font-normal leading-[1.02] tracking-[-0.045em]">
            {c.privacy.title}
          </motion.h2>
          <motion.p variants={rise} className="mt-4 max-w-md text-[16px] leading-relaxed text-[#8996aa]">
            {c.privacy.body}
          </motion.p>
        </motion.div>
        <motion.ul initial="hidden" whileInView="show" viewport={{ once: true, margin: '-15%' }} variants={{ hidden: {}, show: { transition: { staggerChildren: 0.08 } } }} className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {c.privacy.points.map((p, i) => {
            const Icon = icons[i];
            return (
              <motion.li key={p} variants={rise} className="card flex items-center gap-3 p-4">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[#00c8ff]/10 text-[#00c8ff]">
                  <Icon size={18} />
                </span>
                <span className="text-[14.5px]">{p}</span>
              </motion.li>
            );
          })}
        </motion.ul>
      </div>
    </section>
  );
}

function FinalCta({ c }: { c: Copy }) {
  return (
    <section className="relative overflow-hidden py-28 md:py-36">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(45%_55%_at_50%_60%,rgba(0,120,255,0.35),transparent_70%)]" />
      <motion.div initial="hidden" whileInView="show" viewport={{ once: true, margin: '-15%' }} variants={{ hidden: {}, show: { transition: { staggerChildren: 0.1 } } }} className="relative mx-auto flex max-w-3xl flex-col items-center px-6 text-center">
        <motion.div variants={rise} animate={{ rotate: [0, 6, 0] }} transition={{ duration: 8, repeat: Infinity, ease: 'easeInOut' }}>
          <LogoMark size={72} />
        </motion.div>
        <motion.h2 variants={rise} className="mt-8 text-[clamp(40px,7vw,84px)] font-normal leading-[0.98] tracking-[-0.055em]">
          {c.final.title}
        </motion.h2>
        <motion.a variants={rise} href="/app/" className="btn-neon group mt-10 inline-flex h-14 items-center gap-2 rounded-full px-8 text-[16px] font-medium">
          {c.final.cta}
          <ArrowRight size={18} className="transition-transform group-hover:translate-x-1" />
        </motion.a>
        <motion.p variants={rise} className="mt-4 text-[13px] text-[#8996aa]">
          {c.final.note}
        </motion.p>
      </motion.div>
    </section>
  );
}

function Footer({ c }: { c: Copy }) {
  return (
    <footer className="relative border-t border-[#202c3d]/70">
      <div className="mx-auto flex max-w-6xl flex-col gap-8 px-6 py-12 md:flex-row md:items-end md:justify-between">
        <div>
          <Logo size={30} />
          <p className="mt-3 text-[14px] text-[#8996aa]">Make every day yours.</p>
        </div>
        <div className="flex flex-col gap-1 text-[12.5px] text-[#8996aa] md:text-right">
          <p className="text-[11px] uppercase tracking-[0.24em] text-[#f5f9ff]/80">Lixi Development</p>
          <p>{c.footer.made}</p>
          <p>
            © {new Date().getFullYear()} Lixi Development. {c.footer.rights}
          </p>
        </div>
      </div>
    </footer>
  );
}
