import { TestBed } from '@angular/core/testing';
import { App } from './app';
import { providersDeLaApp } from '../testing/setup';

/**
 * El spec que venia de `ng generate` comprobaba que el <h1> dijera
 * «Hello, frontend»: el texto de la plantilla de ejemplo, borrada hace mucho.
 * Nunca fallo porque `ng test` no llegaba a arrancar (ver testing/setup.ts).
 */
describe('App', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [App],
      providers: providersDeLaApp(),
    }).compileComponents();
  });

  it('se monta', () => {
    const fixture = TestBed.createComponent(App);
    expect(fixture.componentInstance).toBeTruthy();
  });

  it('pinta el contenedor de la ruta y no deja la pantalla vacia', async () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    await fixture.whenStable();
    // router-outlet es lo unico que App tiene que garantizar: lo que se ve
    // dentro depende de la ruta, y eso lo prueba el spec de cada pantalla.
    expect(fixture.nativeElement.querySelector('router-outlet')).not.toBeNull();
  });
});
