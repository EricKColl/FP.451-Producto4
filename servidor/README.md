# Servicio de notificaciones · EQUIPO BASKET

Servicio de Node.js que sustituye a las Cloud Functions del enunciado: escucha la colección `jugadores` de Cloud Firestore y, cuando se da de alta o se modifica un jugador, envía una notificación push con Firebase Cloud Messaging a todos los dispositivos registrados en la colección `dispositivos` (navegadores con la web Angular y móviles Android con la app de React Native).

Cloud Functions exige el plan de pago Blaze, que la UOC no ofrece. Con la aprobación del consultor, este servicio usa el SDK de administración de Firebase (`firebase-admin`) y funciona en el plan gratuito Spark.

## Puesta en marcha

1. Node.js 20 o superior.
2. La clave privada de la cuenta de servicio del proyecto, guardada como `servidor/clave-servicio.json` (consola de Firebase → Configuración del proyecto → Cuentas de servicio → Generar nueva clave privada). **Da acceso total al proyecto: no se sube al repositorio (está en el `.gitignore`) ni se comparte en público.** Para usar otra ruta: variable `CLAVE_SERVICIO`.
3. Desde la carpeta `servidor`:

```bash
npm install
npm run prueba        # envía una notificación de prueba a todos los dispositivos registrados
npm run prueba -- 3   # lo mismo, y al tocarla se abre la ficha del jugador 3 (Kobe Bryant)
npm start             # deja el servicio escuchando la plantilla (Ctrl+C para pararlo)
```

Variable opcional `URL_WEB`: dirección `https` de la aplicación web que se abre al tocar la notificación en el navegador.

## Archivos

| Archivo | Para qué sirve |
| --- | --- |
| `src/firebase.js` | Conexión con Firebase con la cuenta de servicio: Firestore y Cloud Messaging |
| `src/notificaciones.js` | `enviarATodos()`: envío a todos los dispositivos y limpieza de tokens caducados |
| `src/eventos.js` | Escucha de la colección `jugadores`: alta y modificación (equivalente a `onCreate`/`onUpdate`) |
| `src/index.js` | Arranque del servicio (`npm start`) |
| `src/prueba.js` | Notificación de prueba (`npm run prueba`) |
