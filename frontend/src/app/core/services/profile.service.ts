import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

export interface ProfileDto {
  fullName: string;
  onboardingCompleted: boolean;
  unitPreference: string;
  daysPerWeek: number;
  trainingGoal: string;
  routineType: string;
}
export interface BodyMetricDto {
  id?: string;
  weightKg: number;
  bodyFatPercentage?: number;
  photoUrl?: string;
  recordedAt?: string;
}

@Injectable({
  providedIn: 'root'
})
export class ProfileService {
  
  constructor(private http: HttpClient) {}

  getMyProfile(): Observable<ProfileDto> {
    return this.http.get<ProfileDto>(`${environment.apiUrl}/profile/me`);
  }

  getMetricsHistory(): Observable<BodyMetricDto[]> {
    return this.http.get<BodyMetricDto[]>(`${environment.apiUrl}/profile/metrics`);
  }

  addMetric(metric: BodyMetricDto): Observable<BodyMetricDto> {
    return this.http.post<BodyMetricDto>(`${environment.apiUrl}/profile/metrics`, metric);
  }

  uploadPhoto(file: File): Observable<{url: string}> {
    const formData = new FormData();
    formData.append('file', file);
    return this.http.post<{url: string}>(`${environment.apiUrl}/profile/photo`, formData);
  }
}
