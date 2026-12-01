import { Bar, CartesianGrid, Cell, ComposedChart, Line, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import type { DayPoint } from '@/lib/stats';
import { formatDate } from '@/lib/date';
import { useT } from '@/i18n';
import { useReducedMotionPref } from '@/lib/hooks';

export function ChartTooltip({ active, payload, label, locale }: { active?: boolean; payload?: Array<{ name?: string; value?: number; color?: string }>; label?: string; locale: string }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="glass-strong rounded-xl px-3 py-2 text-[12px] shadow-xl">
      <p className="mb-1 text-muted">{label ? formatDate(label, locale, { weekday: 'short', day: 'numeric', month: 'short' }) : ''}</p>
      {payload.map((p) => (
        <p key={p.name} className="flex items-center gap-2">
          <span className="h-2 w-2 rounded-full" style={{ background: p.color }} />
          <span className="text-muted">{p.name}</span>
          <span className="ml-auto font-medium tabular-nums">{p.value}</span>
        </p>
      ))}
    </div>
  );
}

export function WeeklyChart({ data, today, locale }: { data: DayPoint[]; today: string; locale: string }) {
  const t = useT();
  const reduced = useReducedMotionPref();
  return (
    <div className="h-[150px] w-full" role="img" aria-label={t('today.weekly')}>
      <ResponsiveContainer width="100%" height="100%">
        <ComposedChart data={data} margin={{ top: 12, right: 4, left: 4, bottom: 0 }}>
          <defs>
            <linearGradient id="wk-bar" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--ice)" />
              <stop offset="55%" stopColor="var(--neon)" />
              <stop offset="100%" stopColor="var(--electric)" stopOpacity={0.6} />
            </linearGradient>
          </defs>
          <CartesianGrid vertical={false} stroke="var(--line)" strokeDasharray="3 5" />
          <XAxis
            dataKey="date"
            tickLine={false}
            axisLine={false}
            tick={{ fill: 'var(--muted)', fontSize: 11 }}
            tickFormatter={(d: string) => formatDate(d, locale, { weekday: 'narrow' })}
          />
          <YAxis yAxisId="t" hide allowDecimals={false} />
          <YAxis yAxisId="f" hide orientation="right" />
          <Tooltip cursor={{ fill: 'var(--surface)', opacity: 0.5 }} content={<ChartTooltip locale={locale} />} />
          <Bar yAxisId="t" dataKey="tasks" name={t('insights.tasks')} radius={[6, 6, 6, 6]} maxBarSize={22} isAnimationActive={!reduced} animationDuration={900}>
            {data.map((d) => (
              <Cell key={d.date} fill={d.date === today ? 'url(#wk-bar)' : 'var(--neon)'} fillOpacity={d.date === today ? 1 : 0.22} />
            ))}
          </Bar>
          <Line
            yAxisId="f"
            type="monotone"
            dataKey="focus"
            name={t('insights.focusMin')}
            stroke="var(--neon)"
            strokeWidth={2}
            dot={false}
            activeDot={{ r: 4, fill: 'var(--neon)' }}
            isAnimationActive={!reduced}
            animationDuration={1200}
          />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
}
