import { registerRootComponent } from 'expo';

// Notificaciones que llegan con la aplicación en segundo plano o cerrada: su manejador tiene que
// registrarse aquí, antes de arrancar React (Producto 4)
import './src/notificaciones/segundoPlano';

import App from './App';

// registerRootComponent calls AppRegistry.registerComponent('main', () => App);
// It also ensures that whether you load the app in Expo Go or in a native build,
// the environment is set up appropriately
registerRootComponent(App);
