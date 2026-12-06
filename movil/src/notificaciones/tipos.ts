// Contrato de las notificaciones push de la aplicación móvil (Producto 4).
// El servicio de notificaciones (servidor/) envía en cada mensaje un título y un texto visibles y,
// en «data», el tipo de cambio y el identificador del jugador, para poder abrir su ficha.

// Lo que ha pasado en la base de datos: un jugador nuevo o uno modificado
export type TipoNotificacion = 'alta' | 'edicion';

// Una notificación recibida, ya traducida a nuestro modelo
export interface Notificacion {
  titulo: string;
  texto: string;
  tipo?: TipoNotificacion;
  jugadorId?: string;
}

// Qué hace la aplicación con cada notificación (lo decide App.tsx)
export interface EventosNotificacion {
  // Llega con la aplicación abierta: Android no la muestra en la barra, la enseña la aplicación
  alRecibir: (notificacion: Notificacion) => void;
  // Se toca en la barra de notificaciones (con la aplicación en segundo plano o cerrada)
  alAbrir: (notificacion: Notificacion) => void;
}
