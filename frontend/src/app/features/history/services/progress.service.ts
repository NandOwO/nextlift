import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { WorkoutSession } from '../../../shared/models/workout.model';
import { environment } from '../../../../environments/environment';

export interface CalendarDayDto {
  date: string;
  name: string;
  tag: string;
  durationMinutes: number;
  totalVolumeKg: number;
}

export interface CalendarSummaryDto {
  currentStreak: number;
  daysTrainedThisMonth: number;
  days: CalendarDayDto[];
}

export interface WeightLog {
  id?: string;
  weight: number;
  loggedDate: string;
}

@Injectable({
  providedIn: 'root'
})
export class ProgressService {
  private http = inject(HttpClient);
  // Assuming a baseUrl from environment, or just relative
  private baseUrl = environment.apiUrl || '/api';

  getCalendarDays(month: number, year: number): Observable<CalendarSummaryDto> {
    return this.http.get<CalendarSummaryDto>(`${this.baseUrl}/workouts/history/calendar`, {
      params: { month: month.toString(), year: year.toString() }
    });
  }

  getSessionsByDate(date: string): Observable<WorkoutSession[]> {
    return this.http.get<WorkoutSession[]>(`${this.baseUrl}/workouts/history/date/${date}`);
  }

  getWeightLogs(): Observable<WeightLog[]> {
    return this.http.get<WeightLog[]>(`${this.baseUrl}/workouts/history/weight`);
  }

  logWeight(weight: number, loggedDate: string): Observable<WeightLog> {
    return this.http.post<WeightLog>(`${this.baseUrl}/workouts/history/weight`, { weight, loggedDate });
  }
}
