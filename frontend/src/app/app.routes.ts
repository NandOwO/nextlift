import { Routes } from '@angular/router';
import { authGuard, guestGuard } from './core/guards/auth.guard';

/**
 * Todas las rutas se cargan bajo demanda.
 *
 * Antes, 9 de 13 se importaban directamente en este archivo, así que el paquete
 * inicial arrastraba el editor de rutinas, el perfil, el historial y sus
 * dependencias (Chart.js incluido) antes de pintar la pantalla de bienvenida.
 *
 * `data` lleva:
 *   - titulo / descripcion: los aplica MetaService en cada navegación.
 *   - noIndexar: pantallas privadas, fuera de los buscadores.
 *   - chrome: si se muestra la barra de navegación inferior. Es la única
 *     fuente de verdad; antes lo decidían App y BottomNav por separado, con
 *     dos listas de rutas que ya no coincidían.
 */
export const routes: Routes = [
  {
    path: '',
    canActivate: [guestGuard],
    loadComponent: () => import('./features/home/home').then(m => m.Home),
    data: {
      titulo: 'Entrena con constancia',
      descripcion: 'Crea rutinas de gimnasio a tu medida, registra cada serie y mira tu progreso real. Gratis y sin anuncios.',
      chrome: false
    }
  },

  // --- Acceso ---
  {
    path: 'login',
    canActivate: [guestGuard],
    loadComponent: () => import('./features/auth/login/login').then(m => m.Login),
    data: {
      titulo: 'Iniciar sesión',
      descripcion: 'Entra en tu cuenta de NexLift y sigue donde lo dejaste.',
      chrome: false
    }
  },
  {
    path: 'registro',
    canActivate: [guestGuard],
    loadComponent: () => import('./features/auth/register/register').then(m => m.Register),
    data: {
      titulo: 'Crear cuenta',
      descripcion: 'Crea tu cuenta gratuita de NexLift y genera tu primera rutina en dos minutos.',
      chrome: false
    }
  },
  {
    path: 'gracias',
    canActivate: [authGuard],
    loadComponent: () => import('./features/auth/thanks/thanks').then(m => m.Thanks),
    data: {
      titulo: 'Cuenta creada',
      descripcion: 'Tu cuenta de NexLift ya está lista.',
      noIndexar: true,
      chrome: false
    }
  },
  {
    path: 'onboarding',
    canActivate: [authGuard],
    loadComponent: () => import('./features/onboarding/onboarding').then(m => m.Onboarding),
    data: {
      titulo: 'Configura tu entrenamiento',
      descripcion: 'Cuéntanos cómo entrenas y generamos tu rutina.',
      noIndexar: true,
      chrome: false
    }
  },

  // --- Aplicación ---
  {
    path: 'dashboard',
    canActivate: [authGuard],
    loadComponent: () => import('./features/dashboard/dashboard').then(m => m.Dashboard),
    data: { titulo: 'Tu semana', descripcion: 'Resumen de tu entrenamiento.', noIndexar: true, chrome: true }
  },
  {
    path: 'rutinas',
    canActivate: [authGuard],
    loadComponent: () => import('./features/routines/routines-list/routines-list').then(m => m.RoutinesList),
    data: { titulo: 'Mis rutinas', descripcion: 'Tus rutinas de entrenamiento.', noIndexar: true, chrome: true }
  },
  {
    path: 'rutinas/share',
    canActivate: [authGuard],
    loadComponent: () => import('./features/routines/routine-share/routine-share').then(m => m.RoutineShare),
    data: { titulo: 'Compartir rutina', descripcion: 'Comparte tu rutina.', noIndexar: true, chrome: true }
  },
  {
    path: 'rutinas/:id/editar',
    canActivate: [authGuard],
    loadComponent: () => import('./features/routines/routine-editor/routine-editor').then(m => m.RoutineEditor),
    data: { titulo: 'Editar rutina', descripcion: 'Edita los días y ejercicios de tu rutina.', noIndexar: true, chrome: false }
  },
  {
    path: 'progreso',
    canActivate: [authGuard],
    loadComponent: () => import('./features/history/history').then(m => m.History),
    data: { titulo: 'Tu progreso', descripcion: 'Historial de entrenamientos y evolución.', noIndexar: true, chrome: true }
  },
  {
    path: 'ejercicio/:exerciseId',
    canActivate: [authGuard],
    loadComponent: () => import('./features/history/exercise-history/exercise-history').then(m => m.ExerciseHistoryScreen),
    data: { titulo: 'Progresión del ejercicio', descripcion: 'Tu evolución en este ejercicio.', noIndexar: true, chrome: false }
  },
  {
    path: 'perfil',
    canActivate: [authGuard],
    loadComponent: () => import('./features/profile/profile').then(m => m.Profile),
    data: { titulo: 'Tu perfil', descripcion: 'Tus datos y medidas.', noIndexar: true, chrome: true }
  },

  {
    path: 'ajustes',
    canActivate: [authGuard],
    loadComponent: () => import('./features/settings/settings').then(m => m.Settings),
    data: { titulo: 'Ajustes', descripcion: 'Cómo se comporta la app durante el entrenamiento.', noIndexar: true, chrome: true }
  },

  // --- Entrenamiento en curso: sin barra de navegación, para no salirse sin querer ---
  {
    path: 'workout/:routineDayId',
    canActivate: [authGuard],
    loadComponent: () => import('./features/workout/workout-active/workout-active').then(m => m.WorkoutActiveComponent),
    data: { titulo: 'Entrenando', descripcion: 'Sesión de entrenamiento en curso.', noIndexar: true, chrome: false }
  },
  {
    path: 'workout-summary/:sessionId',
    canActivate: [authGuard],
    loadComponent: () => import('./features/workout/workout-summary/workout-summary').then(m => m.WorkoutSummaryComponent),
    data: { titulo: 'Resumen del entrenamiento', descripcion: 'Cómo ha ido tu sesión.', noIndexar: true, chrome: false }
  },

  // --- Rutina compartida: pública, se accede con el enlace ---
  {
    path: 'share/:token',
    loadComponent: () => import('./features/routines/routine-share/routine-share').then(m => m.RoutineShare),
    data: {
      titulo: 'Rutina compartida',
      descripcion: 'Alguien ha compartido contigo una rutina de entrenamiento en NexLift.',
      chrome: false
    }
  },

  // --- Legales y contacto ---
  {
    path: 'privacidad',
    loadComponent: () => import('./features/legal/privacy').then(m => m.Privacy),
    data: {
      titulo: 'Política de privacidad',
      descripcion: 'Qué datos guarda NexLift, para qué los usa y cómo ejercer tus derechos.',
      chrome: false
    }
  },
  {
    path: 'terminos',
    loadComponent: () => import('./features/legal/terms').then(m => m.Terms),
    data: {
      titulo: 'Términos y condiciones',
      descripcion: 'Condiciones de uso del servicio NexLift.',
      chrome: false
    }
  },
  {
    path: 'contacto',
    loadComponent: () => import('./features/legal/contact').then(m => m.Contact),
    data: {
      titulo: 'Contacto',
      descripcion: 'Cómo ponerte en contacto con el equipo de NexLift.',
      chrome: false
    }
  },

  // --- 404: tiene que ir la última, captura todo lo demás ---
  {
    path: '**',
    loadComponent: () => import('./features/errors/not-found/not-found').then(m => m.NotFound),
    data: {
      titulo: 'Página no encontrada',
      descripcion: 'La página que buscas no existe o ha cambiado de dirección.',
      noIndexar: true,
      chrome: false
    }
  }
];
