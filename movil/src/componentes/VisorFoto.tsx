import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { useRef, useState } from 'react';
import {
  Animated,
  GestureResponderEvent,
  Modal,
  PanResponder,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colores, fuentes, medidas } from '../tema/tema';

const MIN = 1;
const MAX = 4;
const limitar = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));
// El «driver nativo» de las animaciones solo existe en Android e iOS (en la web avisa en la consola)
const NATIVO = Platform.OS !== 'web';

// Distancia entre los dos dedos de un pellizco
function distancia(e: GestureResponderEvent): number {
  const [a, b] = e.nativeEvent.touches;
  return Math.hypot(a.pageX - b.pageX, a.pageY - b.pageY);
}

interface Props {
  visible: boolean;
  url: string;
  titulo: string;
  alCerrar: () => void;
}

// Foto a pantalla completa con zoom (extra de la rúbrica: «la imagen se puede hacer click para
// verla con más zoom»). Se amplía con dos dedos (pellizco), con doble toque o con los botones
// + y −, y con la foto ampliada se desplaza arrastrando con un dedo.
// Solo usa piezas de React Native (Modal, Animated y PanResponder): no hace falta instalar nada.
export function VisorFoto({ visible, url, titulo, alCerrar }: Props) {
  const margen = useSafeAreaInsets();
  const [escalaTexto, setEscalaTexto] = useState(1);
  const escala = useRef(new Animated.Value(1)).current;
  const x = useRef(new Animated.Value(0)).current;
  const y = useRef(new Animated.Value(0)).current;
  // Valores «en reposo» del último gesto (Animated.Value no se puede leer directamente)
  const estado = useRef({
    escala: 1,
    x: 0,
    y: 0,
    distanciaInicial: 0,
    escalaInicial: 1,
    pinza: 0,
    ultimoToque: 0,
  });

  const aplicar = (nuevaEscala: number, nx: number, ny: number, animar: boolean) => {
    const s = limitar(nuevaEscala, MIN, MAX);
    // Con la foto sin ampliar no tiene sentido moverla
    const px = s === 1 ? 0 : nx;
    const py = s === 1 ? 0 : ny;
    estado.current = { ...estado.current, escala: s, x: px, y: py };
    setEscalaTexto(s);
    if (animar) {
      Animated.parallel([
        Animated.spring(escala, { toValue: s, useNativeDriver: NATIVO }),
        Animated.spring(x, { toValue: px, useNativeDriver: NATIVO }),
        Animated.spring(y, { toValue: py, useNativeDriver: NATIVO }),
      ]).start();
    } else {
      escala.setValue(s);
      x.setValue(px);
      y.setValue(py);
    }
  };

  const gestos = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      // Arreglo de Marc para Android: sin estas cuatro opciones, al poner el segundo dedo el
      // sistema se quedaba el gesto y el pellizco no llegaba al visor.
      onStartShouldSetPanResponderCapture: () => true,
      onMoveShouldSetPanResponderCapture: () => true,
      onPanResponderTerminationRequest: () => false,
      onShouldBlockNativeResponder: () => true,
      onPanResponderGrant: (e) => {
        const ahora = Date.now();
        // Doble toque: alterna entre tamaño normal y ×2,5
        if (ahora - estado.current.ultimoToque < 280) {
          aplicar(estado.current.escala > 1 ? 1 : 2.5, 0, 0, true);
          estado.current.ultimoToque = 0;
          return;
        }
        estado.current.ultimoToque = ahora;
        if (e.nativeEvent.touches.length === 2) {
          estado.current.distanciaInicial = distancia(e);
          estado.current.escalaInicial = estado.current.escala;
        }
      },
      onPanResponderMove: (e, g) => {
        if (e.nativeEvent.touches.length === 2) {
          // Pellizco: la escala sigue a la distancia entre los dedos
          if (!estado.current.distanciaInicial) {
            estado.current.distanciaInicial = distancia(e);
            estado.current.escalaInicial = estado.current.escala;
          }
          const s = limitar(
            (estado.current.escalaInicial * distancia(e)) / estado.current.distanciaInicial,
            MIN,
            MAX,
          );
          estado.current.pinza = s;
          escala.setValue(s);
        } else if (estado.current.escala > 1) {
          // Arrastre con un dedo: mueve la foto ampliada
          x.setValue(estado.current.x + g.dx);
          y.setValue(estado.current.y + g.dy);
        }
      },
      onPanResponderRelease: (e, g) => {
        const escalaFinal = estado.current.pinza || estado.current.escala;
        const movida = estado.current.escala > 1;
        aplicar(
          escalaFinal,
          movida ? estado.current.x + g.dx : 0,
          movida ? estado.current.y + g.dy : 0,
          false,
        );
        estado.current.distanciaInicial = 0;
        estado.current.pinza = 0;
      },
    }),
  ).current;

  const cerrar = () => {
    aplicar(1, 0, 0, false);
    alCerrar();
  };

  return (
    <Modal
      visible={visible}
      animationType="fade"
      transparent
      onRequestClose={cerrar}
      statusBarTranslucent
    >
      <View style={estilos.fondo} testID="visor-foto">
        <View style={[estilos.barra, { paddingTop: margen.top + 8 }]}>
          <Text style={estilos.titulo} numberOfLines={1}>
            {titulo}
          </Text>
          <Pressable
            onPress={cerrar}
            style={estilos.boton}
            accessibilityRole="button"
            accessibilityLabel="Cerrar la foto"
            testID="visor-cerrar"
          >
            <Ionicons name="close" size={24} color={colores.texto} />
          </Pressable>
        </View>

        <View style={estilos.zona} {...gestos.panHandlers}>
          <Animated.View
            style={[
              estilos.lienzo,
              { transform: [{ translateX: x }, { translateY: y }, { scale: escala }] },
            ]}
          >
            <Image
              source={url}
              style={estilos.foto}
              contentFit="contain"
              accessibilityLabel={titulo}
            />
          </Animated.View>
        </View>

        <View style={[estilos.controles, { paddingBottom: margen.bottom + 16 }]}>
          <Pressable
            onPress={() =>
              aplicar(estado.current.escala - 0.5, estado.current.x, estado.current.y, true)
            }
            style={estilos.boton}
            accessibilityRole="button"
            accessibilityLabel="Alejar"
            testID="visor-menos"
          >
            <Ionicons name="remove" size={24} color={colores.texto} />
          </Pressable>
          <Text style={estilos.nivel} testID="visor-nivel">
            {`×${escalaTexto.toFixed(1).replace('.', ',')}`}
          </Text>
          <Pressable
            onPress={() =>
              aplicar(estado.current.escala + 0.5, estado.current.x, estado.current.y, true)
            }
            style={estilos.boton}
            accessibilityRole="button"
            accessibilityLabel="Acercar"
            testID="visor-mas"
          >
            <Ionicons name="add" size={24} color={colores.texto} />
          </Pressable>
          <Pressable
            onPress={() => aplicar(1, 0, 0, true)}
            style={estilos.boton}
            accessibilityRole="button"
            accessibilityLabel="Tamaño original"
            testID="visor-original"
          >
            <Ionicons name="contract-outline" size={22} color={colores.texto} />
          </Pressable>
        </View>
        {/* La ayuda solo con la foto sin ampliar: ampliada quedaría encima de la imagen */}
        {escalaTexto === 1 ? (
          <Text style={[estilos.ayuda, { bottom: margen.bottom + 80 }]}>
            Pellizca o toca dos veces para ampliar
          </Text>
        ) : null}
      </View>
    </Modal>
  );
}

const estilos = StyleSheet.create({
  fondo: { flex: 1, backgroundColor: 'rgba(3, 6, 12, 0.97)' },
  barra: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: medidas.hueco,
    paddingBottom: 8,
    zIndex: 2,
  },
  titulo: { flex: 1, color: colores.texto, fontFamily: fuentes.titulo, fontSize: 18 },
  zona: { flex: 1, overflow: 'hidden' },
  foto: { width: '100%', height: '100%' },
  boton: {
    width: medidas.toque,
    height: medidas.toque,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: medidas.toque / 2,
    borderWidth: 1,
    borderColor: colores.lineaFuerte,
    backgroundColor: colores.vidrioFuerte,
  },
  // La foto no recibe el puntero: el gesto es siempre de la zona del visor. En el navegador, si no,
  // arrastrar la imagen activa el «arrastrar y soltar» del propio navegador y la foto deja de moverse.
  lienzo: { flex: 1, pointerEvents: 'none' },
  controles: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 14,
    paddingTop: 12,
    zIndex: 2,
  },
  nivel: {
    minWidth: 56,
    textAlign: 'center',
    color: colores.cian,
    fontFamily: fuentes.datos,
    fontSize: 15,
  },
  ayuda: {
    position: 'absolute',
    alignSelf: 'center',
    color: colores.texto3,
    fontFamily: fuentes.texto,
    fontSize: 12,
  },
});
