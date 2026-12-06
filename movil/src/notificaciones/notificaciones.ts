import { EventosNotificacion } from './tipos';

// Versión para la web (StackBlitz y navegador): react-native-firebase solo existe en Android e
// iOS, así que aquí las notificaciones push no se activan. La versión de Android está en
// notificaciones.native.ts; Metro elige una u otra según la plataforma.
export function iniciarNotificaciones(_eventos: EventosNotificacion): () => void {
  return () => {};
}
