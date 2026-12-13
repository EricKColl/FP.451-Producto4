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

// Notificaciones push en Android con react-native-firebase (Cloud Messaging), Producto 4.

// Mensaje de Firebase → nuestro modelo
function aNotificacion(mensaje: RemoteMessage): Notificacion {
  const datos = mensaje.data ?? {};
  return {
    titulo: mensaje.notification?.title ?? 'EQUIPO BASKET',
    texto: mensaje.notification?.body ?? '',
    tipo: datos.tipo as TipoNotificacion | undefined,
    jugadorId: typeof datos.jugadorId === 'string' ? datos.jugadorId : undefined,
  };
}

// 1. Permiso para mostrar notificaciones. En Android 13 (API 33) o superior es un permiso que se
//    pide al usuario (POST_NOTIFICATIONS, declarado en app.json); en versiones anteriores se
//    concede al instalar. Las notificaciones push del proyecto son solo para Android.
async function pedirPermiso(): Promise<boolean> {
  if (Platform.OS !== 'android') return false;
  if (Platform.Version < 33) return true;
  const resultado = await PermissionsAndroid.request(
    PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS,
  );
  return resultado === PermissionsAndroid.RESULTS.GRANTED;
}

// 2. Token de este móvil: se guarda en la colección «dispositivos» para que el servicio de
//    notificaciones sepa a quién enviar. Si los servicios de Google Play aún no están listos,
//    getToken() falla («FCM Registration failed!», habitual en algunos Xiaomi): se reintenta a
//    los 5 y a los 20 segundos.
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

// Pide el permiso, registra el token del móvil en Firestore y escucha las notificaciones.
// Devuelve la función que deja de escucharlas.
export function iniciarNotificaciones(eventos: EventosNotificacion): () => void {
  const mensajeria = getMessaging(getApp());
  let activo = true;

  registrarToken(() => activo).catch((error) =>
    console.warn('No se han podido activar las notificaciones', error),
  );

  const dejarDeEscuchar = [
    // Si Firebase renueva el token, se guarda el nuevo
    onTokenRefresh(mensajeria, (token) => {
      registrarDispositivo(token, 'android').catch(() => {});
    }),
    // 3. Aplicación abierta: Android no muestra la notificación en la barra; la enseña la app
    onMessage(mensajeria, async (mensaje) => eventos.alRecibir(aNotificacion(mensaje))),
    // 4. Aplicación en segundo plano: se ha tocado la notificación de la barra
    onNotificationOpenedApp(mensajeria, (mensaje) => eventos.alAbrir(aNotificacion(mensaje))),
  ];

  // 5. Aplicación cerrada: se ha abierto al tocar una notificación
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
