import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { Brand } from '@/components/Brand';
import { useTitle } from '@/features/portal/ui';

export function AuthShell({
  title,
  intro,
  children,
}: {
  title: string;
  intro?: string;
  children: ReactNode;
}) {
  useTitle(title);
  return (
    <div className="min-h-dvh text-base">
      <header className="border-b bg-card">
        <div className="mx-auto flex min-h-16 max-w-md items-center px-4">
          <Link to="/" aria-label="PodoCare, inicio" className="inline-flex min-h-11 items-center">
            <Brand />
          </Link>
        </div>
      </header>
      <main className="mx-auto max-w-md px-4 py-8 md:py-14">
        <h1 className="text-3xl font-semibold tracking-tight">{title}</h1>
        {intro && <p className="mt-2 text-muted-foreground">{intro}</p>}
        <div className="mt-6">{children}</div>
      </main>
    </div>
  );
}
