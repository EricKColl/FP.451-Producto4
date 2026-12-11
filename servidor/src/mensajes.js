// Textos de las notificaciones (Producto 4, P4.5). Funciones puras, sin Firebase: se prueban con
// «npm test» (carpeta tests/).

// Nombre de cada campo en el texto de la notificación
const CAMPOS = {
  nombre: 'nombre',
  apellidos: 'apellidos',
  dorsal: 'dorsal',
  posicion: 'posición',
  edad: 'edad',
  altura: 'altura',
  peso: 'peso',
  nacionalidad: 'nacionalidad',
  foto: 'foto',
  video: 'vídeo',
  descripcion: 'perfil',
};
const ESTADISTICAS = ['puntos', 'rebotes', 'asistencias'];
const nombreDe = (jugador) => `${jugador.nombre} ${jugador.apellidos}`;

// «dorsal», «dorsal y edad», «dorsal, edad y peso»
export function enumerar(palabras) {
  if (palabras.length < 2) return palabras.join('');
  return `${palabras.slice(0, -1).join(', ')} y ${palabras.at(-1)}`;
}

// Compara los datos visibles del jugador y omite las fechas internas de Firestore.
export function camposCambiados(antes = {}, despues = {}) {
  const campos = Object.keys(CAMPOS).filter((campo) => antes[campo] !== despues[campo]);
  const estadisticas = ESTADISTICAS.filter(
    (campo) => antes.estadisticas?.[campo] !== despues.estadisticas?.[campo],
  );
  return [...campos.map((campo) => CAMPOS[campo]), ...estadisticas];
}

// Alta (onCreate): «Nuevo jugador en la plantilla» · «Hugo Serra · Alero · dorsal 21»
export function mensajeAlta(id, jugador) {
  return {
    titulo: 'Nuevo jugador en la plantilla',
    texto: `${nombreDe(jugador)} · ${jugador.posicion} · dorsal ${jugador.dorsal}`,
    datos: { tipo: 'alta', jugadorId: id },
  };
}

// Modificación (onUpdate): «Jugador actualizado» · «Stephen Curry: dorsal y puntos».
// Devuelve null si no ha cambiado ningún dato visible (por ejemplo, solo la fecha).
export function mensajeEdicion(id, antes, despues) {
  const cambios = camposCambiados(antes, despues);
  if (cambios.length === 0) return null;

  return {
    titulo: 'Jugador actualizado',
    texto: `${nombreDe(despues)}: ${enumerar(cambios)}`,
    datos: { tipo: 'edicion', jugadorId: id },
  };
}
