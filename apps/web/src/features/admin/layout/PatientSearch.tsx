import { fullName, type PatientSummary } from '@podocare/contracts';
import { useQuery } from '@tanstack/react-query';
import { Search } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { Input } from '@/components/ui/input';
import { api } from '@/lib/api';
import { errorMessage } from '@/lib/session';
import { keys } from '../lib/queries';
import { useDebounced } from '../lib/useDebounced';

export function PatientSearch() {
  const [text, setText] = useState('');
  const [open, setOpen] = useState(false);
  const search = useDebounced(text.trim());
  const navigate = useNavigate();
  const query = useQuery({
    queryKey: [...keys.patients, 'quick', search],
    queryFn: () => api.patients.list({ search, pageSize: 6 }),
    enabled: search.length >= 2,
  });
  const go = (patient: PatientSummary) => {
    setOpen(false);
    setText('');
    void navigate(`/panel/pacientes/${patient.id}`);
  };
  const items = query.data?.items ?? [];

  return (
    <div
      className="relative w-full max-w-sm"
      role="search"
      onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && setOpen(false)}
      onKeyDown={(e) => e.key === 'Escape' && setOpen(false)}
    >
      <Search
        className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
        aria-hidden
      />
      <Input
        type="search"
        className="h-11 bg-card pl-9 md:h-9"
        placeholder="Buscar paciente"
        aria-label="Buscar paciente"
        value={text}
        onFocus={() => setOpen(true)}
        onChange={(e) => {
          setText(e.target.value);
          setOpen(true);
        }}
        onKeyDown={(e) => e.key === 'Enter' && items[0] && go(items[0])}
      />
      {open && search.length >= 2 && (
        <div className="absolute inset-x-0 top-full z-40 mt-1 min-w-64 rounded-md border bg-popover p-1 shadow-md">
          {query.isPending && (
            <p className="p-2 text-sm text-muted-foreground" role="status">
              Buscando…
            </p>
          )}
          {query.isError && (
            <p className="p-2 text-sm text-destructive" role="alert">
              {errorMessage(query.error)}
            </p>
          )}
          {query.data && items.length === 0 && (
            <p className="p-2 text-sm text-muted-foreground" role="status">
              Ningún paciente coincide.
            </p>
          )}
          <ul>
            {items.map((p) => (
              <li key={p.id}>
                <Link
                  to={`/panel/pacientes/${p.id}`}
                  className="block rounded-sm px-2 py-2 text-sm hover:bg-accent focus:bg-accent"
                  onClick={() => {
                    setOpen(false);
                    setText('');
                  }}
                >
                  <span className="font-medium">{fullName(p)}</span>
                  <span className="block text-xs text-muted-foreground tabular-nums">
                    {p.phone}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
