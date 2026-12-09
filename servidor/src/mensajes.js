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

export function mensajeAlta(id, jugador) {
  return {
    titulo: 'Nuevo jugador en la plantilla',
    texto: `${nombreDe(jugador)} · ${jugador.posicion} · dorsal ${jugador.dorsal}`,
    datos: { tipo: 'alta', jugadorId: id },
  };
}

export function mensajeEdicion(id, antes, despues) {
  const cambios = camposCambiados(antes, despues);
  if (cambios.length === 0) return null;

  return {
    titulo: 'Jugador actualizado',
    texto: `${nombreDe(despues)}: ${enumerar(cambios)}`,
    datos: { tipo: 'edicion', jugadorId: id },
  };
}
