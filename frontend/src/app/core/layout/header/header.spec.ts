import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Header } from './header';
import { providersDeLaApp } from '../../../../testing/setup';

describe('Header', () => {
  let fixture: ComponentFixture<Header>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Header],
      providers: providersDeLaApp(),
    }).compileComponents();

    fixture = TestBed.createComponent(Header);
    fixture.detectChanges();
    await fixture.whenStable();
  });

  it('se monta', () => {
    expect(fixture.componentInstance).toBeTruthy();
  });

  it('muestra la marca', () => {
    expect(fixture.nativeElement.textContent).toContain('NexLift');
  });
});
