import type { ReactNode } from 'react';
import { DataSection } from '@/features/portal/profile/DataSection';
import { PasswordForm } from '@/features/portal/profile/PasswordForm';
import { PersonalForm } from '@/features/portal/profile/PersonalForm';
import { PreferencesForm } from '@/features/portal/profile/PreferencesForm';
import { PageTitle, useTitle } from '@/features/portal/ui';

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section
      aria-label={title}
      className="grid gap-x-12 gap-y-4 border-t py-8 md:grid-cols-[14rem_1fr]"
    >
      <h2 className="text-xl font-semibold">{title}</h2>
      <div className="max-w-md">{children}</div>
    </section>
  );
}

export default function ProfilePage() {
  useTitle('Mi perfil');
  return (
    <>
      <PageTitle>Mi perfil</PageTitle>
      <Section title="Datos personales">
        <PersonalForm />
      </Section>
      <Section title="Notificaciones">
        <PreferencesForm />
      </Section>
      <Section title="Contraseña">
        <PasswordForm />
      </Section>
      <Section title="Privacidad">
        <DataSection />
      </Section>
    </>
  );
}
