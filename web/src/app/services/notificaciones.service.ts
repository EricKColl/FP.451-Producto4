import { DestroyRef, inject, Injectable, signal } from '@angular/core';
import { environment } from '../../environments/environment';
import { FIREBASE_APP } from '../firebase';
import { AvisosService } from './avisos.service';
import { DispositivosService } from './dispositivos.service';

export type EstadoNotificaciones =
  'comprobando' | 'no-disponible' | 'desactivadas' | 'activando' | 'activadas' | 'bloqueadas';

@Injectable({ providedIn: 'root' })
export class NotificacionesService {
  private readonly app = inject(FIREBASE_APP);
  private readonly avisos = inject(AvisosService);
  private readonly dispositivos = inject(DispositivosService);
  private readonly destruccion = inject(DestroyRef);
  private readonly estadoActual = signal<EstadoNotificaciones>('comprobando');
  private sdk?: typeof import('firebase/messaging');

  readonly estado = this.estadoActual.asReadonly();

  constructor() {
    void this.comprobar();
  }

  async activar(): Promise<void> {
    const sdk = this.sdk;
    if (!sdk || this.estado() === 'activando' || this.estado() === 'activadas') return;

    this.estadoActual.set('activando');
    try {
      // La petición debe comenzar al pulsar el botón, antes de esperar a la red.
      const permiso =
        Notification.permission === 'default'
          ? await Notification.requestPermission()
          : Notification.permission;
      if (permiso !== 'granted') {
        this.aplicarPermiso(permiso);
        if (permiso === 'denied') {
          this.avisos.error(
            'Las notificaciones están bloqueadas. Puedes permitirlas en la configuración del sitio.',
          );
        }
        return;
      }

      // El ámbito propio permite que Angular siga controlando la PWA con ngsw-worker.js.
      const registro = await navigator.serviceWorker.register('firebase-messaging-sw.js', {
        scope: 'firebase-cloud-messaging-push-scope',
      });
      await esperarServiceWorker(registro);

      const token = await sdk.getToken(sdk.getMessaging(this.app), {
        vapidKey: environment.vapidKey,
        serviceWorkerRegistration: registro,
      });
      await this.dispositivos.registrar(token);

      if (Notification.permission === 'granted') {
        this.estadoActual.set('activadas');
      } else {
        this.aplicarPermiso(Notification.permission);
      }
    } catch (error) {
      this.aplicarPermiso(Notification.permission);
      console.error('Error al registrar las notificaciones web', error);
      this.avisos.error('No se han podido activar las notificaciones. Inténtalo de nuevo.');
    }
  }

  private async comprobar(): Promise<void> {
    try {
      if (!globalThis.isSecureContext || !('Notification' in globalThis)) {
        this.estadoActual.set('no-disponible');
        return;
      }

      const sdk = await import('firebase/messaging');
      if (!(await sdk.isSupported())) {
        this.estadoActual.set('no-disponible');
        return;
      }

      this.sdk = sdk;
      this.sincronizarPermiso();

      // Chrome también permite cambiar el permiso desde los ajustes del sitio.
      const permiso = await navigator.permissions?.query({ name: 'notifications' });
      if (permiso && !this.destruccion.destroyed) {
        const cambio = () => this.sincronizarPermiso();
        permiso.addEventListener('change', cambio);
        this.destruccion.onDestroy(() => permiso.removeEventListener('change', cambio));
      }
    } catch {
      // El observador de cambios es opcional; la activación ya funciona si el SDK está disponible.
      if (!this.sdk) this.estadoActual.set('no-disponible');
    }
  }

  private sincronizarPermiso(): void {
    if (this.estado() === 'activando') return;

    const permiso = Notification.permission;
    if (permiso === 'granted') {
      void this.activar();
    } else {
      this.aplicarPermiso(permiso);
    }
  }

  private aplicarPermiso(permiso: NotificationPermission): void {
    this.estadoActual.set(permiso === 'denied' ? 'bloqueadas' : 'desactivadas');
  }
}

// Un registro nuevo puede estar aún instalándose. FCM necesita que ya esté activo.
function esperarServiceWorker(registro: ServiceWorkerRegistration): Promise<void> {
  if (registro.active?.state === 'activated') return Promise.resolve();

  const trabajador = registro.installing ?? registro.waiting ?? registro.active;
  if (!trabajador) return Promise.reject(new Error('El service worker no se pudo instalar.'));

  return new Promise((resolver, rechazar) => {
    const tiempo = setTimeout(
      () => terminar(new Error('El service worker no se activó a tiempo.')),
      10000,
    );

    function terminar(error?: Error): void {
      clearTimeout(tiempo);
      trabajador?.removeEventListener('statechange', comprobar);
      if (error) rechazar(error);
      else resolver();
    }

    function comprobar(): void {
      if (registro.active?.state === 'activated') terminar();
      else if (trabajador?.state === 'redundant') {
        terminar(new Error('El navegador descartó el service worker.'));
      }
    }

    trabajador.addEventListener('statechange', comprobar);
    comprobar();
  });
}
