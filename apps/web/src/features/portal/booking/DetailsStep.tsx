import type { SessionUser } from '@podocare/contracts';
import { Link, useLocation } from 'react-router';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { tall, textLink } from '../ui';

export function DetailsStep({
  user,
  onContinue,
}: {
  user: SessionUser | null;
  onContinue: () => void;
}) {
  const { pathname, search } = useLocation();
  if (!user) {
    const state = { from: pathname + search };
    return (
      <div>
        <p className="mb-4 max-w-prose">
          Para reservar necesitas una cuenta. Guardamos lo que has elegido y vuelves aquí al
          terminar.
        </p>
        <div className="flex flex-col gap-3 sm:flex-row">
          <Button asChild className={tall}>
            <Link to="/registro" state={state}>
              Crear cuenta
            </Link>
          </Button>
          <Button asChild variant="outline" className={cn(tall, 'border-input')}>
            <Link to="/entrar" state={state}>
              Ya tengo cuenta
            </Link>
          </Button>
        </div>
      </div>
    );
  }
  return (
    <div>
      <dl className="mb-4 space-y-2">
        <div>
          <dt className="text-sm text-muted-foreground">Nombre</dt>
          <dd>
            {user.firstName} {user.lastName}
          </dd>
        </div>
        <div>
          <dt className="text-sm text-muted-foreground">Correo</dt>
          <dd className="break-all">{user.email}</dd>
        </div>
        <div>
          <dt className="text-sm text-muted-foreground">Teléfono</dt>
          <dd className="tabular-nums">{user.phone ?? 'Sin teléfono'}</dd>
        </div>
      </dl>
      <p>
        <Link to="/perfil" className={textLink}>
          Corregir mis datos
        </Link>
      </p>
      <Button className={cn(tall, 'mt-3 w-full sm:w-auto')} onClick={onContinue}>
        Continuar
      </Button>
    </div>
  );
}
