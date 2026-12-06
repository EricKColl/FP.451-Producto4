import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { cert, initializeApp } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import { getMessaging } from 'firebase-admin/messaging';

// Conexión con Firebase mediante el SDK de administración (firebase-admin).
// Cloud Functions exige el plan de pago Blaze; con la aprobación del consultor, este servicio de
// Node.js hace su trabajo en el plan gratuito Spark: escucha Cloud Firestore y envía las
// notificaciones con Firebase Cloud Messaging.
//
// Se identifica con la clave privada de una cuenta de servicio del proyecto. Esa clave da acceso
// total al proyecto: NUNCA se sube al repositorio (está en el .gitignore) ni se comparte en público.
// Por defecto se lee de servidor/clave-servicio.json; otra ruta, con la variable CLAVE_SERVICIO.
const ruta =
  process.env.CLAVE_SERVICIO ?? fileURLToPath(new URL('../clave-servicio.json', import.meta.url));

if (!existsSync(ruta)) {
  console.error(`Falta la clave de la cuenta de servicio: ${ruta}`);
  console.error(
    'Descárgala en la consola de Firebase (Configuración del proyecto > Cuentas de servicio)',
  );
  console.error(
    'y guárdala como servidor/clave-servicio.json. Más detalles en servidor/README.md.',
  );
  process.exit(1);
}

const clave = JSON.parse(readFileSync(ruta, 'utf8'));

export const app = initializeApp({ credential: cert(clave) });
export const db = getFirestore(app);
export const mensajeria = getMessaging(app);
export const proyecto = clave.project_id;
