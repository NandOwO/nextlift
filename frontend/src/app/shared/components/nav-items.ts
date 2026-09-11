import { Type } from '@angular/core';
import { LucideCalendarDays, LucideDumbbell, LucideHome, LucideUser } from '@lucide/angular';

export interface NavItem {
  name: string;
  href: string;
  comp: Type<unknown>;
  /** Marca que usa la guía de la app para saber qué resaltar. */
  guia: string;
}

/**
 * Destinos principales de la aplicación.
 *
 * Los comparten la barra inferior (móvil) y la lateral (escritorio) para que no
 * puedan divergir: ya pasó una vez que dos sitios decidían por separado y una de
 * las listas se quedó apuntando a una ruta que ya no existía.
 */
export const NAV_ITEMS: NavItem[] = [
  { name: 'Inicio',   href: '/dashboard', comp: LucideHome,         guia: 'inicio' },
  { name: 'Rutinas',  href: '/rutinas',   comp: LucideDumbbell,     guia: 'rutinas' },
  { name: 'Progreso', href: '/progreso',  comp: LucideCalendarDays, guia: 'progreso' },
  { name: 'Perfil',   href: '/perfil',    comp: LucideUser,         guia: 'perfil' }
];
