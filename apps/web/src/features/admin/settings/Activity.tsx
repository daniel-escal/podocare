import { useQuery } from '@tanstack/react-query';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { api } from '@/lib/api';
import { auditLabel } from '../lib/audit';
import { keys } from '../lib/queries';
import { formatDateTime } from '../lib/time';
import { EmptyState, QueryState } from '../ui/QueryState';

export function Activity({ tz }: { tz: string }) {
  const query = useQuery({ queryKey: keys.audit, queryFn: api.clinic.audit, staleTime: 0 });
  return (
    <QueryState query={query}>
      {(data) =>
        data.length === 0 ? (
          <EmptyState title="Todavía no hay actividad" />
        ) : (
          <div className="max-w-3xl rounded-lg border bg-card">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="pl-4">Cuándo</TableHead>
                  <TableHead>Quién</TableHead>
                  <TableHead className="pr-4">Qué hizo</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.map((e) => (
                  <TableRow key={e.id}>
                    <TableCell className="pl-4 whitespace-normal text-muted-foreground tabular-nums">
                      {formatDateTime(e.createdAt, tz)}
                    </TableCell>
                    <TableCell className="whitespace-normal">{e.actorName ?? 'Sistema'}</TableCell>
                    <TableCell className="pr-4 whitespace-normal">{auditLabel(e.action)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )
      }
    </QueryState>
  );
}
