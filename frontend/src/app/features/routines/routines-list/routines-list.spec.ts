import { ComponentFixture, TestBed } from '@angular/core/testing';

import { RoutinesList } from './routines-list';

describe('RoutinesList', () => {
  let component: RoutinesList;
  let fixture: ComponentFixture<RoutinesList>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [RoutinesList],
    }).compileComponents();

    fixture = TestBed.createComponent(RoutinesList);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
