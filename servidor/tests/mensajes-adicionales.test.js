import assert from 'node:assert/strict';
import { test } from 'node:test';
import { camposCambiados, mensajeEdicion } from '../src/mensajes.js';

const jugador = { nombre: 'Stephen', apellidos: 'Curry', dorsal: 30 };

test('Estadísticas ausentes o parciales: detecta valores añadidos y eliminados', () => {
  const conPuntos = { ...jugador, estadisticas: { puntos: 0 } };
  const conAsistencias = { ...jugador, estadisticas: { asistencias: 5 } };

  assert.deepEqual(camposCambiados(jugador, jugador), []);
  assert.deepEqual(camposCambiados(jugador, conPuntos), ['puntos']);
  assert.deepEqual(camposCambiados(conPuntos, jugador), ['puntos']);
  assert.deepEqual(camposCambiados(conPuntos, conAsistencias), ['puntos', 'asistencias']);
});

test('Objetos de estadísticas distintos con los mismos valores no generan avisos', () => {
  const estadisticas = { puntos: 30.1, rebotes: 5.4, asistencias: 6.7 };
  const antes = { ...jugador, estadisticas };
  const despues = { ...jugador, estadisticas: { ...estadisticas } };

  assert.notEqual(antes.estadisticas, despues.estadisticas);
  assert.equal(mensajeEdicion('1', antes, despues), null);
});

test('Cambios en fechas y metadatos internos no generan avisos', () => {
  const antes = { ...jugador, creadoEn: 1, actualizadoEn: 2, revisionInterna: 3 };
  const despues = { ...jugador, creadoEn: 4, actualizadoEn: 5, revisionInterna: 6 };

  assert.equal(mensajeEdicion('1', antes, despues), null);
});
