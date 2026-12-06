// VERSIÓN PROVISIONAL (Fase 0). La programa Carles (P4.5, ver la guía del equipo).
//
// Equivale a las Cloud Functions onCreate/onUpdate (onWrite) que cita el enunciado, con Cloud
// Firestore en lugar de Realtime Database: escucha la colección «jugadores» y, cuando se da de alta
// o se modifica un jugador, llama a enviarATodos() (notificaciones.js) con un título, un texto y
// los datos { tipo: 'alta' | 'edicion', jugadorId }.
//
// Devuelve la función que deja de escuchar (index.js la llama al parar el servicio).
export function escucharJugadores() {
  console.log('Eventos de la colección jugadores: pendientes (P4.5).');
  return () => {};
}
