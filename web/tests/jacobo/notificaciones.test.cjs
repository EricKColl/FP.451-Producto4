const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { resolve } = require('node:path');
const { test } = require('node:test');
const { setImmediate: siguienteTurno } = require('node:timers/promises');
const vm = require('node:vm');
const ts = require('typescript');

const URL_WEB = 'https://equipo.example/basket/';
const RUTA_WORKER = 'firebase-messaging-sw.js';
const TOKEN = 'token-aislado-de-prueba';
const fuente = resolve(__dirname, '../../src/app/services/notificaciones.service.ts');
const servicioJs = ts.transpileModule(readFileSync(fuente, 'utf8'), {
  compilerOptions: {
    module: ts.ModuleKind.CommonJS,
    target: ts.ScriptTarget.ES2022,
    experimentalDecorators: true,
  },
}).outputText;
const workerJs = readFileSync(resolve(__dirname, '../../public', RUTA_WORKER), 'utf8');

function signal(valor) {
  const leer = () => valor;
  leer.set = (nuevo) => (valor = nuevo);
  leer.asReadonly = () => () => valor;
  return leer;
}

function prepararServicio(t, { permiso = 'default', seguro = true } = {}) {
  const firebase = {};
  const avisos = { info: t.mock.fn(), error: t.mock.fn() };
  const dispositivos = { registrar: t.mock.fn(async () => {}) };
  const confirmacion = {
    confirmadaATiempo: t.mock.fn(async (escritura) => {
      await escritura;
      return true;
    }),
  };
  const limpiezas = [];
  const destruir = () => {
    destruccion.destroyed = true;
    for (const limpiar of limpiezas) limpiar();
  };
  const destruccion = { destroyed: false, onDestroy: (limpiar) => limpiezas.push(limpiar) };
  t.after(destruir);

  const registro = { active: { state: 'activated' } };
  const cancelarEscucha = t.mock.fn();
  const sdk = {
    isSupported: async () => true,
    getMessaging: t.mock.fn(),
    getToken: t.mock.fn(async () => TOKEN),
    onMessage: t.mock.fn(() => cancelarEscucha),
  };
  const permisos = new EventTarget();
  const trabajadores = Object.assign(new EventTarget(), {
    register: t.mock.fn(async () => registro),
  });
  const documento = { baseURI: URL_WEB, hidden: false };
  const notificacion = {
    permission: permiso,
    requestPermission: t.mock.fn(async () => (notificacion.permission = 'granted')),
  };
  class ServiceWorker {
    constructor(url) {
      this.scriptURL = new URL(url, URL_WEB).href;
    }
  }

  const dependencias = {
    '@angular/core': {
      DestroyRef: destruccion,
      Injectable: () => (clase) => clase,
      inject: (servicio) => servicio,
      signal,
    },
    '../../environments/environment': { environment: { vapidKey: 'vapid-de-prueba' } },
    '../firebase': { FIREBASE_APP: firebase },
    './avisos.service': { AvisosService: avisos },
    './dispositivos.service': { DispositivosService: dispositivos },
    './jugadores.service': confirmacion,
    'firebase/messaging': sdk,
  };
  const modulo = { exports: {} };
  vm.runInNewContext(servicioJs, {
    exports: modulo.exports,
    require(nombre) {
      assert.ok(nombre in dependencias, 'Dependencia sin simular: ' + nombre);
      return dependencias[nombre];
    },
    isSecureContext: seguro,
    Notification: notificacion,
    navigator: { serviceWorker: trabajadores, permissions: { query: async () => permisos } },
    document: documento,
    ServiceWorker,
    URL,
    setTimeout,
    clearTimeout,
    console: { error() {} },
  });

  return {
    servicio: new modulo.exports.NotificacionesService(),
    sdk,
    registro,
    firebase,
    dispositivos,
    confirmacion,
    avisos,
    documento,
    notificacion,
    trabajadores,
    cancelarEscucha,
    cambiarPermiso(estado) {
      notificacion.permission = estado;
      permisos.dispatchEvent(new Event('change'));
    },
    pulsarDesde(url, jugadorId) {
      trabajadores.dispatchEvent(
        Object.assign(new Event('message'), {
          source: new ServiceWorker(url),
          data: { tipo: 'abrir-jugador', jugadorId },
        }),
      );
    },
  };
}

test('la activación concurrente pide un permiso y registra un único token', async (t) => {
  const { servicio, sdk, registro, firebase, dispositivos, notificacion, trabajadores } =
    prepararServicio(t);
  await siguienteTurno();
  assert.equal(servicio.estado(), 'desactivadas');

  await Promise.all([servicio.activar(), servicio.activar()]);
  assert.equal(servicio.estado(), 'activadas');
  assert.equal(notificacion.requestPermission.mock.callCount(), 1);
  assert.equal(trabajadores.register.mock.callCount(), 1);
  const [ruta, opcionesWorker] = trabajadores.register.mock.calls[0].arguments;
  assert.equal(ruta, RUTA_WORKER);
  assert.equal(opcionesWorker.scope, 'firebase-cloud-messaging-push-scope');
  assert.equal(sdk.getMessaging.mock.calls[0].arguments[0], firebase);
  assert.equal(sdk.getToken.mock.calls[0].arguments[1].vapidKey, 'vapid-de-prueba');
  assert.equal(sdk.getToken.mock.calls[0].arguments[1].serviceWorkerRegistration, registro);
  assert.equal(dispositivos.registrar.mock.callCount(), 1);
  assert.equal(dispositivos.registrar.mock.calls[0].arguments[0], TOKEN);
  assert.equal(sdk.onMessage.mock.callCount(), 1);
});

test('FCM espera hasta que el navegador termina de activar el service worker', async (t) => {
  const { servicio, sdk, registro } = prepararServicio(t);
  const trabajador = Object.assign(new EventTarget(), { state: 'activating' });
  registro.active = trabajador;
  await siguienteTurno();

  const activacion = servicio.activar();
  await siguienteTurno();
  assert.equal(servicio.estado(), 'activando');
  assert.equal(sdk.getToken.mock.callCount(), 0);

  trabajador.state = 'activated';
  trabajador.dispatchEvent(new Event('statechange'));
  await activacion;
  assert.equal(servicio.estado(), 'activadas');
  assert.equal(sdk.getToken.mock.callCount(), 1);
});

test('un permiso concedido se reutiliza al cargar y su revocación cancela la escucha', async (t) => {
  const { servicio, sdk, notificacion, cambiarPermiso, cancelarEscucha } = prepararServicio(t, {
    permiso: 'granted',
  });
  await siguienteTurno();
  assert.equal(servicio.estado(), 'activadas');
  assert.equal(notificacion.requestPermission.mock.callCount(), 0);

  cambiarPermiso('denied');
  assert.equal(servicio.estado(), 'bloqueadas');
  assert.equal(cancelarEscucha.mock.callCount(), 1);

  cambiarPermiso('granted');
  await siguienteTurno();
  assert.equal(servicio.estado(), 'activadas');
  assert.equal(sdk.onMessage.mock.callCount(), 2);
});

test('el permiso bloqueado explica cómo recuperarlo sin volver a pedirlo', async (t) => {
  const { servicio, notificacion, trabajadores, avisos } = prepararServicio(t, {
    permiso: 'denied',
  });
  await siguienteTurno();
  await servicio.activar();

  assert.equal(servicio.estado(), 'bloqueadas');
  assert.equal(notificacion.requestPermission.mock.callCount(), 0);
  assert.equal(trabajadores.register.mock.callCount(), 0);
  assert.match(avisos.error.mock.calls[0].arguments[0], /configuración del sitio/);
});

test('un fallo de registro deja reintentar sin duplicar la escucha', async (t) => {
  const { servicio, notificacion, dispositivos, sdk, avisos } = prepararServicio(t);
  dispositivos.registrar.mock.mockImplementationOnce(async () => {
    throw new Error('registro de prueba fallido');
  });
  await siguienteTurno();

  await servicio.activar();
  assert.equal(servicio.estado(), 'desactivadas');
  assert.equal(avisos.error.mock.callCount(), 1);

  await servicio.activar();
  assert.equal(servicio.estado(), 'activadas');
  assert.equal(dispositivos.registrar.mock.callCount(), 2);
  assert.equal(notificacion.requestPermission.mock.callCount(), 1);
  assert.equal(sdk.onMessage.mock.callCount(), 1);
});

test('si Firestore no confirma el registro a tiempo se puede reintentar', async (t) => {
  const { servicio, dispositivos, confirmacion, avisos } = prepararServicio(t);
  let terminarRegistro;
  dispositivos.registrar.mock.mockImplementationOnce(
    () => new Promise((resolver) => (terminarRegistro = resolver)),
  );
  confirmacion.confirmadaATiempo.mock.mockImplementationOnce(async () => false);
  await siguienteTurno();

  const activacion = servicio.activar();
  try {
    await siguienteTurno();
    assert.equal(servicio.estado(), 'desactivadas');
    assert.match(avisos.info.mock.calls[0].arguments[0], /registro/);
  } finally {
    terminarRegistro();
    await activacion;
  }

  await servicio.activar();
  assert.equal(servicio.estado(), 'activadas');
});

test('la pestaña visible muestra un aviso y Ver ficha consume el id de FCM', async (t) => {
  const { servicio, sdk, avisos, documento } = prepararServicio(t, { permiso: 'granted' });
  await siguienteTurno();

  const recibir = sdk.onMessage.mock.calls[0].arguments[1];
  const mensaje = {
    notification: { title: 'Jugador actualizado', body: 'Kobe Bryant' },
    data: { jugadorId: '3' },
  };
  recibir(mensaje);
  const [texto, opciones] = avisos.info.mock.calls[0].arguments;
  assert.equal(texto, 'Jugador actualizado · Kobe Bryant');
  assert.equal(opciones.accion.texto, 'Ver ficha');
  opciones.accion.ejecutar();
  assert.equal(servicio.jugadorPedido(), '3');

  recibir({ notification: { title: 'Mensaje de prueba' } });
  assert.equal(avisos.info.mock.calls[1].arguments[1].accion, undefined);

  documento.hidden = true;
  recibir(mensaje);
  assert.equal(avisos.info.mock.callCount(), 2);
});

test('la web acepta el id del worker de notificaciones y descarta otros orígenes', async (t) => {
  const { servicio, pulsarDesde } = prepararServicio(t);
  await siguienteTurno();

  pulsarDesde('ngsw-worker.js', '1');
  pulsarDesde('https://otro.example/' + RUTA_WORKER, '2');
  assert.equal(servicio.jugadorPedido(), null);

  pulsarDesde(RUTA_WORKER, '3');
  assert.equal(servicio.jugadorPedido(), '3');
});

test('un contexto inseguro deja inactiva la opción de avisos', async (t) => {
  const { servicio, notificacion, trabajadores } = prepararServicio(t, { seguro: false });
  await siguienteTurno();
  await servicio.activar();

  assert.equal(servicio.estado(), 'no-disponible');
  assert.equal(notificacion.requestPermission.mock.callCount(), 0);
  assert.equal(trabajadores.register.mock.callCount(), 0);
});

function prepararWorker(t, ventanas = []) {
  const operaciones = [];
  const openWindow = t.mock.fn(async () => {});
  let alPulsar;
  vm.runInNewContext(workerJs, {
    self: {
      location: new URL(RUTA_WORKER, URL_WEB),
      clients: { matchAll: async () => ventanas, openWindow },
      addEventListener(tipo, fn) {
        assert.equal(tipo, 'notificationclick');
        operaciones.push('clic');
        alPulsar = fn;
      },
    },
    importScripts: () => operaciones.push('SDK'),
    firebase: { initializeApp() {}, messaging() {} },
    URL,
  });

  return {
    openWindow,
    operaciones,
    async pulsar({ data, action = '' }) {
      const cerrar = t.mock.fn();
      const parar = t.mock.fn();
      const promesas = [];
      alPulsar({
        notification: { data, close: cerrar },
        action,
        stopImmediatePropagation: parar,
        waitUntil: (promesa) => promesas.push(promesa),
      });
      await Promise.all(promesas);
      return { cerrar, parar };
    },
  };
}

test('el worker enfoca la web abierta y comunica la ficha sin recargar', async (t) => {
  const pestaña = {
    url: URL_WEB + '?filtro=base',
    focus: t.mock.fn(async () => pestaña),
    postMessage: t.mock.fn(),
  };
  const { operaciones, pulsar, openWindow } = prepararWorker(t, [pestaña]);
  const { cerrar, parar } = await pulsar({ data: { FCM_MSG: { data: { jugadorId: '3' } } } });

  assert.deepEqual(operaciones, ['clic', 'SDK']);
  assert.equal(cerrar.mock.callCount(), 1);
  assert.equal(parar.mock.callCount(), 1);
  assert.equal(pestaña.focus.mock.callCount(), 1);
  const [mensaje] = pestaña.postMessage.mock.calls[0].arguments;
  assert.equal(mensaje.tipo, 'abrir-jugador');
  assert.equal(mensaje.jugadorId, '3');
  assert.equal(openWindow.mock.callCount(), 0);
});

test('el worker abre la URL de la ficha si falta la pestaña o falla el enfoque', async (t) => {
  const pestaña = {
    url: URL_WEB,
    focus: t.mock.fn(async () => {
      throw new Error('La pestaña se cerró');
    }),
  };
  const ajena = { url: 'https://equipo.example/otra-app/', focus: t.mock.fn() };
  const { pulsar, openWindow } = prepararWorker(t, [ajena, pestaña]);

  await pulsar({ data: { FCM_MSG: { data: { jugadorId: 'jugador & 3' } } } });
  assert.equal(ajena.focus.mock.callCount(), 0);
  assert.equal(pestaña.focus.mock.callCount(), 1);
  const [abierta] = openWindow.mock.calls[0].arguments;
  assert.equal(new URL(abierta).searchParams.get('jugador'), 'jugador & 3');
  assert.equal(new URL(abierta).pathname, '/basket/');
});

test('el worker abre el inicio en un aviso genérico y deja pasar avisos ajenos', async (t) => {
  const { pulsar, openWindow } = prepararWorker(t);
  const ajeno = await pulsar({ data: { jugadorId: '3' } });
  const accion = await pulsar({ data: { FCM_MSG: {} }, action: 'otra-accion' });
  assert.equal(ajeno.parar.mock.callCount(), 0);
  assert.equal(accion.parar.mock.callCount(), 0);
  assert.equal(openWindow.mock.callCount(), 0);

  await pulsar({ data: { FCM_MSG: {} } });
  assert.equal(openWindow.mock.calls[0].arguments[0], URL_WEB);
});
