import { InjectionToken, Provider } from '@angular/core';
import { FirebaseApp, initializeApp } from 'firebase/app';
import {
  Firestore,
  initializeFirestore,
  persistentLocalCache,
  persistentMultipleTabManager,
} from 'firebase/firestore';
import { environment } from '../environments/environment';

// Conexión con Firebase mediante el SDK oficial (@angular/fire todavía no tiene versión para
// Angular 22: ver el documento de entrega).
// La aplicación de Firebase se crea una sola vez y la comparten Cloud Firestore (los datos) y
// Firebase Cloud Messaging (las notificaciones push del Producto 4).
export const FIREBASE_APP = new InjectionToken<FirebaseApp>('Aplicación de Firebase');
export const FIRESTORE = new InjectionToken<Firestore>('Cloud Firestore');

// Se registran una vez en app.config.ts; los servicios los reciben con inject(FIREBASE_APP) e
// inject(FIRESTORE)
export function provideFirebase(): Provider[] {
  return [
    { provide: FIREBASE_APP, useFactory: () => initializeApp(environment.firebase) },
    {
      provide: FIRESTORE,
      // Caché persistente en el navegador (IndexedDB), compartida entre pestañas: la plantilla se
      // ve aunque se recargue la página sin conexión, y los cambios hechos sin red se envían al
      // volver. Si el navegador no la admite, Firestore usa la caché en memoria de siempre.
      useFactory: (app: FirebaseApp) =>
        initializeFirestore(app, {
          localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }),
        }),
      deps: [FIREBASE_APP],
    },
  ];
}
