import { DestroyRef, inject, Injectable, signal } from '@angular/core';
import type { MessagePayload } from 'firebase/messaging';
import { environment } from '../../environments/environment';
import { FIREBASE_APP } from '../firebase';
import { AvisosService } from './avisos.service';
import { DispositivosService } from './dispositivos.service';
import { confirmadaATiempo } from './jugadores.service';

const RUTA_WORKER = 'firebase-messaging-sw.js';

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
  private dejarDeEscuchar?: () => void;

  readonly estado = this.estadoActual.asReadonly();
  readonly jugadorPedido = signal<string | null>(null);

  constructor() {
    this.destruccion.onDestroy(() => this.dejarDeEscuchar?.());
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
      const registro = await navigator.serviceWorker.register(RUTA_WORKER, {
        scope: 'firebase-cloud-messaging-push-scope',
      });
      await esperarServiceWorker(registro);

      const mensajeria = sdk.getMessaging(this.app);
      const token = await sdk.getToken(mensajeria, {
        vapidKey: environment.vapidKey,
        serviceWorkerRegistration: registro,
      });
      if (this.destruccion.destroyed) return;
      this.dejarDeEscuchar ??= sdk.onMessage(mensajeria, (mensaje) =>
        this.alRecibirMensaje(mensaje),
      );
      const confirmado = await confirmadaATiempo(this.dispositivos.registrar(token));

      const permisoActual = Notification.permission;
      if (confirmado && permisoActual === 'granted') {
        this.estadoActual.set('activadas');
      } else {
        this.aplicarPermiso(permisoActual);
        if (!confirmado && permisoActual === 'granted') {
          this.avisos.info(
            'El registro de avisos sigue pendiente. Puedes reintentarlo cuando vuelva la conexión.',
          );
        }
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

      const trabajadores = navigator.serviceWorker;
      if (trabajadores) {
        trabajadores.addEventListener('message', this.alPulsarNotificacion);
        this.destruccion.onDestroy(() =>
          trabajadores.removeEventListener('message', this.alPulsarNotificacion),
        );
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
    if (permiso !== 'granted') {
      this.dejarDeEscuchar?.();
      this.dejarDeEscuchar = undefined;
    }
    this.estadoActual.set(permiso === 'denied' ? 'bloqueadas' : 'desactivadas');
  }

  private alRecibirMensaje(mensaje: MessagePayload): void {
    if (document.hidden || Notification.permission !== 'granted') return;

    const titulo = mensaje.notification?.title ?? 'EQUIPO BASKET';
    const cuerpo = mensaje.notification?.body;
    const jugadorId = mensaje.data?.['jugadorId'];
    this.avisos.info(cuerpo ? [titulo, cuerpo].join(' · ') : titulo, {
      duracion: 9000,
      accion: jugadorId
        ? {
            texto: 'Ver ficha',
            icono: 'bi-person-vcard',
            ejecutar: () => this.jugadorPedido.set(jugadorId),
          }
        : undefined,
    });
  }

  private readonly alPulsarNotificacion = (evento: MessageEvent): void => {
    const datos = evento.data;
    if (
      evento.source instanceof ServiceWorker &&
      evento.source.scriptURL === new URL(RUTA_WORKER, document.baseURI).href &&
      datos?.tipo === 'abrir-jugador' &&
      typeof datos.jugadorId === 'string' &&
      datos.jugadorId
    ) {
      this.jugadorPedido.set(datos.jugadorId);
    }
  };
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
