import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { test } from 'node:test';

const URL_EVENTOS = new URL('../src/eventos.js', import.meta.url).href;
const jugador = { nombre: 'Stephen', apellidos: 'Curry', posicion: 'Base', dorsal: 30, peso: 84 };
const dobles = {
  db: { collection: () => assert.fail('Configura el doble de Firestore en la prueba') },
  enviarATodos: () => assert.fail('Configura el doble de envío en la prueba'),
};

// Solo se sustituyen las dos importaciones con efectos externos de eventos.js.
const modulos = new Map([
  ['./firebase.js', 'export const db = globalThis.doblesEventos.db;'],
  [
    './notificaciones.js',
    'const dobles = globalThis.doblesEventos; export const enviarATodos = (mensaje) => dobles.enviarATodos(mensaje);',
  ],
]);

globalThis.doblesEventos = dobles;
const hooks = registerHooks({
  resolve(specifier, context, nextResolve) {
    if (context.parentURL === URL_EVENTOS && modulos.has(specifier)) {
      return {
        shortCircuit: true,
        url: 'data:text/javascript,' + encodeURIComponent(modulos.get(specifier)),
      };
    }
    return nextResolve(specifier, context);
  },
});

let escucharJugadores;
try {
  ({ escucharJugadores } = await import(URL_EVENTOS));
} finally {
  hooks.deregister();
  delete globalThis.doblesEventos;
}

const documento = (id, datos) => ({ id, data: () => datos });

function preparar(t, enviar = async () => ({ enviadas: 1 })) {
  const envios = [];
  let recibir;
  let fallarEscucha;
  const cancelar = t.mock.fn();
  t.mock.method(console, 'log', () => {});
  const error = t.mock.method(console, 'error', () => {});
  t.mock.method(dobles.db, 'collection', (nombre) => {
    assert.equal(nombre, 'jugadores');
    return {
      onSnapshot(alRecibir, alFallar) {
        recibir = alRecibir;
        fallarEscucha = alFallar;
        return cancelar;
      },
    };
  });
  t.mock.method(dobles, 'enviarATodos', (mensaje) => {
    envios.push(mensaje);
    return enviar(mensaje);
  });

  const dejarDeEscuchar = escucharJugadores();
  recibir({
    docs: [documento('1', jugador)],
    size: 1,
    docChanges: () => assert.fail('La carga inicial se inicializa desde docs'),
  });

  function cambio(type, id, datos) {
    const doc = documento(id, datos);
    if (type === 'removed') doc.data = () => assert.fail('La baja solo necesita el ID');
    recibir({ docChanges: () => [{ type, doc }] });
  }

  return { envios, cambio, fallarEscucha, error, cancelar, dejarDeEscuchar };
}

test('El listener carga la plantilla inicial sin enviar avisos', (t) => {
  const { envios } = preparar(t);
  assert.deepEqual(envios, []);
});

test('El listener envía el alta con el identificador de la ficha', (t) => {
  const { cambio, envios } = preparar(t);
  cambio('added', '2', jugador);
  assert.deepEqual(envios, [
    {
      titulo: 'Nuevo jugador en la plantilla',
      texto: 'Stephen Curry · Base · dorsal 30',
      datos: { tipo: 'alta', jugadorId: '2' },
    },
  ]);
});

test('El listener compara dos ediciones consecutivas con el primer envío pendiente', async (t) => {
  let completarPrimerEnvio;
  const primerEnvio = new Promise((resolve) => {
    completarPrimerEnvio = resolve;
  });
  const enviar = t.mock.fn(async () => ({ enviadas: 1 }));
  enviar.mock.mockImplementationOnce(() => primerEnvio);
  const { cambio, envios } = preparar(t, enviar);

  try {
    cambio('modified', '1', { ...jugador, dorsal: 31 });
    cambio('modified', '1', { ...jugador, dorsal: 31, peso: 85 });
    assert.deepEqual(envios, [
      {
        titulo: 'Jugador actualizado',
        texto: 'Stephen Curry: dorsal',
        datos: { tipo: 'edicion', jugadorId: '1' },
      },
      {
        titulo: 'Jugador actualizado',
        texto: 'Stephen Curry: peso',
        datos: { tipo: 'edicion', jugadorId: '1' },
      },
    ]);
  } finally {
    completarPrimerEnvio({ enviadas: 1 });
  }
  await primerEnvio;
});

test('El listener descarta una edición que solo cambia campos internos', (t) => {
  const { cambio, envios } = preparar(t);
  cambio('modified', '1', { ...jugador, actualizadoEn: 2 });
  assert.deepEqual(envios, []);
});

test('El listener elimina sin avisar ni leer los datos y admite un alta posterior', (t) => {
  const { cambio, envios } = preparar(t);
  cambio('removed', '1', undefined);
  assert.deepEqual(envios, []);

  const nuevo = { ...jugador, dorsal: 31 };
  cambio('added', '1', nuevo);
  cambio('modified', '1', { ...nuevo, peso: 85 });
  assert.deepEqual(
    envios.map(({ texto, datos }) => [texto, datos.tipo]),
    [
      ['Stephen Curry · Base · dorsal 31', 'alta'],
      ['Stephen Curry: peso', 'edicion'],
    ],
  );
});

test('El listener registra errores de envío y de escucha', async (t) => {
  const enviar = t.mock.fn(async () => ({ enviadas: 1 }));
  enviar.mock.mockImplementationOnce(async () => {
    throw new Error('envío simulado');
  });
  const { cambio, envios, fallarEscucha, error } = preparar(t, enviar);

  cambio('modified', '1', { ...jugador, dorsal: 31 });
  cambio('modified', '1', { ...jugador, dorsal: 31, peso: 85 });
  fallarEscucha(new Error('escucha simulada'));

  // La captura del rechazo se ejecuta después de las promesas del envío.
  await new Promise(setImmediate);
  assert.deepEqual(
    envios.map(({ texto }) => texto),
    ['Stephen Curry: dorsal', 'Stephen Curry: peso'],
  );
  assert.deepEqual(
    error.mock.calls.map(({ arguments: args }) => args),
    [
      ['Error al escuchar la colección jugadores:', 'escucha simulada'],
      ['No se ha podido notificar el cambio de 1:', 'envío simulado'],
    ],
  );
});

test('El listener devuelve la cancelación de onSnapshot', (t) => {
  const { dejarDeEscuchar, cancelar } = preparar(t);
  assert.equal(dejarDeEscuchar, cancelar);
  dejarDeEscuchar();
  assert.equal(cancelar.mock.callCount(), 1);
});
