import { db } from './firebase.js';
import { mensajeAlta, mensajeEdicion } from './mensajes.js';
import { enviarATodos } from './notificaciones.js';

async function notificar(mensaje) {
  const resultado = await enviarATodos(mensaje);
  console.log(`${mensaje.titulo} · ${mensaje.texto} → ${resultado.enviadas} enviadas`);
}

// Devuelve la función de cancelación que usa index.js al detener el servicio.
export function escucharJugadores() {
  const anteriores = new Map();
  let primera = true;

  return db.collection('jugadores').onSnapshot(
    (instantanea) => {
      // La primera instantánea trae la plantilla existente como altas.
      if (primera) {
        primera = false;
        instantanea.docs.forEach((doc) => anteriores.set(doc.id, doc.data()));
        console.log(`Escuchando la plantilla: ${instantanea.size} jugadores.`);
        return;
      }

      for (const cambio of instantanea.docChanges()) {
        const id = cambio.doc.id;
        if (cambio.type === 'removed') {
          anteriores.delete(id);
          continue;
        }

        const antes = anteriores.get(id);
        const datos = cambio.doc.data();
        // La siguiente edición debe compararse con estos datos aunque el envío siga pendiente.
        anteriores.set(id, datos);
        const mensaje =
          cambio.type === 'added' ? mensajeAlta(id, datos) : mensajeEdicion(id, antes, datos);

        if (!mensaje) continue;
        notificar(mensaje).catch((error) =>
          console.error(`No se ha podido notificar el cambio de ${id}:`, error.message),
        );
      }
    },
    (error) => console.error('Error al escuchar la colección jugadores:', error.message),
  );
}
