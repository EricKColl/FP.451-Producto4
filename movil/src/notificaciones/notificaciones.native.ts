import { EventosNotificacion } from './tipos';

// VERSIÓN PROVISIONAL (Fase 0). La programa Marc (P4.4, ver la guía del equipo):
//  1. Pedir el permiso de notificaciones (Android 13 o superior: POST_NOTIFICATIONS).
//  2. Obtener el token de Firebase Cloud Messaging y guardarlo con registrarDispositivo().
//  3. Avisar a App.tsx de cada notificación: alRecibir (aplicación abierta) y alAbrir (tocada).
// Devuelve la función que deja de escuchar, para llamarla al cerrar la aplicación.
export function iniciarNotificaciones(_eventos: EventosNotificacion): () => void {
  return () => {};
}
