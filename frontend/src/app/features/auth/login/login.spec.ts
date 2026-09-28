import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Login } from './login';
import { providersDeLaApp } from '../../../../testing/setup';

describe('Login', () => {
  let fixture: ComponentFixture<Login>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Login],
      providers: providersDeLaApp(),
    }).compileComponents();

    fixture = TestBed.createComponent(Login);
    fixture.detectChanges();
    await fixture.whenStable();
  });

  it('se monta', () => {
    expect(fixture.componentInstance).toBeTruthy();
  });
});
