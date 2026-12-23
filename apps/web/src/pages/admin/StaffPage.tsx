import { fullName, ROLE_LABEL, type StaffUser } from '@podocare/contracts';
import { useQuery } from '@tanstack/react-query';
import { Plus } from 'lucide-react';
import { useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { keys } from '@/features/admin/lib/queries';
import { formatDateTime } from '@/features/admin/lib/time';
import { CreateStaffDialog, EditStaffDialog } from '@/features/admin/staff/StaffDialogs';
import { PageHeader } from '@/features/admin/ui/PageHeader';
import { EmptyState, QueryState } from '@/features/admin/ui/QueryState';
import { api } from '@/lib/api';
import { useClinic } from '@/lib/session';

export default function StaffPage() {
  const query = useQuery({ queryKey: keys.staff, queryFn: api.staff.list });
  const tz = useClinic().data?.timezone ?? 'UTC';
  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState<StaffUser | null>(null);
  return (
    <>
      <PageHeader
        title="Equipo"
        description="Cuentas con acceso al panel."
        actions={
          <Button className="h-11 md:h-9" onClick={() => setCreating(true)}>
            <Plus aria-hidden />
            Nueva cuenta
          </Button>
        }
      />
      <QueryState query={query}>
        {(data) =>
          data.length === 0 ? (
            <EmptyState title="No hay cuentas" />
          ) : (
            <div className="rounded-lg border bg-card">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="pl-4">Nombre</TableHead>
                    <TableHead>Rol</TableHead>
                    <TableHead className="hidden md:table-cell">Último acceso</TableHead>
                    <TableHead className="pr-4">Estado</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {data.map((u) => (
                    <TableRow key={u.id}>
                      <TableCell className="py-2 pl-4 whitespace-normal">
                        <button
                          type="button"
                          className="min-h-9 text-left font-medium underline underline-offset-4"
                          onClick={() => setEditing(u)}
                        >
                          {fullName(u)}
                        </button>
                        <span className="block break-all text-muted-foreground">{u.email}</span>
                      </TableCell>
                      <TableCell>{ROLE_LABEL[u.role]}</TableCell>
                      <TableCell className="hidden tabular-nums md:table-cell">
                        {u.lastLoginAt ? formatDateTime(u.lastLoginAt, tz) : 'Nunca'}
                      </TableCell>
                      <TableCell className="pr-4">
                        <Badge
                          variant={u.isActive ? 'secondary' : 'outline'}
                          className="rounded-sm"
                        >
                          {u.isActive ? 'Activa' : 'Desactivada'}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )
        }
      </QueryState>
      {creating && <CreateStaffDialog onClose={() => setCreating(false)} />}
      {editing && <EditStaffDialog member={editing} onClose={() => setEditing(null)} />}
    </>
  );
}
