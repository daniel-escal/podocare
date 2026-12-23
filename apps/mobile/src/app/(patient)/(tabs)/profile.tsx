import { router } from 'expo-router';
import { Group, Row } from '@/components/List';
import { goToPassword, ProfileMenu } from '@/features/profile/ProfileMenu';

export default function Profile() {
  return (
    <ProfileMenu>
      <Group>
        <Row
          icon="person-outline"
          title="Datos personales"
          onPress={() => router.push('/personal')}
        />
        <Row
          icon="notifications-outline"
          title="Avisos"
          onPress={() => router.push('/preferences')}
        />
        <Row
          icon="shield-checkmark-outline"
          title="Privacidad"
          onPress={() => router.push('/privacy')}
        />
        <Row icon="key-outline" title="Cambiar contraseña" onPress={goToPassword} />
      </Group>
    </ProfileMenu>
  );
}
