import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HttpTestingController } from '@angular/common/http/testing';
import { RoutinesList } from './routines-list';
import { providersDeLaApp } from '../../../../testing/setup';
import { environment } from '../../../../environments/environment';

describe('RoutinesList', () => {
  let fixture: ComponentFixture<RoutinesList>;
  let http: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [RoutinesList],
      providers: providersDeLaApp(),
    }).compileComponents();

    fixture = TestBed.createComponent(RoutinesList);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('se construye con sus dependencias', () => {
    expect(fixture.componentInstance).toBeTruthy();
  });

  /**
   * Separar la que estas siguiendo de las guardadas es lo que hace esta
   * pantalla: antes era una lista plana de tarjetas identicas y no habia forma
   * de saber cual estaba activa.
   *
   * Se responde la peticion de verdad en vez de asignar los campos a mano,
   * porque el reparto ocurre dentro del subscribe: tocando los campos el test
   * pasaria aunque se borrara la logica entera.
   */
  it('separa la rutina activa de las guardadas', () => {
    fixture.detectChanges();

    http.expectOne(`${environment.apiUrl}/routines`).flush([
      { id: 'a', title: 'Full body', isActive: false, days: [{}, {}] },
      { id: 'b', title: 'Push Pull Legs', isActive: true, days: [{}, {}, {}] },
      { id: 'c', title: 'Torso pierna', isActive: false, days: [{}] },
    ]);

    const c = fixture.componentInstance;
    expect(c.activa?.id).toBe('b');
    expect(c.guardadas.map((r: any) => r.id)).toEqual(['a', 'c']);
    // El nombre viene en `title` y la tarjeta lee `name`: si alguien cambia el
    // mapeo, la lista sale con tarjetas en blanco.
    expect(c.activa?.name).toBe('Push Pull Legs');
    expect(c.activa?.daysPerWeek).toBe(3);
    expect(c.loading).toBe(false);
  });

  it('con la lista vacia no deja nada activo', () => {
    fixture.detectChanges();
    http.expectOne(`${environment.apiUrl}/routines`).flush([]);

    expect(fixture.componentInstance.activa).toBeNull();
    expect(fixture.componentInstance.guardadas).toEqual([]);
  });
});
