import { deleteDoc, doc, serverTimestamp, setDoc } from 'firebase/firestore';
import { db } from '../config/firebase';

// Plataforma desde la que se registra un dispositivo (la web Angular guarda 'web')
export type Plataforma = 'android' | 'web';

// Registro de dispositivos para las notificaciones push (Producto 4).
// Cada móvil guarda su token de Firebase Cloud Messaging en la colección «dispositivos». El
// identificador del documento es el propio token: registrar dos veces el mismo móvil no crea
// duplicados, solo actualiza la fecha. El servicio de notificaciones (carpeta servidor/) lee esta
// colección para saber a qué dispositivos enviar. Las reglas de Firestore solo aceptan estos dos
// campos y nadie puede leer la colección desde una aplicación: solo el servicio, con su cuenta.
export async function registrarDispositivo(
  token: string,
  plataforma: Plataforma = 'android',
): Promise<void> {
  await setDoc(doc(db, 'dispositivos', token), {
    plataforma,
    actualizadoEn: serverTimestamp(),
  });
}

// Borra el token, por ejemplo si se desactivan las notificaciones en el dispositivo
export async function olvidarDispositivo(token: string): Promise<void> {
  await deleteDoc(doc(db, 'dispositivos', token));
}
