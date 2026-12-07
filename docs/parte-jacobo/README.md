# Producto 4 Notificaciones web de EQUIPO BASKET

**Jacobo Barrera Toba** · Front Stack Attack · Tarea P4.3

Rama `feature/jacobo-barrera` → `develop` · Evidencias del 7 de diciembre de 2026

## Texto para la memoria del equipo

La web Angular del Producto 2 incorpora el botón «Activar avisos». Cuando se concede el permiso en Chrome, la aplicación activa el service worker de Firebase Cloud Messaging, obtiene un token que identifica al navegador mediante la clave pública VAPID y registra ese token en la colección `dispositivos` de Firestore. La cabecera muestra si los avisos se pueden activar, si están activados o si Chrome los ha bloqueado.

Con la web visible, Angular muestra el mensaje y ofrece «Ver ficha». En segundo plano, el service worker se ocupa de la notificación del navegador. Al pulsarla, recupera una pestaña existente o abre una nueva con el identificador del jugador. Si la plantilla aún se está cargando, Angular espera a recibir los datos antes de abrir la ficha. El service worker de Firebase usa un ámbito propio para convivir con el service worker de la aplicación instalable.

## Archivos de la aportación

- La cabecera muestra el estado y permite pedir el permiso. [Componente de cabecera](../../web/src/app/components/header/header.component.ts)
- El servicio de notificaciones solicita el token, delega su registro y recibe los mensajes de la pestaña. [Servicio de notificaciones](../../web/src/app/services/notificaciones.service.ts)
- El service worker atiende el clic en los avisos del navegador y la aplicación abre la ficha indicada. [Service worker](../../web/public/firebase-messaging-sw.js) · [Aplicación Angular](../../web/src/app/app.ts)

## Pruebas y evidencias

| Comprobación                                             | Resultado                                                                                                                               |
| -------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| Compilación de Angular y comprobación de formato         | Correctas                                                                                                                               |
| Service workers en producción                            | Chrome activó la PWA de Angular y el worker de Firebase en ámbitos separados.                                                           |
| Permiso, activación, reintento y navegación              | 12 pruebas automatizadas correctas                                                                                                      |
| Obtención del token                                      | Firebase emitió un token real y Firestore confirmó su registro en Chrome. Al terminar se eliminaron el documento y el token temporales. |
| Aviso con la página visible                              | Un push local de DevTools mostró el aviso y el botón «Ver ficha». Jacobo confirmó que el aviso aparecía en su Chrome.                   |
| Clic en una notificación con pestaña existente o cerrada | La prueba automatizada con Chrome simuló el clic del sistema y comprobó que la ficha de Kobe Bryant se abría en ambos casos.            |
| Envío real desde el servidor del equipo                  | Pendiente de la prueba de integración con Firebase.                                                                                     |

### Capturas en Chrome

**Permiso de Chrome** configurado para aceptar notificaciones del entorno local.

![Configuración de Chrome con el permiso Notificaciones en Permitir](capturas/chrome-permiso.jpg)

**Avisos activados** después de conceder el permiso en el perfil de prueba y recibir un token real de FCM.

![Cabecera de Angular con el botón Avisos activados](capturas/chrome-avisos-activados.jpg)

**Aviso en la web** inyectado desde DevTools. El mensaje lleva el identificador del jugador y muestra «Ver ficha».

![Aviso simulado con el mensaje Jugador actualizado y el botón Ver ficha](capturas/chrome-aviso-prueba.jpg)

**Ficha de Kobe Bryant** abierta desde ese mismo aviso.

![Ficha de Kobe Bryant abierta tras pulsar Ver ficha](capturas/chrome-ficha-kobe.jpg)

### Cómo reproducir la prueba

Desde la carpeta `web`, ejecuta `node --test tests/jacobo/notificaciones.test.cjs` para repetir las 12 pruebas. [Archivo de pruebas](../../web/tests/jacobo/notificaciones.test.cjs)

1. Arranca la web con `npm start` y ábrela en Chrome. Pulsa «Activar avisos» y concede el permiso.
2. En DevTools, abre **Application → Service Workers**. Busca `firebase-messaging-sw.js`, pega el mensaje siguiente en el campo **Push** y pulsa el botón **Push**. [Panel de Service Workers de Chrome](https://chromium.googlesource.com/devtools/devtools-frontend/+/refs/heads/main/front_end/panels/application/ServiceWorkersView.ts)
3. Con la web visible, pulsa «Ver ficha» en el aviso y comprueba que aparece Kobe Bryant.

```text
{"notification":{"title":"Jugador actualizado","body":"Kobe Bryant"},"data":{"jugadorId":"3"}}
```

Durante la integración, comprueba un alta y una edición de un jugador de prueba con el envío real activado. Verifica el aviso con la página visible, en segundo plano y con la pestaña cerrada, y toma la captura de la notificación del sistema.

## Referencias

- [Firebase Cloud Messaging para aplicaciones web](https://firebase.google.com/docs/cloud-messaging/web/get-started)
- [Recepción de mensajes de Firebase en aplicaciones web](https://firebase.google.com/docs/cloud-messaging/web/receive-messages)
