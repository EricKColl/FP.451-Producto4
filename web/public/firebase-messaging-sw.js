// Service worker de Firebase Messaging, con ámbito propio para convivir con la PWA de Angular.
// El manejador de clic se registra antes del SDK para abrir la ficha de esta aplicación.
self.addEventListener('notificationclick', (evento) => {
  // Firebase guarda aquí los datos del mensaje cuando muestra la notificación del sistema.
  const mensaje = evento.notification.data?.FCM_MSG;
  if (!mensaje || evento.action) return;

  const id = mensaje.data?.jugadorId;
  evento.stopImmediatePropagation();
  evento.notification.close();
  evento.waitUntil(abrirAplicacion(typeof id === 'string' ? id : ''));
});

async function abrirAplicacion(jugadorId) {
  const inicio = new URL('./', self.location.href);
  const ventanas = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
  const pestaña = ventanas.find((ventana) => {
    const url = new URL(ventana.url);
    return url.origin === inicio.origin && url.pathname === inicio.pathname;
  });
  const enfocada = await pestaña?.focus().catch(() => null);
  if (enfocada) {
    if (jugadorId) enfocada.postMessage({ tipo: 'abrir-jugador', jugadorId });
    return;
  }

  if (jugadorId) inicio.searchParams.set('jugador', jugadorId);
  await self.clients.openWindow(inicio.href);
}

// El SDK muestra por sí mismo los mensajes con título y cuerpo cuando la web no está visible.
importScripts(
  'https://www.gstatic.com/firebasejs/13.4.0/firebase-app-compat.js',
  'https://www.gstatic.com/firebasejs/13.4.0/firebase-messaging-compat.js',
);

// Configuración pública de la misma aplicación web que usa Angular (environment.ts).
firebase.initializeApp({
  apiKey: 'AIzaSyBdDp7R0gWho4HZSoWJ1lHjRxlD28Xb9xU',
  projectId: 'equipo-basket-producto2-ee9e1',
  messagingSenderId: '428664606749',
  appId: '1:428664606749:web:c9cce3525bc3bf75aa36f4',
});

firebase.messaging();
