import { getApp } from '@react-native-firebase/app';
import { getMessaging, setBackgroundMessageHandler } from '@react-native-firebase/messaging';

// Mensajes que llegan con la aplicación en segundo plano o cerrada (Producto 4).
// El manejador se registra aquí, fuera de React y antes de arrancar la aplicación (index.ts lo
// importa primero): Android puede despertar la aplicación solo para entregarle el mensaje.
// Android ya muestra la notificación en la barra: aquí solo se deja constancia de que ha llegado.
setBackgroundMessageHandler(getMessaging(getApp()), async (mensaje) => {
  console.log('Notificación recibida en segundo plano:', mensaje.notification?.title);
});
