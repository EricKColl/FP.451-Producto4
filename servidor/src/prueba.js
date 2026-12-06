import { enviarATodos } from './notificaciones.js';

// «npm run prueba»: envía una notificación de prueba a todos los dispositivos registrados, sin
// tocar la plantilla. Sirve para comprobar la cuenta de servicio, los tokens y la recepción en el
// navegador y en el móvil antes de programar los eventos.
const resultado = await enviarATodos({
  titulo: 'EQUIPO BASKET · prueba',
  texto: 'Si ves este mensaje, las notificaciones push funcionan en este dispositivo.',
  datos: { tipo: 'prueba' },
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
