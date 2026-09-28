import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Dashboard } from './dashboard';
import { providersDeLaApp } from '../../../testing/setup';

describe('Dashboard', () => {
  let fixture: ComponentFixture<Dashboard>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Dashboard],
      providers: providersDeLaApp(),
    }).compileComponents();

    fixture = TestBed.createComponent(Dashboard);
  });

  /**
   * No se llama a detectChanges: el dashboard pide datos al montarse y con
   * HttpClientTesting nadie responde, asi que renderizar dejaria la vista a
   * medias. Lo que se comprueba aqui es que el componente se construye con
   * todo lo que inyecta, que es donde fallaba antes con NG0201.
   */
  it('se construye con sus dependencias', () => {
    expect(fixture.componentInstance).toBeTruthy();
  });
});
