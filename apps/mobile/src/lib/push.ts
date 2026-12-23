import Constants from 'expo-constants';
import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { api } from './api';

export type PushStatus =
  'registered' | 'denied' | 'undetermined' | 'unsupported' | 'unconfigured' | 'error';

export const PUSH_MESSAGE: Record<Exclude<PushStatus, 'registered'>, string> = {
  denied: 'Los avisos están desactivados en los ajustes del teléfono.',
  undetermined: 'Aún no has permitido los avisos en este teléfono.',
  unsupported: 'Este dispositivo no admite avisos push.',
  unconfigured: 'Los avisos push todavía no están configurados en esta versión.',
  error: 'No se han podido activar los avisos. Inténtalo más tarde.',
};

let deviceToken: string | undefined;
/** Token registrado en este arranque, para darlo de baja al cerrar sesión. */
export const registeredPushToken = () => deviceToken;

/** Con `ask: false` solo registra si el permiso ya estaba concedido. Nunca lanza. */
export async function registerForPush({ ask }: { ask: boolean }): Promise<PushStatus> {
  if ((Platform.OS !== 'ios' && Platform.OS !== 'android') || !Device.isDevice)
    return 'unsupported';
  const extra = Constants.expoConfig?.extra as { eas?: { projectId?: string } } | undefined;
  const projectId = extra?.eas?.projectId ?? Constants.easConfig?.projectId;
  if (!projectId) return 'unconfigured';
  try {
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync('default', {
        name: 'Citas',
        importance: Notifications.AndroidImportance.DEFAULT,
      });
    }
    let permission = await Notifications.getPermissionsAsync();
    if (!permission.granted && ask && permission.canAskAgain)
      permission = await Notifications.requestPermissionsAsync();
    if (!permission.granted) return permission.canAskAgain ? 'undetermined' : 'denied';
    const { data } = await Notifications.getExpoPushTokenAsync({ projectId });
    await api.notifications.registerPushToken({ token: data, platform: Platform.OS });
    deviceToken = data;
    return 'registered';
  } catch {
    return 'error';
  }
}

/** Abre la cita al tocar un aviso, también si la app estaba cerrada. */
export function listenNotificationTaps(open: (appointmentId: string) => void) {
  if (Platform.OS === 'web') return () => undefined;
  const handle = (response: Notifications.NotificationResponse | null) => {
    const id: unknown = response?.notification.request.content.data?.appointmentId;
    if (typeof id === 'string') open(id);
  };
  try {
    Notifications.setNotificationHandler({
      handleNotification: async () => ({
        shouldShowBanner: true,
        shouldShowList: true,
        shouldPlaySound: false,
        shouldSetBadge: false,
      }),
    });
    handle(Notifications.getLastNotificationResponse());
    Notifications.clearLastNotificationResponse();
    const subscription = Notifications.addNotificationResponseReceivedListener(handle);
    return () => subscription.remove();
  } catch {
    return () => undefined;
  }
}
