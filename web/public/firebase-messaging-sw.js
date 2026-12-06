// Service worker de Firebase Messaging, con ámbito propio para convivir con la PWA de Angular.
importScripts(
  'https://www.gstatic.com/firebasejs/13.0.0/firebase-app-compat.js',
  'https://www.gstatic.com/firebasejs/13.0.0/firebase-messaging-compat.js',
);

// Configuración pública de la misma aplicación web que usa Angular (environment.ts).
firebase.initializeApp({
  apiKey: 'AIzaSyBdDp7R0gWho4HZSoWJ1lHjRxlD28Xb9xU',
  projectId: 'equipo-basket-producto2-ee9e1',
  messagingSenderId: '428664606749',
  appId: '1:428664606749:web:c9cce3525bc3bf75aa36f4',
});

firebase.messaging();
