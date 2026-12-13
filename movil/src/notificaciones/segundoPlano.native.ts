import { getApp } from '@react-native-firebase/app';
import { getMessaging, setBackgroundMessageHandler } from '@react-native-firebase/messaging';

// Android ya muestra la notificación en la barra: aquí solo se deja constancia de que ha llegado
setBackgroundMessageHandler(getMessaging(getApp()), async (mensaje) => {
  console.log('Notificación recibida en segundo plano:', mensaje.notification?.title);
});
