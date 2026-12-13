# EQUIPO BASKET · Producto 4 · Recibiendo notificaciones push

Ampliación de la aplicación web (Producto 2, Angular) y de la aplicación móvil (Producto 3, React Native) de EQUIPO BASKET para la asignatura FP.451: cuando se da de alta o se modifica un jugador en la base de datos de Cloud Firestore, las dos aplicaciones reciben una notificación push con **Firebase Cloud Messaging**.

```text
web/        Aplicación web del Producto 2 (Angular 22) + notificaciones con Firebase Messaging
movil/      Aplicación móvil del Producto 3 (React Native + Expo) + notificaciones con react-native-firebase
servidor/   Servicio de Node.js (firebase-admin) que escucha Firestore y envía las notificaciones
```

## Entrega

La versión entregada es la **v4.0.0** (rama `main`). En el aula se entregan:

- El **documento técnico** en PDF: decisiones aprobadas por el consultor, configuración de Firebase Cloud Messaging, explicación de cada parte con capturas, pruebas, incidencias y bibliografía.
- El **ZIP del proyecto** con esta versión, sin `node_modules` ni la clave de la cuenta de servicio. Para arrancarlo, se descomprime y, dentro de la carpeta `FP.451-Producto4`, se siguen los pasos de «Puesta en marcha» en cada carpeta (`web/`, `movil/` y `servidor/`).

| Versión | Hito | Contenido |
| --- | --- | --- |
| `v3.1.0` | 1 · Entorno, Firebase y servicio base | Proyecto con las tres partes, Firebase Cloud Messaging, servicio base y app de desarrollo; web y servicio de envío ya integrados |
| `v3.2.0` | 2 · Notificaciones en la web, el móvil y el servidor | Las tres partes, revisadas e integradas |
| `v3.3.0` | 3 · Integración y pruebas | Pruebas de principio a fin en Chrome y en dos Android |
| `v4.0.0` | 4 · Documentación y entrega | Versión entregada |

## Cómo funciona

1. Cada aplicación pide permiso para mostrar notificaciones, obtiene su **token** de Firebase Cloud Messaging y lo guarda en la colección `dispositivos` de Firestore.
2. El **servicio de notificaciones** (`servidor/`) escucha la colección `jugadores`. Cuando se da de alta o se modifica un jugador (desde la web, la app o la consola de Firebase), envía una notificación a todos los dispositivos registrados.
3. El navegador y el móvil Android la muestran: en la barra del sistema si la aplicación está en segundo plano, o dentro de la aplicación si está abierta. Al tocarla se abre la ficha del jugador.

## Decisiones aprobadas por el consultor

| Enunciado | En este proyecto | Motivo |
| --- | --- | --- |
| Cloud Functions | Servicio propio en Node.js con `firebase-admin` | Cloud Functions exige el plan de pago Blaze; el servicio funciona en el plan gratuito Spark |
| Realtime Database (`onWrite`, `onUpdate`) | Cloud Firestore (escucha de la colección `jugadores`) | Es la base de datos de los Productos 2 y 3 |
| CodeSandbox | StackBlitz | Como en los productos anteriores |

La aplicación móvil usa **react-native-firebase** (como pide el enunciado), que necesita código nativo: se compila con **EAS Build** (Expo) en un *development build* para Android, en lugar de Expo Go.

## Equipo · Front Stack Attack

| Persona | Integrante | Parte | Rama |
| --- | --- | --- | --- |
| P1 | Erick Coll Rodríguez | Coordinación, Fase 0: proyecto, Firebase, servicio base y compilación | `feature/erick-coll` |
| P2 | Jacobo Barrera Toba | Notificaciones en la web Angular | `feature/jacobo-barrera` |
| P3 | Marc Pérez Rodríguez | Notificaciones en la app móvil | `feature/marc-perez` |
| P4 | Carles Miguel Millán | Envío desde el servicio al crear y al modificar un jugador | `feature/carles-miguel` |

## Puesta en marcha

Cada carpeta es un proyecto independiente con su `package.json` (`npm install` dentro de cada una):

- **Web:** `cd web`, `npm install`, `npm start` y abrir `http://localhost:4200`.
- **Móvil:** `cd movil`, `npm install` y `npm start` con la app de desarrollo instalada en un Android (ver `movil/README.md`).
- **Servidor:** `cd servidor`, `npm install`, guardar la clave de la cuenta de servicio y `npm start` (ver `servidor/README.md`).

## Proyecto online (StackBlitz)

El repositorio tiene tres partes y StackBlitz abre cada una desde su carpeta. Instala las dependencias y arranca la aplicación sin cuenta, en uno o dos minutos:

| Parte | Versión entregada (`main`) | Integración (`develop`) |
| --- | --- | --- |
| Web Angular | https://stackblitz.com/github/EricKColl/FP.451-Producto4/tree/main/web | https://stackblitz.com/github/EricKColl/FP.451-Producto4/tree/develop/web |
| App móvil (versión web de Expo) | https://stackblitz.com/github/EricKColl/FP.451-Producto4/tree/main/movil | https://stackblitz.com/github/EricKColl/FP.451-Producto4/tree/develop/movil |

- Si la importación se queda en «Cloning repo from GitHub», recarga la página.
- En StackBlitz se comprueba que las dos aplicaciones compilan y leen la plantilla de Firestore. Las notificaciones push se prueban en local: necesitan el servicio de `servidor/`, que no se publica online porque usa la clave privada de la cuenta de servicio.

## Pruebas

### Pruebas automáticas

| Parte | Comando (dentro de la carpeta) | Qué comprueba |
| --- | --- | --- |
| Servidor | `npm test` | Textos de las notificaciones y eventos de la colección `jugadores` (17 pruebas) |
| Web | `node --test tests/jacobo/notificaciones.test.cjs` | Permiso, token, aviso con la página abierta y clic en la notificación (12 pruebas) |
| Móvil | `npm run comprobar` | TypeScript y formato |

### Notificaciones de principio a fin

Con la web en marcha (`npm start` en `web/`, avisos activados en Chrome) y la app de desarrollo abierta en un Android:

1. **Envío de prueba:** `npm run prueba` en `servidor/` envía una notificación a todos los dispositivos registrados; `npm run prueba -- 3` la envía con el jugador 3 (Kobe Bryant), y al tocarla se abre su ficha.
2. **Alta y modificación:** con `npm start` en `servidor/`, crea un jugador de prueba desde la web («Nuevo»), cámbiale algún dato y bórralo. Llegan «Nuevo jugador en la plantilla» y «Jugador actualizado»; el borrado no se notifica. Al terminar, la plantilla tiene que volver a sus 10 jugadores.
3. **Cada situación:** repite el envío con la aplicación abierta (aviso dentro de la app con «Ver ficha»), en segundo plano y cerrada (notificación del sistema o de la barra de Android, que al tocarla abre la ficha).

Resultados de la versión `v3.2.0`: web 10/10 con envíos reales en Chrome, servicio 13/13 con altas, ediciones y borrados reales, y Android (Samsung Galaxy S24+ y Xiaomi Redmi Note 14) con la app abierta, en segundo plano y cerrada.

## Ramas

- `main`: versiones entregables (protegida; solo recibe Pull Requests desde `develop`).
- `develop`: integración del equipo (rama por defecto).
- `feature/<nombre>`: la rama de trabajo de cada integrante. Cada parte entra en `develop` con un Pull Request revisado.
