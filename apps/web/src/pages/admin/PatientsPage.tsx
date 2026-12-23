import { formatShortDate, fullName } from '@podocare/contracts';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { Plus } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { keys } from '@/features/admin/lib/queries';
import { useDebounced } from '@/features/admin/lib/useDebounced';
import { PatientDialog } from '@/features/admin/patients/PatientDialog';
import { PageHeader } from '@/features/admin/ui/PageHeader';
import { Pagination } from '@/features/admin/ui/Pagination';
import { EmptyState, QueryState } from '@/features/admin/ui/QueryState';
import { api } from '@/lib/api';
import { useClinic, useUser } from '@/lib/session';

export default function PatientsPage() {
  const user = useUser();
  const tz = useClinic().data?.timezone ?? 'UTC';
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const search = params.get('buscar') ?? '';
  const page = Math.max(1, Number(params.get('pagina')) || 1);
  const [text, setText] = useState(search);
  const debounced = useDebounced(text.trim());
  const [creating, setCreating] = useState(false);

  // Solo reacciona a lo que se escribe; la URL puede cambiar sola al paginar o volver atrás.
  const synced = useRef(debounced);
  useEffect(() => {
    if (debounced === synced.current) return;
    synced.current = debounced;
    setParams(debounced ? { buscar: debounced } : {}, { replace: true });
  }, [debounced, setParams]);

  const query = useQuery({
    queryKey: [...keys.patients, 'list', search, page],
    queryFn: () => api.patients.list({ search, page, pageSize: 20 }),
    placeholderData: keepPreviousData,
  });
  const date = (iso: string | null) => (iso ? formatShortDate(iso, tz) : '—');

  return (
    <>
      <PageHeader
        title="Pacientes"
        actions={
          user.role !== 'PODIATRIST' && (
            <Button className="h-11 md:h-9" onClick={() => setCreating(true)}>
              <Plus aria-hidden />
              Nuevo paciente
            </Button>
          )
        }
      />
      <Input
        type="search"
        aria-label="Filtrar pacientes por nombre, teléfono o correo"
        placeholder="Nombre, teléfono o correo"
        className="mb-3 h-11 max-w-md bg-card md:h-9"
        value={text}
        onChange={(e) => setText(e.target.value)}
      />
      <QueryState query={query}>
        {(data) =>
          data.items.length === 0 ? (
            <EmptyState title={search ? 'Ningún paciente coincide' : 'Todavía no hay pacientes'}>
              {search
                ? 'Revisa lo escrito o prueba con el teléfono.'
                : 'Aparecerán al registrarse o al darlos de alta.'}
            </EmptyState>
          ) : (
            <>
              <div className="rounded-lg border bg-card">
                <Table className="tabular-nums">
                  <TableHeader>
                    <TableRow>
                      <TableHead className="pl-4">Nombre</TableHead>
                      <TableHead className="hidden sm:table-cell">Contacto</TableHead>
                      <TableHead className="hidden md:table-cell">Última visita</TableHead>
                      <TableHead>Próxima cita</TableHead>
                      <TableHead className="hidden pr-4 text-right md:table-cell">Citas</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {data.items.map((p) => (
                      <TableRow key={p.id}>
                        <TableCell className="py-2 pl-4 whitespace-normal">
                          <Link
                            className="inline-flex min-h-9 items-center font-medium underline-offset-4 hover:underline"
                            to={`/panel/pacientes/${p.id}`}
                          >
                            {fullName(p)}
                          </Link>
                          <span className="block text-muted-foreground sm:hidden">{p.phone}</span>
                        </TableCell>
                        <TableCell className="hidden sm:table-cell">
                          {p.phone}
                          <span className="block text-muted-foreground">
                            {p.email ?? 'Sin correo'}
                          </span>
                        </TableCell>
                        <TableCell className="hidden md:table-cell">
                          {date(p.lastVisitAt)}
                        </TableCell>
                        <TableCell>{date(p.nextAppointmentAt)}</TableCell>
                        <TableCell className="hidden pr-4 text-right md:table-cell">
                          {p.appointmentCount}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
              <Pagination
                page={data.page}
                pageSize={data.pageSize}
                total={data.total}
                onPage={(n) => setParams({ ...(search && { buscar: search }), pagina: String(n) })}
              />
            </>
          )
        }
      </QueryState>
      {creating && (
        <PatientDialog
          onClose={() => setCreating(false)}
          onSaved={(p) => void navigate(`/panel/pacientes/${p.id}`)}
        />
      )}
    </>
  );
}
