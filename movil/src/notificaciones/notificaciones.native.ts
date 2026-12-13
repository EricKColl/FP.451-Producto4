import { getApp } from '@react-native-firebase/app';
import {
  getInitialNotification,
  getMessaging,
  getToken,
  onMessage,
  onNotificationOpenedApp,
  onTokenRefresh,
  type RemoteMessage,
} from '@react-native-firebase/messaging';
import { PermissionsAndroid, Platform } from 'react-native';
import { registrarDispositivo } from '../servicios/dispositivos';
import { EventosNotificacion, Notificacion, TipoNotificacion } from './tipos';

function aNotificacion(mensaje: RemoteMessage): Notificacion {
  const datos = mensaje.data ?? {};
  return {
    titulo: mensaje.notification?.title ?? 'EQUIPO BASKET',
    texto: mensaje.notification?.body ?? '',
    tipo: datos.tipo as TipoNotificacion | undefined,
    jugadorId: typeof datos.jugadorId === 'string' ? datos.jugadorId : undefined,
  };
}

async function pedirPermiso(): Promise<boolean> {
  if (Platform.OS !== 'android') return false;
  if (Platform.Version < 33) return true;
  const resultado = await PermissionsAndroid.request(
    PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS,
  );
  return resultado === PermissionsAndroid.RESULTS.GRANTED;
}

const ESPERAS = [0, 5000, 20000];

async function registrarToken(sigueActivo: () => boolean): Promise<void> {
  if (!(await pedirPermiso())) return;
  for (const espera of ESPERAS) {
    if (espera) await new Promise((seguir) => setTimeout(seguir, espera));
    if (!sigueActivo()) return;
    try {
      const token = await getToken(getMessaging(getApp()));
      await registrarDispositivo(token, 'android');
      return;
    } catch (error) {
      console.warn('Token de notificaciones no disponible', error);
    }
  }
}

export function iniciarNotificaciones(eventos: EventosNotificacion): () => void {
  const mensajeria = getMessaging(getApp());
  let activo = true;

  registrarToken(() => activo).catch((error) =>
    console.warn('No se han podido activar las notificaciones', error),
  );

  const dejarDeEscuchar = [
    onTokenRefresh(mensajeria, (token) => {
      registrarDispositivo(token, 'android').catch(() => {});
    }),
    onMessage(mensajeria, async (mensaje) => eventos.alRecibir(aNotificacion(mensaje))),
    onNotificationOpenedApp(mensajeria, (mensaje) => eventos.alAbrir(aNotificacion(mensaje))),
  ];

  getInitialNotification(mensajeria)
    .then((mensaje) => {
      if (mensaje && activo) eventos.alAbrir(aNotificacion(mensaje));
    })
    .catch(() => {});

  return () => {
    activo = false;
    dejarDeEscuchar.forEach((dejar) => dejar());
  };
}
