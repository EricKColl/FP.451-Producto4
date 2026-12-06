# EQUIPO BASKET · Aplicación móvil (Productos 3 y 4)

> **Producto 4 · Notificaciones push.** Esta aplicación es la del Producto 3 (versión `v3.0.0`) ampliada con react-native-firebase (Cloud Messaging). Como react-native-firebase lleva código nativo, **ya no se abre con Expo Go**: se usa una *app de desarrollo* propia, compilada con EAS Build, que se instala una sola vez en el móvil Android.
>
> 1. Instalar la app de desarrollo: abrir en el móvil el enlace de la última compilación (`npx eas-cli build:list --platform android`, o el enlace que comparte el coordinador) y descargar el APK. Android pedirá permiso para instalar aplicaciones de esa fuente.
> 2. En el ordenador, dentro de `movil/`: `npm install` y `npm start` (es `expo start --dev-client`).
> 3. Abrir la app «EQUIPO BASKET» del móvil y escanear el código QR de la terminal (móvil y ordenador en la misma wifi; si no conecta, `npx expo start --dev-client --tunnel`).
>
> Mientras solo cambie el código JavaScript no hace falta volver a compilar: la app de desarrollo lo carga desde el ordenador. Solo se compila de nuevo (`npm run build:android`) si cambian la configuración nativa (`app.json`) o las dependencias nativas. En el navegador (`w`) la aplicación funciona igual, sin notificaciones push.


Aplicación móvil de EQUIPO BASKET hecha con **React Native** y **Expo** para la asignatura FP.451. Se conecta a la misma base de datos de **Cloud Firestore** que la aplicación web del Producto 2: lo que se cambia en la web (o en la consola de Firebase) aparece en el móvil al momento, sin recargar.

Tiene tres ventanas, unidas con un Stack de navegación:

| Ventana | Qué muestra |
| --- | --- |
| **Inicio** | Zona del título y listado infinito de la plantilla (FlatList) con los datos de Firebase |
| **Detalle** | Todos los datos del jugador; la foto se amplía con zoom al tocarla |
| **Multimedia** | Reproductor del vídeo del jugador con sus botones de control |

El menú superior tiene el título de cada ventana, la flecha para volver atrás y un botón **Inicio** que vuelve al listado.

## Proyecto online

Se puede abrir sin instalar nada en **StackBlitz**, que instala las dependencias y arranca la versión web de Expo (tarda un par de minutos la primera vez):

- **Versión entregada (`main`):** https://stackblitz.com/~/github.com/EricKColl/FP.451-Producto3/tree/main
- **Integración del equipo (`develop`):** https://stackblitz.com/~/github.com/EricKColl/FP.451-Producto3/tree/develop

Se usa StackBlitz en lugar de CodeSandbox, como en los Productos 1 y 2 y con el visto bueno del consultor: CodeSandbox no tiene plan gratuito para React Native y Expo Snack solo llega a la versión 55 de Expo.

## Entrega

La versión entregada es la **v3.0.0** (rama `main`). En el aula se entregan:

- El **documento técnico** en PDF: decisiones, explicación de cada ventana con capturas, pruebas, incidencias y bibliografía.
- El **ZIP del proyecto** con esta versión, sin `node_modules`. Para arrancarlo, se descomprime y, dentro de la carpeta `FP.451-Producto3`, se ejecutan `npm install` y `npx expo start` (apartado «Cómo arrancarlo»).

| Versión | Hito | Contenido |
| --- | --- | --- |
| `v2.1.0` | 1 · Entorno, Firebase y navegación | Proyecto Expo, conexión con Firestore y Stack de navegación, con las ventanas Inicio y Multimedia |
| `v2.2.0` | 2 · Listado, detalle y multimedia | Las tres ventanas, revisadas e integradas |
| `v2.3.0` | 3 · Integración y pruebas | Pruebas cruzadas en los móviles del equipo y tiempo real |
| `v3.0.0` | 4 · Documentación y entrega | Versión entregada |

## Equipo · Front Stack Attack

| Persona | Integrante | Parte | Rama |
| --- | --- | --- | --- |
| P1 | Erick Coll Rodríguez | Coordinación, entorno, conexión con Firebase y navegación | `feature/erick-coll` |
| P2 | Jacobo Barrera Toba | Ventana Inicio: listado con FlatList | `feature/jacobo-barrera` |
| P3 | Marc Pérez Rodríguez | Ventana Detalle y foto con zoom | `feature/marc-perez` |
| P4 | Carles Miguel Millán | Ventana Multimedia: reproductor con controles | `feature/carles-miguel` |

## Cómo arrancarlo

Hace falta **Node.js 20 o superior** y, para verla en el móvil, la aplicación **Expo Go** (Google Play o App Store).

```bash
npm install
npx expo start
```

- **En el móvil:** abre Expo Go y escanea el código QR que aparece en la terminal (en iPhone, con la cámara). El móvil y el ordenador tienen que estar en la misma red wifi; si no se conectan, usa `npx expo start --tunnel`.
- **En el navegador:** pulsa `w` en la terminal (o `npm run web`).
- **En un emulador de Android:** pulsa `a` con el emulador de Android Studio abierto.

Antes de subir cambios, `npm run comprobar` revisa los tipos de TypeScript y el formato (y `npm run formato` lo arregla).

## Pruebas

**Automáticas.** Cada ventana tiene su batería de pruebas sobre la versión web (`npx expo export --platform web`), que es el mismo código que el móvil, abierta con Playwright a 390 × 844 píxeles y con los datos reales de Firestore. Solo leen: no crean, cambian ni borran jugadores.

| Ventana | Qué se prueba | Resultado |
| --- | --- | --- |
| **Inicio** | Los 10 jugadores con todos sus campos, carga por bloques, filtros, pantalla de 320 px, foto que no carga y conexión cortada | 47 de 47 |
| **Detalle** | Cada dato comparado con Firestore, visor con los tres tipos de zoom, arrastre y cierre, y avisos | 42 de 42 |
| **Multimedia** | Cada control sobre el vídeo real, final del vídeo, salida mientras suena y avisos | 43 de 43 |

Además, `npx expo export --platform android --platform ios` compila el proyecto para los dos sistemas sin errores.

**Pruebas cruzadas (Hito 3).** Con las tres ventanas juntas en `develop`, cada integrante abrió la aplicación en su propio móvil con Expo Go y probó:

- **Inicio:** los 10 jugadores, la carga al deslizar, los filtros y la apertura de cada ficha.
- **Detalle:** todos los datos y la foto ampliada con los botones, con doble toque y pellizcando, y movida con el dedo.
- **Multimedia:** la reproducción, todos los botones y la pantalla completa.
- **Navegación:** la flecha de volver, el botón Inicio, «Ver vídeo» y «Ver la ficha completa».
- **Tiempo real:** un cambio hecho en la web del Producto 2 aparece solo en el móvil, sin recargar (y después se deja el dato como estaba).
- **StackBlitz:** el proyecto online carga y muestra la plantilla.

Resultado: todo correcto en los cuatro móviles, sin incidencias.

## Estructura

```text
App.tsx                      Stack de navegación con las 3 ventanas y el menú superior (P1)
src/
  config/firebase.ts         initializeApp y Firestore (proyecto del Producto 2) (P1)
  modelos/jugador.ts         Modelo de datos del jugador (P1)
  servicios/jugadores.ts     Lectura única y escucha en tiempo real de la colección «jugadores» (P1)
  servicios/medios.ts        URL completas de fotos y vídeos y miniaturas de Cloudinary (P1)
  hooks/useJugadores.ts      useJugadores() y useJugador(id) para las pantallas (P1)
  navegacion/                Tipos de las rutas y botón Inicio del menú (P1)
  tema/tema.ts               Colores, fuentes y medidas «Holo Court» (P1)
  componentes/comunes/       Fondo y mensajes de carga, error y jugador inexistente (P1)
  pantallas/InicioScreen.tsx      Ventana Inicio (P2)
  pantallas/DetalleScreen.tsx     Ventana Detalle (P3)
  pantallas/MultimediaScreen.tsx  Ventana Multimedia (P4)
```

## Firebase

La aplicación usa el proyecto de Firebase del Producto 2 (`equipo-basket-producto2-ee9e1`) y su colección `jugadores`, con el **SDK oficial de Firebase para JavaScript**, que funciona igual en Expo Go, en Android, en iOS y en la web. Las reglas de seguridad permiten leer a cualquiera; el móvil solo lee.

Las fotos y los vídeos de la plantilla inicial están guardados como rutas de la aplicación web (`assets/...`): el móvil las completa con la dirección de Firebase Hosting (https://equipo-basket-producto2-ee9e1.web.app). Los archivos subidos desde la web ya son direcciones completas de Cloudinary.

## Ramas

- `main`: versiones entregables (protegida; solo recibe Pull Requests desde `develop`).
- `develop`: integración del equipo (rama por defecto).
- `feature/<nombre>`: la rama de trabajo de cada integrante. Cada parte entra en `develop` con un Pull Request revisado.
