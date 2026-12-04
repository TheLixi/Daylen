import { motion } from 'motion/react';
import { CalendarDays, House, Layers, Plus, UserRound, Bell } from 'lucide-react';
import type { Copy } from './copy';
import { GlassFallback } from '@/three/GlassFallback';

export function PhoneFrame({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={`relative aspect-[9/19.2] w-full rounded-[38px] border border-white/10 bg-[#06080d] p-[7px] shadow-[0_40px_120px_-30px_rgba(0,140,255,0.45),0_0_0_1px_rgba(255,255,255,0.04)] ${className ?? ''}`}>
      <div className="relative h-full w-full overflow-hidden rounded-[32px] bg-[#06080d] text-[#f5f9ff]">
        <div className="flex items-center justify-between px-6 pt-3.5 text-[10px] font-semibold">
          <span>10:41</span>
          <span className="flex items-center gap-1">
            <span className="h-[7px] w-3 rounded-[2px] border border-white/80" />
          </span>
        </div>
        {children}
        <div className="absolute bottom-1.5 left-1/2 h-1 w-24 -translate-x-1/2 rounded-full bg-white/80" />
      </div>
    </div>
  );
}

function MiniNav({ active, c }: { active: number; c: Copy['phone'] }) {
  const icons = [House, CalendarDays, Layers, UserRound];
  return (
    <div className="absolute inset-x-3 bottom-5 flex items-center gap-2">
      <div className="flex h-11 flex-1 items-center justify-between rounded-full border border-white/5 bg-[#111722]/90 px-1 backdrop-blur">
        {icons.map((Icon, i) => (
          <div key={i} className={`flex h-9 flex-1 flex-col items-center justify-center rounded-full ${i === active ? 'bg-[#192333]' : ''}`}>
            <Icon size={13} className={i === active ? 'text-[#00c8ff]' : 'text-white/70'} />
            <span className={`text-[6.5px] ${i === active ? 'text-[#00c8ff]' : 'text-white/60'}`}>{c.tabs[i]}</span>
          </div>
        ))}
      </div>
      <div className="btn-neon flex h-11 w-11 items-center justify-center rounded-full">
        <Plus size={18} />
      </div>
    </div>
  );
}

export function OnboardingScreen({ c }: { c: Copy['phone'] }) {
  return (
    <div className="absolute inset-0 top-8">
      <div className="mx-5 mt-2 flex gap-1">
        {[1, 0, 0, 0].map((on, i) => (
          <span key={i} className={`h-[2px] flex-1 rounded-full ${on ? 'bg-white' : 'bg-white/20'}`} />
        ))}
      </div>
      <div className="absolute inset-x-0 top-6 h-[58%] bg-[radial-gradient(70%_60%_at_60%_40%,rgba(0,120,255,0.35),transparent_70%)]">
        <GlassFallback className="h-full w-full" />
      </div>
      <div className="absolute inset-x-5 bottom-9">
        <p className="text-[22px] leading-[1.05] tracking-[-0.04em]">
          {c.onb1}
          <br />
          {c.onb2}
        </p>
        <p className="mt-1.5 text-[8.5px] text-white/60">{c.onbBody}</p>
        <div className="mt-5 flex h-8 items-center justify-center rounded-full bg-[#f5f9ff] text-[9px] font-semibold text-[#06080d]">{c.start}</div>
      </div>
    </div>
  );
}

export function TodayScreen({ c }: { c: Copy['phone'] }) {
  return (
    <div className="absolute inset-0 top-8 px-3.5">
      <div className="mt-3 flex items-start justify-between">
        <div>
          <p className="text-[13px] font-medium tracking-tight">{c.hey}, Deniz!</p>
          <p className="text-[7.5px] text-white/55">{c.sub}</p>
        </div>
        <span className="flex h-6 w-6 items-center justify-center rounded-full border border-white/10 bg-[#111722]">
          <Bell size={10} />
        </span>
      </div>
      <motion.div
        className="neon-card mt-3 p-2.5"
        animate={{ boxShadow: ['0 10px 30px -12px rgba(0,160,255,0.4)', '0 10px 40px -8px rgba(0,180,255,0.7)', '0 10px 30px -12px rgba(0,160,255,0.4)'] }}
        transition={{ duration: 4, repeat: Infinity }}
      >
        <p className="text-[6px] text-white/60">Daylen</p>
        <p className="text-[10.5px] font-medium">{c.focus}</p>
        <p className="text-[7px] text-white/60">
          {c.light} · <span className="text-[#67e8f9]">{c.high}</span>
        </p>
      </motion.div>
      <div className="mt-2 grid grid-cols-2 gap-1.5">
        <div className="card col-span-2 flex gap-2 !rounded-[14px] p-2.5">
          <span className="accent-bar" />
          <div className="flex-1">
            <p className="num text-[24px]">17</p>
            <p className="mt-1 text-[8px]">{c.current}</p>
            <p className="text-[6.5px] text-white/50">+3</p>
          </div>
          <div className="flex-1 border-l border-[#202c3d] pl-2 text-[7px]">
            {c.tasks.map((x, i) => (
              <p key={x} className={i === 0 ? 'text-white' : i === 1 ? 'text-white/60' : 'text-white/30'}>
                {x}
              </p>
            ))}
            <p className="mt-1 text-[7px] text-[#00c8ff]">+14</p>
          </div>
        </div>
        <div className="card flex gap-1.5 !rounded-[14px] p-2.5">
          <span className="accent-bar" />
          <div className="flex-1">
            <p className="num text-[22px]">4</p>
            <p className="mt-1 text-[7.5px]">{c.progress}</p>
            <div className="mt-1 h-[2px] rounded bg-[#192333]">
              <motion.div className="h-full rounded bg-[#00c8ff]" initial={{ width: '0%' }} whileInView={{ width: '62%' }} transition={{ duration: 1.4, delay: 0.3 }} />
            </div>
          </div>
        </div>
        <div className="card !rounded-[14px] p-2.5">
          <p className="num text-[22px]">46</p>
          <p className="mt-1 text-[7.5px]">{c.done}</p>
          <p className="text-[6.5px] text-white/50">{c.week}</p>
        </div>
      </div>
      <p className="mt-3 text-[10px] font-medium">{c.next}</p>
      <div className="card mt-1.5 flex gap-2 !rounded-[14px] p-2.5">
        <span className="accent-bar" />
        <div>
          <p className="text-[6.5px] text-white/50">{c.events[2][0]}</p>
          <p className="text-[9px]">{c.events[2][1]}</p>
          <p className="text-[6.5px] text-white/50">{c.events[2][2]}</p>
        </div>
      </div>
      <MiniNav active={0} c={c} />
    </div>
  );
}

export function PlannerScreen({ c }: { c: Copy['phone'] }) {
  const days = [
    ['W', 26],
    ['T', 27],
    ['F', 28],
    ['S', 29],
    ['S', 30],
    ['M', 1],
    ['T', 2],
  ] as const;
  return (
    <div className="absolute inset-0 top-8 px-3.5">
      <p className="mt-3 text-[14px] font-medium tracking-tight">{c.planner}</p>
      <div className="mt-2.5 flex justify-between">
        {days.map(([d, n], i) => (
          <div key={i} className={`flex h-9 w-[26px] flex-col items-center justify-center rounded-[9px] ${i === 1 ? 'bg-gradient-to-b from-[#3ad8ff] to-[#00c8ff] text-[#021018] shadow-[0_6px_18px_-4px_rgba(0,200,255,0.8)]' : ''}`}>
            <span className={`text-[6px] ${i === 1 ? '' : 'text-white/50'}`}>{d}</span>
            <span className="text-[9.5px] font-medium">{n}</span>
          </div>
        ))}
      </div>
      <div className="relative mt-3">
        {['07:00', '08:00', '09:00', '10:00', '11:00', '12:00', '13:00'].map((h, i) => (
          <div key={h} className="flex h-[38px] items-start">
            <span className="w-8 -translate-y-1 text-[6.5px] text-white/45">{h}</span>
            <span className="mt-0 flex-1 border-t border-[#202c3d]/70" />
            {i === 3 && null}
          </div>
        ))}
        {[
          { top: 4, h: 34, e: c.events[0] },
          { top: 62, h: 34, e: c.events[1] },
          { top: 156, h: 34, e: c.events[2] },
        ].map((x, i) => (
          <motion.div
            key={i}
            initial={{ opacity: 0, x: 12 }}
            whileInView={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.2 + i * 0.15, type: 'spring', stiffness: 200, damping: 22 }}
            className="absolute left-9 right-0 flex gap-1.5 rounded-[10px] border border-[#202c3d] bg-[#111722] p-1.5"
            style={{ top: x.top, height: x.h }}
          >
            <span className="w-[2px] rounded bg-[#00c8ff] shadow-[0_0_6px_#00c8ff]" />
            <div>
              <p className="text-[5.5px] text-white/50">{x.e[0]}</p>
              <p className="text-[8px] leading-tight">{x.e[1]}</p>
              <p className="text-[5.5px] text-white/50">{x.e[2]}</p>
            </div>
          </motion.div>
        ))}
        <div className="absolute left-7 right-0 top-[128px] flex items-center">
          <span className="pulse-dot h-1.5 w-1.5 rounded-full bg-[#00c8ff]" />
          <span className="h-[1.5px] flex-1 bg-[#00c8ff] shadow-[0_0_8px_#00c8ff]" />
        </div>
      </div>
      <MiniNav active={1} c={c} />
    </div>
  );
}
