import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Register } from './register';
import { providersDeLaApp } from '../../../../testing/setup';

describe('Register', () => {
  let fixture: ComponentFixture<Register>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Register],
      providers: providersDeLaApp(),
    }).compileComponents();

    fixture = TestBed.createComponent(Register);
    fixture.detectChanges();
    await fixture.whenStable();
  });

  it('se monta', () => {
    expect(fixture.componentInstance).toBeTruthy();
  });

  /**
   * La politica de privacidad afirma que el consentimiento se da al
   * registrarse. Durante mucho tiempo la pantalla no tenia ni un enlace a la
   * politica, asi que la afirmacion era falsa. Esto lo sujeta: si alguien
   * quita el aviso, la politica vuelve a mentir y el test lo dice.
   */
  it('enlaza la politica de privacidad y los terminos antes de crear la cuenta', () => {
    const destinos = Array.from(
      fixture.nativeElement.querySelectorAll('a[href]') as NodeListOf<HTMLAnchorElement>
    ).map(a => a.getAttribute('href'));

    expect(destinos).toContain('/privacidad');
    expect(destinos).toContain('/terminos');
  });
});
