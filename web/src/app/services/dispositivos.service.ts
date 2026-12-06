import { inject, Injectable } from '@angular/core';
import { deleteDoc, doc, serverTimestamp, setDoc } from 'firebase/firestore';
import { FIRESTORE } from '../firebase';

// Registro de dispositivos para las notificaciones push (Producto 4).
// Cada navegador que acepta las notificaciones guarda su token de Firebase Cloud Messaging en la
// colección «dispositivos». El identificador del documento es el propio token: registrar dos veces
// el mismo navegador no crea duplicados, solo actualiza la fecha. El servicio de notificaciones
// (carpeta servidor/) lee esta colección para saber a quién enviar. Las reglas de Firestore solo
// aceptan estos dos campos y ninguna aplicación puede leer la colección: solo el servicio.
@Injectable({ providedIn: 'root' })
export class DispositivosService {
  private readonly db = inject(FIRESTORE);

  async registrar(token: string): Promise<void> {
    await setDoc(doc(this.db, 'dispositivos', token), {
      plataforma: 'web',
      actualizadoEn: serverTimestamp(),
    });
  }

  // Borra el token, por ejemplo si se desactivan las notificaciones en este navegador
  async olvidar(token: string): Promise<void> {
    await deleteDoc(doc(this.db, 'dispositivos', token));
  }
}
