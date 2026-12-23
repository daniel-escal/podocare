import { fullName, type ProfessionalDetail } from '@podocare/contracts';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { api } from '@/lib/api';
import { BlockDialog } from '../calendar/BlockDialog';
import { BlockList } from '../calendar/BlockList';
import { keys } from '../lib/queries';
import { addDays, localRange, today } from '../lib/time';
import { EmptyState, QueryState } from '../ui/QueryState';

export function UpcomingBlocks({
  professional,
  tz,
}: {
  professional: ProfessionalDetail;
  tz: string;
}) {
  const [adding, setAdding] = useState(false);
  const range = localRange(today(tz), addDays(today(tz), 365), tz);
  const query = useQuery({
    queryKey: [...keys.exceptions, range, professional.id],
    queryFn: () => api.professionals.exceptions({ ...range, professionalId: professional.id }),
  });
  return (
    <section>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-semibold">Bloqueos y vacaciones</h2>
        <Button variant="outline" className="h-11 md:h-9" onClick={() => setAdding(true)}>
          Bloquear horario
        </Button>
      </div>
      <QueryState query={query}>
        {(data) =>
          data.length === 0 ? (
            <EmptyState title="No hay bloqueos previstos">{`${fullName(professional)} está disponible según su horario.`}</EmptyState>
          ) : (
            <BlockList items={data} tz={tz} canRemove />
          )
        }
      </QueryState>
      {adding && (
        <BlockDialog
          tz={tz}
          professionals={[professional]}
          professionalId={professional.id}
          onClose={() => setAdding(false)}
        />
      )}
    </section>
  );
}
