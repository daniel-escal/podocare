import {
  formatPrice,
  formatShortDate,
  formatTime,
  fullName,
  type PatientDetail,
} from '@podocare/contracts';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, Plus } from 'lucide-react';
import { useState } from 'react';
import { Link, useParams } from 'react-router';
import { PaymentBadge, StatusBadge } from '@/components/StatusBadge';
import { Button } from '@/components/ui/button';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { AppointmentSheet } from '@/features/admin/calendar/AppointmentSheet';
import { NewAppointmentDialog } from '@/features/admin/calendar/NewAppointmentDialog';
import { keys } from '@/features/admin/lib/queries';
import { AdminNotes } from '@/features/admin/patients/AdminNotes';
import { PatientDialog } from '@/features/admin/patients/PatientDialog';
import { PageHeader } from '@/features/admin/ui/PageHeader';
import { EmptyState, QueryState } from '@/features/admin/ui/QueryState';
import { api } from '@/lib/api';
import { useClinic, useUser } from '@/lib/session';

export default function PatientPage() {
  const { id = '' } = useParams();
  const query = useQuery({ queryKey: [...keys.patient, id], queryFn: () => api.patients.get(id) });
  return (
    <>
      <Link
        to="/panel/pacientes"
        className="mb-2 inline-flex min-h-9 items-center gap-1 text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="size-4" aria-hidden />
        Pacientes
      </Link>
      <QueryState query={query}>{(p) => <Patient key={p.id} patient={p} />}</QueryState>
    </>
  );
}

function Patient({ patient: p }: { patient: PatientDetail }) {
  const desk = useUser().role !== 'PODIATRIST';
  const tz = useClinic().data?.timezone ?? 'UTC';
  const [editing, setEditing] = useState(false);
  const [creating, setCreating] = useState(false);
  const [openId, setOpenId] = useState<string | null>(null);
  const history = useQuery({
    queryKey: [...keys.appointments, 'patient', p.id],
    queryFn: () => api.appointments.list({ patientId: p.id, order: 'desc', pageSize: 200 }),
  });
  const counters = [
    { label: 'Citas', value: p.appointmentCount },
    { label: 'Canceladas', value: p.cancelledCount },
    { label: 'No asistió', value: p.noShowCount },
  ];

  return (
    <>
      <PageHeader
        title={fullName(p)}
        description={`Paciente desde el ${formatShortDate(p.createdAt, tz)} · ${p.hasAccount ? 'con cuenta online' : 'sin cuenta online'}`}
        actions={
          desk && (
            <>
              <Button variant="outline" className="h-11 md:h-9" onClick={() => setEditing(true)}>
                Editar datos
              </Button>
              <Button className="h-11 md:h-9" onClick={() => setCreating(true)}>
                <Plus aria-hidden />
                Nueva cita
              </Button>
            </>
          )
        }
      />
      <div className="grid gap-6 lg:grid-cols-[18rem_minmax(0,1fr)]">
        <div className="space-y-5">
          <dl className="space-y-2">
            <div>
              <dt className="text-muted-foreground">Teléfono</dt>
              <dd>
                <a
                  className="underline underline-offset-4 tabular-nums"
                  href={`tel:${p.phone.replace(/\s/g, '')}`}
                >
                  {p.phone}
                </a>
              </dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Correo</dt>
              <dd className="break-words">
                {p.email ? (
                  <a className="underline underline-offset-4" href={`mailto:${p.email}`}>
                    {p.email}
                  </a>
                ) : (
                  'Sin correo'
                )}
              </dd>
            </div>
          </dl>
          <dl className="flex divide-x rounded-lg border bg-card tabular-nums">
            {counters.map((c) => (
              <div key={c.label} className="flex-1 px-3 py-2">
                <dt className="text-xs text-muted-foreground">{c.label}</dt>
                <dd className="text-xl font-semibold">{c.value}</dd>
              </div>
            ))}
          </dl>
          {desk && <AdminNotes key={p.adminNotes} patient={p} />}
        </div>
        <section className="min-w-0">
          <h2 className="mb-2 font-semibold">Historial de citas</h2>
          <QueryState query={history}>
            {(data) =>
              data.items.length === 0 ? (
                <EmptyState title="Todavía no tiene citas" />
              ) : (
                <div className="rounded-lg border bg-card">
                  <Table className="tabular-nums">
                    <TableHeader>
                      <TableRow>
                        <TableHead className="pl-4">Fecha</TableHead>
                        <TableHead>Servicio</TableHead>
                        <TableHead className="hidden md:table-cell">Profesional</TableHead>
                        <TableHead>Estado</TableHead>
                        <TableHead className="hidden pr-4 sm:table-cell">Pago</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {data.items.map((a) => (
                        <TableRow key={a.id}>
                          <TableCell className="pl-4">
                            <button
                              type="button"
                              className="min-h-9 text-left font-medium underline underline-offset-4"
                              onClick={() => setOpenId(a.id)}
                            >
                              {formatShortDate(a.startsAt, tz)}
                              <span className="block font-normal text-muted-foreground">
                                {formatTime(a.startsAt, tz)}
                              </span>
                            </button>
                          </TableCell>
                          <TableCell className="whitespace-normal">{a.service.name}</TableCell>
                          <TableCell className="hidden md:table-cell">
                            {fullName(a.professional)}
                          </TableCell>
                          <TableCell>
                            <StatusBadge status={a.status} />
                          </TableCell>
                          <TableCell className="hidden pr-4 sm:table-cell">
                            {a.payment ? (
                              <>
                                <PaymentBadge status={a.payment.status} />
                                <span className="ml-2">{formatPrice(a.payment.amountCents)}</span>
                              </>
                            ) : (
                              '—'
                            )}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              )
            }
          </QueryState>
        </section>
      </div>
      {editing && <PatientDialog patient={p} onClose={() => setEditing(false)} />}
      {creating && (
        <NewAppointmentDialog
          tz={tz}
          defaults={{ patient: { id: p.id, name: fullName(p) } }}
          onClose={() => setCreating(false)}
        />
      )}
      <AppointmentSheet appointmentId={openId} tz={tz} onClose={() => setOpenId(null)} />
    </>
  );
}
