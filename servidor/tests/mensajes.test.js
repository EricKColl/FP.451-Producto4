import assert from 'node:assert/strict';
import { test } from 'node:test';
import { camposCambiados, enumerar, mensajeAlta, mensajeEdicion } from '../src/mensajes.js';

const curry = {
  nombre: 'Stephen',
  apellidos: 'Curry',
  dorsal: 30,
  posicion: 'Base',
  edad: 28,
  altura: 1.88,
  peso: 84,
  nacionalidad: 'Estados Unidos',
  foto: 'assets/fotos/curry.jpg',
  video: 'assets/videos/curry.mp4',
  descripcion: 'Base especialista en triples.',
  estadisticas: { puntos: 30.1, rebotes: 5.4, asistencias: 6.7 },
  actualizadoEn: 1,
};

test('Alta: título, texto con nombre, posición y dorsal, y datos para abrir la ficha', () => {
  assert.deepEqual(mensajeAlta('1', curry), {
    titulo: 'Nuevo jugador en la plantilla',
    texto: 'Stephen Curry · Base · dorsal 30',
    datos: { tipo: 'alta', jugadorId: '1' },
  });
});

test('Edición de un campo: lo nombra', () => {
  const mensaje = mensajeEdicion('1', curry, { ...curry, dorsal: 31 });
  assert.equal(mensaje.titulo, 'Jugador actualizado');
  assert.equal(mensaje.texto, 'Stephen Curry: dorsal');
  assert.deepEqual(mensaje.datos, { tipo: 'edicion', jugadorId: '1' });
});

test('Edición de varios campos y estadísticas: los enumera', () => {
  const despues = {
    ...curry,
    dorsal: 31,
    peso: 85,
    estadisticas: { ...curry.estadisticas, puntos: 31 },
  };
  assert.equal(mensajeEdicion('1', curry, despues).texto, 'Stephen Curry: dorsal, peso y puntos');
});

test('Cambio solo de la fecha de modificación: no se notifica', () => {
  assert.equal(mensajeEdicion('1', curry, { ...curry, actualizadoEn: 2 }), null);
});

test('El nombre que se muestra es el nuevo si cambia', () => {
  assert.equal(
    mensajeEdicion('1', curry, { ...curry, nombre: 'Steph' }).texto,
    'Steph Curry: nombre',
  );
});

test('Nombres de los campos en castellano', () => {
  const despues = { ...curry, posicion: 'Escolta', video: 'otro.mp4', descripcion: 'Otro texto' };
  assert.deepEqual(camposCambiados(curry, despues), ['posición', 'vídeo', 'perfil']);
});

test('enumerar: una, dos y tres palabras', () => {
  assert.equal(enumerar(['dorsal']), 'dorsal');
  assert.equal(enumerar(['dorsal', 'edad']), 'dorsal y edad');
  assert.equal(enumerar(['dorsal', 'edad', 'peso']), 'dorsal, edad y peso');
});
