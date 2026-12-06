import { enviarATodos } from './notificaciones.js';

// «npm run prueba»: envía una notificación de prueba a todos los dispositivos registrados, sin
// tocar la plantilla. Sirve para comprobar la cuenta de servicio, los tokens y la recepción en el
// navegador y en el móvil antes de programar los eventos.
// «npm run prueba -- 3»: lo mismo con el identificador de un jugador (3 = Kobe Bryant), para
// comprobar que al tocar la notificación se abre su ficha.
const jugadorId = process.argv[2];

const resultado = await enviarATodos({
  titulo: 'EQUIPO BASKET · prueba',
  texto: jugadorId
    ? `Toca esta notificación para abrir la ficha del jugador ${jugadorId}.`
    : 'Si ves este mensaje, las notificaciones push funcionan en este dispositivo.',
  datos: jugadorId ? { tipo: 'prueba', jugadorId } : { tipo: 'prueba' },
});

console.log(
  `Dispositivos registrados: ${resultado.dispositivos} · enviadas: ${resultado.enviadas} · ` +
    `fallidas: ${resultado.fallidas} · tokens caducados borrados: ${resultado.borradas}`,
);
if (resultado.dispositivos === 0) {
  console.log(
    'No hay ningún dispositivo registrado: activa antes las notificaciones en la web o en el móvil.',
  );
}
process.exit(0);
