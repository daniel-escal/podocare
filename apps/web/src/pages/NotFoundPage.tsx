import { Link } from 'react-router';
import { Brand } from '@/components/Brand';
import { Button } from '@/components/ui/button';
import { tall, useTitle } from '@/features/portal/ui';

export default function NotFoundPage() {
  useTitle('Página no encontrada');
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col items-start justify-center px-4 text-base">
      <Brand className="mb-8" />
      <h1 className="text-3xl font-semibold tracking-tight">No encontramos esa página</h1>
      <p className="mt-2 mb-6">
        Puede que el enlace esté mal escrito o que la página ya no exista.
      </p>
      <Button asChild className={tall}>
        <Link to="/">Ir al inicio</Link>
      </Button>
    </main>
  );
}
