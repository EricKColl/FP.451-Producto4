import { Ionicons } from '@expo/vector-icons';
import { useEffect } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Notificacion } from '../notificaciones/tipos';
import { colores, fuentes, medidas } from '../tema/tema';

interface Props {
  notificacion: Notificacion;
  alVerFicha: (jugadorId: string) => void;
  alCerrar: () => void;
}

// Aviso que aparece arriba cuando llega una notificación con la aplicación abierta (Android no
// la muestra en la barra en ese caso). Se cierra solo a los 8 segundos.
export function AvisoNotificacion({ notificacion, alVerFicha, alCerrar }: Props) {
  const margen = useSafeAreaInsets();
  const jugadorId = notificacion.jugadorId;

  useEffect(() => {
    const temporizador = setTimeout(alCerrar, 8000);
    return () => clearTimeout(temporizador);
  }, [notificacion, alCerrar]);

  return (
    <View
      style={[estilos.aviso, { top: margen.top + 8 }]}
      accessibilityRole="alert"
      accessibilityLiveRegion="polite"
      testID="aviso-notificacion"
    >
      <Ionicons name="notifications" size={22} color={colores.naranja} />
      <View style={estilos.textos}>
        <Text style={estilos.titulo} numberOfLines={1}>
          {notificacion.titulo}
        </Text>
        <Text style={estilos.texto} numberOfLines={2}>
          {notificacion.texto}
        </Text>
      </View>
      {jugadorId ? (
        <Pressable
          onPress={() => alVerFicha(jugadorId)}
          style={estilos.boton}
          accessibilityRole="button"
          accessibilityLabel={`Ver la ficha. ${notificacion.texto}`}
        >
          <Text style={estilos.botonTexto}>Ver ficha</Text>
        </Pressable>
      ) : null}
      <Pressable
        onPress={alCerrar}
        style={estilos.cerrar}
        accessibilityRole="button"
        accessibilityLabel="Cerrar el aviso"
      >
        <Ionicons name="close" size={20} color={colores.texto2} />
      </Pressable>
    </View>
  );
}

const estilos = StyleSheet.create({
  aviso: {
    position: 'absolute',
    left: medidas.hueco,
    right: medidas.hueco,
    zIndex: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 12,
    borderRadius: medidas.radio,
    borderWidth: 1,
    borderColor: colores.naranja,
    backgroundColor: colores.vidrioFuerte,
    elevation: 8,
  },
  textos: { flex: 1 },
  titulo: { fontFamily: fuentes.tituloMedio, fontSize: 15, color: colores.texto },
  texto: { fontFamily: fuentes.texto, fontSize: 13, color: colores.texto2, marginTop: 2 },
  boton: {
    minHeight: medidas.toque,
    justifyContent: 'center',
    paddingHorizontal: 12,
    borderRadius: medidas.radioS,
    backgroundColor: colores.naranjaTenue,
  },
  botonTexto: { fontFamily: fuentes.textoFuerte, fontSize: 13, color: colores.naranja },
  cerrar: {
    width: medidas.toque,
    height: medidas.toque,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
