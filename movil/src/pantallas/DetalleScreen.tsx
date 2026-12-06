import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { EstadoPantalla } from '../componentes/comunes/EstadoPantalla';
import { Fondo } from '../componentes/comunes/Fondo';
import { VisorFoto } from '../componentes/VisorFoto';
import { useJugador } from '../hooks/useJugadores';
import { PropsPantalla } from '../navegacion/tipos';
import { miniatura } from '../servicios/medios';
import { colores, colorPosicion, fuentes, medidas } from '../tema/tema';

// Escala de las barras de estadísticas (el valor máximo llena la barra)
const MAXIMOS = { puntos: 40, rebotes: 15, asistencias: 12 };
// Decimales con coma, como se escriben en español (1,88 m · 30,1)
const decimal = (n: number, d = 2) => n.toFixed(d).replace('.', ',');

// VENTANA DETALLE · Marc Pérez (P3.4): la ficha con todos los datos del jugador en Firebase y la
// foto con zoom (VisorFoto). Lee el jugador en tiempo real con useJugador(id): si alguien lo edita
// en la web, la ficha cambia sola; si lo borra, aparece el aviso con «Volver al listado».
export function DetalleScreen({ route, navigation }: PropsPantalla<'Detalle'>) {
  const { id } = route.params;
  const { datos: jugador, cargando, error } = useJugador(id);
  const [visor, setVisor] = useState(false);
  // Si la foto no se puede descargar, se muestra el icono de una persona (y no se ofrece ampliarla)
  const [fotoFallida, setFotoFallida] = useState<string | null>(null);

  useEffect(() => {
    if (jugador)
      navigation.setOptions({
        title: `${jugador.nombre} ${jugador.apellidos}`,
      });
  }, [jugador, navigation]);

  if (cargando)
    return (
      <Fondo>
        <EstadoPantalla tipo="cargando" texto="Cargando la ficha…" />
      </Fondo>
    );
  if (error)
    return (
      <Fondo>
        <EstadoPantalla
          tipo="error"
          texto="No se ha podido leer la ficha. Comprueba la conexión a internet."
        />
      </Fondo>
    );
  if (!jugador)
    return (
      <Fondo>
        <EstadoPantalla
          tipo="vacio"
          texto="Este jugador ya no está en la plantilla."
          accion={{
            texto: 'Volver al listado',
            alPulsar: () => navigation.popTo('Inicio'),
          }}
        />
      </Fondo>
    );

  const color = colorPosicion[jugador.posicion] ?? colores.cian;
  const nombreCompleto = `${jugador.nombre} ${jugador.apellidos}`;
  const hayFoto = !!jugador.foto && fotoFallida !== jugador.foto;

  const datos: [string, string, keyof typeof Ionicons.glyphMap][] = [
    ['Edad', `${jugador.edad} años`, 'calendar-outline'],
    ['Altura', `${decimal(jugador.altura)} m`, 'resize-outline'],
    ['Peso', `${jugador.peso} kg`, 'barbell-outline'],
    ['Nacionalidad', jugador.nacionalidad, 'flag-outline'],
  ];

  return (
    <Fondo>
      <ScrollView contentContainerStyle={estilos.contenido} testID="ficha">
        <Pressable
          onPress={() => hayFoto && setVisor(true)}
          disabled={!hayFoto}
          style={estilos.marcoFoto}
          accessibilityRole={hayFoto ? 'imagebutton' : 'image'}
          accessibilityLabel={
            hayFoto
              ? `Foto de ${nombreCompleto}. Toca para ampliarla`
              : `${nombreCompleto}, sin foto`
          }
          testID="ficha-foto"
        >
          {hayFoto ? (
            <Image
              source={miniatura(jugador.foto, 900, 0)}
              style={StyleSheet.absoluteFill}
              contentFit="cover"
              contentPosition="top"
              transition={250}
              recyclingKey={jugador.foto}
              onError={() => setFotoFallida(jugador.foto)}
            />
          ) : (
            <Ionicons name="person" size={96} color={colores.texto3} style={estilos.sinFoto} />
          )}
          <LinearGradient colors={['transparent', colores.fondo0]} style={estilos.degradado} />
          {hayFoto ? (
            <View style={estilos.lupa}>
              <Ionicons name="expand-outline" size={16} color={colores.texto} />
              <Text style={estilos.textoLupa}>Ampliar</Text>
            </View>
          ) : null}
          <Text style={[estilos.dorsalFoto, { color }]}>{jugador.dorsal}</Text>
        </Pressable>

        <View style={estilos.bloqueNombre}>
          <Text style={[estilos.posicion, { color }]}>
            {jugador.posicion.toUpperCase()} · #{jugador.dorsal}
          </Text>
          <Text style={estilos.nombre}>{jugador.nombre}</Text>
          <Text style={estilos.apellidos}>{jugador.apellidos}</Text>
        </View>

        <View style={estilos.panel}>
          <Text style={estilos.tituloPanel}>Estadísticas por partido</Text>
          {(['puntos', 'rebotes', 'asistencias'] as const).map((clave) => {
            const valor = jugador.estadisticas[clave];
            return (
              <View key={clave} style={estilos.estadistica}>
                <Text style={estilos.etiqueta}>{clave[0].toUpperCase() + clave.slice(1)}</Text>
                <View style={estilos.barra}>
                  <View
                    style={[
                      estilos.relleno,
                      {
                        width: `${Math.min(100, (valor / MAXIMOS[clave]) * 100)}%`,
                        backgroundColor: color,
                      },
                    ]}
                  />
                </View>
                <Text style={estilos.valor}>{decimal(valor, 1)}</Text>
              </View>
            );
          })}
        </View>
        <View style={estilos.rejilla}>
          {datos.map(([etiqueta, valor, icono]) => (
            <View key={etiqueta} style={estilos.dato}>
              <Ionicons name={icono} size={18} color={colores.cian} />
              <Text style={estilos.etiqueta}>{etiqueta}</Text>
              <Text style={estilos.valorDato}>{valor}</Text>
            </View>
          ))}
        </View>

        {jugador.descripcion ? (
          <View style={estilos.panel}>
            <Text style={estilos.tituloPanel}>Perfil</Text>
            <Text style={estilos.descripcion}>{jugador.descripcion}</Text>
          </View>
        ) : null}

        {jugador.video ? (
          <Pressable
            onPress={() => navigation.navigate('Multimedia', { id: jugador.id })}
            style={({ pressed }) => [estilos.botonVideo, pressed && { opacity: 0.8 }]}
            accessibilityRole="button"
            accessibilityLabel={`Ver el vídeo de ${nombreCompleto}`}
            testID="ficha-ver-video"
          >
            <Ionicons name="play-circle" size={26} color={colores.fondo0} />
            <Text style={estilos.textoBotonVideo}>Ver vídeo</Text>
          </Pressable>
        ) : null}
      </ScrollView>
      <VisorFoto
        visible={visor && hayFoto}
        url={jugador.foto}
        titulo={nombreCompleto}
        alCerrar={() => setVisor(false)}
      />
    </Fondo>
  );
}

const estilos = StyleSheet.create({
  contenido: { paddingBottom: 32 },
  marcoFoto: { height: 380, backgroundColor: colores.fondo2, overflow: 'hidden' },
  sinFoto: { alignSelf: 'center', marginTop: 120 },
  degradado: { position: 'absolute', left: 0, right: 0, bottom: 0, height: 160 },
  lupa: {
    position: 'absolute',
    top: 14,
    right: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: colores.vidrioFuerte,
    borderWidth: 1,
    borderColor: colores.lineaFuerte,
  },
  textoLupa: { color: colores.texto, fontFamily: fuentes.textoMedio, fontSize: 12 },
  dorsalFoto: {
    position: 'absolute',
    right: 16,
    bottom: 4,
    fontFamily: fuentes.titulo,
    fontSize: 84,
    opacity: 0.85,
  },
  bloqueNombre: { paddingHorizontal: medidas.hueco, marginTop: -40, gap: 2 },
  posicion: { fontFamily: fuentes.datos, fontSize: 12, letterSpacing: 2 },
  nombre: { color: colores.texto2, fontFamily: fuentes.tituloMedio, fontSize: 22 },
  apellidos: { color: colores.texto, fontFamily: fuentes.titulo, fontSize: 34, lineHeight: 38 },
  panel: {
    marginHorizontal: medidas.hueco,
    marginTop: 16,
    padding: 16,
    gap: 12,
    borderRadius: medidas.radio,
    borderWidth: 1,
    borderColor: colores.linea,
    backgroundColor: colores.vidrio,
  },
  tituloPanel: {
    color: colores.cian,
    fontFamily: fuentes.tituloMedio,
    fontSize: 15,
    letterSpacing: 0.5,
  },
  estadistica: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  etiqueta: { width: 92, color: colores.texto2, fontFamily: fuentes.texto, fontSize: 13 },
  barra: {
    flex: 1,
    height: 8,
    borderRadius: 4,
    backgroundColor: colores.fondo2,
    overflow: 'hidden',
  },
  relleno: { height: '100%', borderRadius: 4 },
  valor: {
    width: 44,
    textAlign: 'right',
    color: colores.texto,
    fontFamily: fuentes.datos,
    fontSize: 15,
  },
  rejilla: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginHorizontal: medidas.hueco,
    marginTop: 16,
  },
  dato: {
    flexGrow: 1,
    flexBasis: '45%',
    padding: 14,
    gap: 4,
    borderRadius: medidas.radioS,
    borderWidth: 1,
    borderColor: colores.linea,
    backgroundColor: colores.vidrio,
  },
  valorDato: { color: colores.texto, fontFamily: fuentes.tituloMedio, fontSize: 18 },
  descripcion: { color: colores.texto2, fontFamily: fuentes.texto, fontSize: 15, lineHeight: 23 },
  botonVideo: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    minHeight: 52,
    marginHorizontal: medidas.hueco,
    marginTop: 20,
    borderRadius: 999,
    backgroundColor: colores.naranja,
  },
  textoBotonVideo: { color: colores.fondo0, fontFamily: fuentes.titulo, fontSize: 17 },
});
