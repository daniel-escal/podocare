import { fullName } from '@podocare/contracts';
import { Plus } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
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
import { useAllProfessionals } from '@/features/admin/lib/queries';
import { ProfessionalDialog } from '@/features/admin/professionals/ProfessionalDialog';
import { PageHeader } from '@/features/admin/ui/PageHeader';
import { EmptyState, QueryState } from '@/features/admin/ui/QueryState';

export default function ProfessionalsPage() {
  const query = useAllProfessionals();
  const navigate = useNavigate();
  const [creating, setCreating] = useState(false);
  return (
    <>
      <PageHeader
        title="Profesionales"
        actions={
          <Button className="h-11 md:h-9" onClick={() => setCreating(true)}>
            <Plus aria-hidden />
            Nuevo profesional
          </Button>
        }
      />
      <QueryState query={query}>
        {(data) =>
          data.length === 0 ? (
            <EmptyState title="Todavía no hay profesionales">
              Da de alta el primero para poder reservar citas.
            </EmptyState>
          ) : (
            <div className="rounded-lg border bg-card">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="pl-4">Nombre</TableHead>
                    <TableHead className="hidden sm:table-cell">Puesto</TableHead>
                    <TableHead className="hidden text-right md:table-cell">Servicios</TableHead>
                    <TableHead>Estado</TableHead>
                    <TableHead className="pr-4 text-right">Agenda</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {data.map((p) => (
                    <TableRow key={p.id}>
                      <TableCell className="py-2 pl-4 whitespace-normal">
                        <span
                          className="mr-2 inline-block size-2.5 rounded-sm"
                          style={{ background: p.color }}
                          aria-hidden
                        />
                        <Link
                          className="font-medium underline-offset-4 hover:underline"
                          to={`/panel/profesionales/${p.id}`}
                        >
                          {fullName(p)}
                        </Link>
                      </TableCell>
                      <TableCell className="hidden sm:table-cell">{p.title}</TableCell>
                      <TableCell className="hidden text-right tabular-nums md:table-cell">
                        {p.serviceIds.length}
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant={p.isActive ? 'secondary' : 'outline'}
                          className="rounded-sm"
                        >
                          {p.isActive ? 'Activo' : 'Inactivo'}
                        </Badge>
                      </TableCell>
                      <TableCell className="pr-4 text-right">
                        <Button asChild variant="link" className="px-0">
                          <Link
                            to={`/panel/agenda?profesional=${p.id}`}
                            aria-label={`Ver la agenda de ${fullName(p)}`}
                          >
                            Ver
                          </Link>
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )
        }
      </QueryState>
      {creating && (
        <ProfessionalDialog
          onClose={() => setCreating(false)}
          onSaved={(p) => void navigate(`/panel/profesionales/${p.id}`)}
        />
      )}
    </>
  );
}
