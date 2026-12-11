import { proyecto } from './firebase.js';
import { escucharJugadores } from './eventos.js';

// Servicio de notificaciones de EQUIPO BASKET (Producto 4). Se arranca con «npm start» y se deja
// en marcha: mientras funcione, cada alta o modificación de un jugador en Cloud Firestore se
// notifica a todos los navegadores y móviles registrados. Ctrl+C lo detiene.
console.log(`Servicio de notificaciones de EQUIPO BASKET · proyecto ${proyecto}`);

const dejarDeEscuchar = escucharJugadores();

function parar() {
  dejarDeEscuchar();
  console.log('Servicio detenido.');
  process.exit(0);
}

process.on('SIGINT', parar);
process.on('SIGTERM', parar);
