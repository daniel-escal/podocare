import { formatPrice, type StatsOverview } from '@podocare/contracts';
import type { ReactNode } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  Legend,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { formatDay } from '../lib/time';
import { EmptyState } from '../ui/QueryState';

const axis = {
  stroke: 'var(--border)',
  tick: { fill: 'var(--muted-foreground)', fontSize: 12 },
  tickLine: false,
};
const tooltip = {
  contentStyle: {
    background: 'var(--popover)',
    border: '1px solid var(--border)',
    borderRadius: 6,
    fontSize: 13,
  },
  isAnimationActive: false,
};

function Panel({
  title,
  summary,
  empty,
  children,
}: {
  title: string;
  summary: string;
  empty: boolean;
  children: ReactNode;
}) {
  return (
    <section className="min-w-0 rounded-lg border bg-card p-4">
      <h2 className="font-semibold">{title}</h2>
      {empty ? (
        <EmptyState title="Sin citas en este periodo">Prueba con un periodo más largo.</EmptyState>
      ) : (
        <figure role="img" aria-label={summary} className="mt-3 h-56 tabular-nums">
          <ResponsiveContainer width="100%" height="100%">
            {children as React.ReactElement}
          </ResponsiveContainer>
        </figure>
      )}
    </section>
  );
}

export function DailyChart({ daily }: { daily: StatsOverview['daily'] }) {
  const total = daily.reduce((n, d) => n + d.appointments, 0);
  const cancelled = daily.reduce((n, d) => n + d.cancelled, 0);
  return (
    <Panel
      title="Actividad diaria"
      empty={total + cancelled === 0}
      summary={`Citas por día: ${total} citas y ${cancelled} cancelaciones en ${daily.length} días.`}
    >
      <LineChart data={daily} margin={{ left: -24, right: 8, top: 4 }} accessibilityLayer={false}>
        <CartesianGrid stroke="var(--border)" vertical={false} />
        <XAxis
          dataKey="date"
          {...axis}
          minTickGap={24}
          tickFormatter={(d: string) => formatDay(d, 'd LLL')}
        />
        <YAxis {...axis} axisLine={false} allowDecimals={false} />
        <Tooltip {...tooltip} labelFormatter={(d) => formatDay(String(d))} />
        <Legend
          verticalAlign="top"
          align="right"
          height={28}
          iconType="plainline"
          wrapperStyle={{ fontSize: 12 }}
        />
        <Line
          dataKey="appointments"
          name="Citas"
          stroke="var(--primary)"
          strokeWidth={2}
          dot={false}
          isAnimationActive={false}
        />
        <Line
          dataKey="cancelled"
          name="Canceladas"
          stroke="var(--warning)"
          strokeWidth={1.5}
          strokeDasharray="4 3"
          dot={false}
          isAnimationActive={false}
        />
      </LineChart>
    </Panel>
  );
}

export function MonthlyChart({ monthly }: { monthly: StatsOverview['monthly'] }) {
  return (
    <Panel
      title="Ingresos previstos por mes"
      empty={monthly.length === 0}
      summary={`Ingresos por mes: ${monthly.map((m) => `${formatDay(`${m.month}-01`, 'LLLL yyyy')}, ${formatPrice(m.revenueCents)} en ${m.appointments} citas`).join('; ')}.`}
    >
      <BarChart data={monthly} margin={{ left: -4, right: 8, top: 4 }} accessibilityLayer={false}>
        <CartesianGrid stroke="var(--border)" vertical={false} />
        <XAxis
          dataKey="month"
          {...axis}
          tickFormatter={(m: string) => formatDay(`${m}-01`, 'LLL yy')}
        />
        <YAxis
          {...axis}
          axisLine={false}
          tickFormatter={(c: number) => formatPrice(c)}
          width={72}
        />
        <Tooltip
          {...tooltip}
          cursor={{ fill: 'var(--secondary)' }}
          labelFormatter={(m) => formatDay(`${String(m)}-01`, 'LLLL yyyy')}
          formatter={(value) => [formatPrice(Number(value)), 'Ingresos previstos']}
        />
        <Bar
          dataKey="revenueCents"
          fill="var(--primary)"
          radius={[4, 4, 0, 0]}
          maxBarSize={48}
          isAnimationActive={false}
        />
      </BarChart>
    </Panel>
  );
}
