import { Group, Row } from '@/components/List';
import { Notice } from '@/components/States';
import { goToPassword, ProfileMenu } from '@/features/profile/ProfileMenu';
import { useUser } from '@/lib/session';

export default function Account() {
  const desk = useUser().role !== 'PODIATRIST';
  return (
    <ProfileMenu>
      {desk && (
        <Notice>
          En el móvil tienes la agenda del día. Reservas, pacientes, cobros y ajustes están en el
          panel web.
        </Notice>
      )}
      <Group>
        <Row icon="key-outline" title="Cambiar contraseña" onPress={goToPassword} />
      </Group>
    </ProfileMenu>
  );
}
