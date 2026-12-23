import { formatPrice, type StatsOverview } from '@podocare/contracts';

const percent = (ratio: number) =>
  new Intl.NumberFormat('es-ES', { style: 'percent', maximumFractionDigits: 1 }).format(ratio);

export function KpiStrip({ stats }: { stats: StatsOverview }) {
  const { today, range, patients } = stats;
  const items = [
    {
      label: 'Citas hoy',
      value: String(today.total),
      note: `${today.completed} completadas · ${today.confirmed} por atender`,
    },
    { label: 'Próximas citas', value: String(stats.upcoming), note: 'confirmadas' },
    {
      label: 'Pacientes',
      value: String(patients.total),
      note: `${patients.newInRange} nuevos en el periodo`,
    },
    {
      label: 'Cancelaciones',
      value: percent(range.cancellationRate),
      note: `${range.cancelled} de ${range.appointments} citas`,
    },
    {
      label: 'Ingresos previstos',
      value: formatPrice(range.estimatedRevenueCents),
      note: 'confirmadas y completadas',
    },
    { label: 'Cobrado', value: formatPrice(range.collectedCents), note: 'pagos registrados' },
  ];
  return (
    <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-lg border bg-border md:grid-cols-3 2xl:grid-cols-6">
      {items.map((item) => (
        <div key={item.label} className="bg-card px-4 py-3">
          <dt className="text-muted-foreground">{item.label}</dt>
          <dd>
            <span className="block text-2xl font-semibold tabular-nums">{item.value}</span>
            <span className="block text-xs text-muted-foreground">{item.note}</span>
          </dd>
        </div>
      ))}
    </dl>
  );
}
