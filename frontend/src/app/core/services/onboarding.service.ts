import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

export interface OnboardingData {
  weightKg: number;
  heightCm: number;
  age: number;
  sex: string;
  activityLevel: string;
  trainingGoal: string;
  routineType: string;
  trainingExperience: string;
  daysPerWeek: number;
}

@Injectable({
  providedIn: 'root'
})
export class OnboardingService {
  
  constructor(private http: HttpClient) {}

  completeOnboarding(data: OnboardingData): Observable<void> {
    return this.http.post<void>(`${environment.apiUrl}/onboarding`, data);
  }
}
