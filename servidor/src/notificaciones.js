import { db, mensajeria } from './firebase.js';

// Firebase Cloud Messaging acepta como máximo 500 tokens en cada envío múltiple
const LOTE = 500;

// Errores que significan que el token ya no sirve (aplicación desinstalada, permiso retirado,
// datos del navegador borrados...): se borra de la colección para no volver a intentarlo
const TOKEN_CADUCADO = new Set([
  'messaging/registration-token-not-registered',
  'messaging/invalid-registration-token',
]);

// Dirección de la aplicación web que se abre al tocar la notificación en el navegador. Firebase
// solo acepta direcciones https: en local (http://localhost) se deja vacía y la abre el service
// worker de la web.
const URL_WEB = process.env.URL_WEB ?? '';

// Envía una notificación a todos los dispositivos registrados en la colección «dispositivos»
// (navegadores con la web Angular y móviles Android con la app de React Native).
//   titulo, texto: lo que se ve en la notificación
//   datos: información extra para la aplicación (por ejemplo, { tipo: 'alta', jugadorId: '3' });
//          Firebase Cloud Messaging solo admite textos, así que los valores se convierten a texto
// Devuelve cuántas se han enviado, cuántas han fallado y cuántos tokens caducados se han borrado.
export async function enviarATodos({ titulo, texto, datos = {} }) {
  const instantanea = await db.collection('dispositivos').get();
  const tokens = instantanea.docs.map((d) => d.id);
  const resultado = { dispositivos: tokens.length, enviadas: 0, fallidas: 0, borradas: 0 };
  if (tokens.length === 0) return resultado;

  const data = Object.fromEntries(
    Object.entries(datos).map(([clave, valor]) => [clave, String(valor)]),
  );

  for (let i = 0; i < tokens.length; i += LOTE) {
    const lote = tokens.slice(i, i + LOTE);
    const respuesta = await mensajeria.sendEachForMulticast({
      tokens: lote,
      notification: { title: titulo, body: texto },
      data,
      // Android: prioridad alta para que llegue aunque el móvil esté en reposo, y color de la marca
      android: { priority: 'high', notification: { color: '#ff7f16' } },
      // Navegador: icono de la aplicación y, si se ha configurado, la página que se abre al tocarla
      webpush: {
        notification: { icon: '/iconos/icono-192.png' },
        ...(URL_WEB ? { fcmOptions: { link: URL_WEB } } : {}),
      },
    });
    resultado.enviadas += respuesta.successCount;
    resultado.fallidas += respuesta.failureCount;

    // Limpieza de tokens que ya no existen
    const borrados = [];
    respuesta.responses.forEach((r, k) => {
      if (!r.success) console.warn(`Envío fallido (${lote[k].slice(0, 12)}…): ${r.error?.code}`);
      if (!r.success && TOKEN_CADUCADO.has(r.error?.code)) {
        borrados.push(db.collection('dispositivos').doc(lote[k]).delete());
      }
    });
    await Promise.all(borrados);
    resultado.borradas += borrados.length;
  }
  return resultado;
}
