import type { ClinicSettings, TimeRange } from '@podocare/contracts';
import { useQuery } from '@tanstack/react-query';
import { useSearchParams } from 'react-router';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { WeeklyHoursEditor } from '@/features/admin/hours/WeeklyHoursEditor';
import { keys } from '@/features/admin/lib/queries';
import { Activity } from '@/features/admin/settings/Activity';
import { ClinicForm } from '@/features/admin/settings/ClinicForm';
import { Closures } from '@/features/admin/settings/Closures';
import { Notices } from '@/features/admin/settings/Notices';
import { PoliciesForm } from '@/features/admin/settings/PoliciesForm';
import { useSettingsMutation } from '@/features/admin/settings/useSettingsMutation';
import { PageHeader } from '@/features/admin/ui/PageHeader';
import { QueryState } from '@/features/admin/ui/QueryState';
import { api } from '@/lib/api';

const TABS = [
  ['clinica', 'Clínica'],
  ['horario', 'Horario de apertura'],
  ['cierres', 'Cierres y festivos'],
  ['reservas', 'Reservas'],
  ['avisos', 'Avisos'],
  ['actividad', 'Actividad'],
] as const;

export default function SettingsPage() {
  const [params, setParams] = useSearchParams();
  const tab = TABS.find(([id]) => id === params.get('seccion'))?.[0] ?? 'clinica';
  const query = useQuery({ queryKey: keys.settings, queryFn: api.clinic.settings });
  return (
    <>
      <PageHeader title="Ajustes" />
      <Tabs
        value={tab}
        onValueChange={(v) => setParams({ seccion: v }, { replace: true })}
        className="gap-5"
      >
        <div className="max-w-full overflow-x-auto pb-1">
          <TabsList className="h-auto">
            {TABS.map(([id, label]) => (
              <TabsTrigger key={id} value={id} className="min-h-11 px-3 md:min-h-8">
                {label}
              </TabsTrigger>
            ))}
          </TabsList>
        </div>
        <QueryState query={query}>
          {(s) => (
            <>
              <TabsContent value="clinica">
                <ClinicForm settings={s} />
              </TabsContent>
              <TabsContent value="horario">
                <OpeningHours settings={s} />
              </TabsContent>
              <TabsContent value="cierres">
                <Closures closures={s.closures} />
              </TabsContent>
              <TabsContent value="reservas">
                <PoliciesForm settings={s} />
              </TabsContent>
              <TabsContent value="avisos">
                <Notices settings={s} />
              </TabsContent>
              <TabsContent value="actividad">
                <Activity tz={s.timezone} />
              </TabsContent>
            </>
          )}
        </QueryState>
      </Tabs>
    </>
  );
}

function OpeningHours({ settings }: { settings: ClinicSettings }) {
  const mutation = useSettingsMutation(
    (ranges: TimeRange[]) => api.clinic.setOpeningHours(ranges),
    'Horario guardado',
  );
  return (
    <div className="max-w-2xl">
      <WeeklyHoursEditor
        initial={settings.openingHours}
        saving={mutation.isPending}
        onSave={(ranges) => mutation.mutate(ranges)}
      />
    </div>
  );
}
