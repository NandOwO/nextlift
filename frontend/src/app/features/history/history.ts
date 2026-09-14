import { Component, OnInit, inject } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { UnitsService } from '../../core/services/units.service';
import { ProgressService, WeightLog, CalendarSummaryDto, CalendarDayDto } from './services/progress.service';
import { AnalysisService } from '../../core/services/analysis.service';
import { MuscleVolume, PersonalRecord, Plateau, WeeklyVolume } from '../../shared/models/analysis.model';
import { MuscleHeatmap } from './components/muscle-heatmap/muscle-heatmap';
import { WeeklyVolumeChart } from './components/weekly-volume/weekly-volume';
import { MuscleBalance } from './components/muscle-balance/muscle-balance';
import { GraficaLinea, PuntoSerie } from '../../shared/components/line-chart/line-chart';

interface CalendarCell {
  n: number;
  dateStr: string;
  muted?: boolean;
  today?: boolean;
  tag?: string;
  data?: CalendarDayDto;
}

@Component({
  selector: 'app-history',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule, MuscleHeatmap, WeeklyVolumeChart, MuscleBalance, GraficaLinea],
  templateUrl: './history.html',
  styles: [`
    /* El detalle se despliega, no aparece de golpe: deja claro que sale del
       dia que acabas de tocar. */
    .detalle-dia { animation: desplegar 320ms cubic-bezier(0.22, 1, 0.36, 1); }
    @keyframes desplegar {
      from { opacity: 0; transform: translateY(-8px); }
      to   { opacity: 1; transform: translateY(0); }
    }
    .fila, .marca { animation: entrarFila 300ms ease-out backwards; }
    @keyframes entrarFila {
      from { opacity: 0; transform: translateX(-6px); }
      to   { opacity: 1; transform: translateX(0); }
    }
    /* El panel entra al cambiar de pestana: sin ello el cambio es un salto
       seco y no queda claro que ha cambiado la mitad de la pantalla. */
    .panel { animation: entrarPanel 260ms cubic-bezier(0.22, 1, 0.36, 1); }
    @keyframes entrarPanel {
      from { opacity: 0; transform: translateY(6px); }
      to   { opacity: 1; transform: translateY(0); }
    }

    /* La racha late despacio, igual que en el panel de inicio. */
    .brasa {
      box-shadow: 0 0 8px rgb(var(--accent));
      animation: respirar 2.8s ease-in-out infinite;
    }
    @keyframes respirar {
      0%, 100% { opacity: 1; }
      50%      { opacity: 0.45; }
    }

    @media (prefers-reduced-motion: reduce) {
      .detalle-dia, .fila, .panel, .brasa { animation: none; }
    }
  `]
})
export class History implements OnInit {

  /**
   * Que mitad de la pantalla se ve.
   *
   * Progreso respondia a dos preguntas distintas de una tirada —"¿estoy yendo?"
   * y "¿que estoy trabajando?"— apiladas en un scroll de seis bloques. Para
   * llegar al mapa muscular habia que pasar por el calendario entero.
   */
  pestana: 'actividad' | 'cuerpo' = 'actividad';

  /** Kilos o libras: solo cambia lo que se ve y lo que se escribe. */
  unidades = inject(UnitsService);

  readonly pestanas = [
    { clave: 'actividad' as const, titulo: 'Actividad' },
    { clave: 'cuerpo' as const, titulo: 'Cuerpo' }
  ];

  private progressService = inject(ProgressService);
  private analysisService = inject(AnalysisService);
  private rutaActiva = inject(ActivatedRoute);

  currentDate = new Date();
  month = this.currentDate.getMonth();
  year = this.currentDate.getFullYear();

  calendarCells: CalendarCell[] = [];
  summary: CalendarSummaryDto | null = null;
  
  /*
   * Los puntos del calendario apuntaban a --text-accent, --text-success y
   * --text-danger, que no existen: los tokens son --accent, --success y
   * --danger, y ademas guardan canales sueltos ("255 87 34"), asi que hay que
   * envolverlos en rgb(). Con el nombre mal, los puntos salian sin color y no
   * se distinguia un dia de empuje de uno de pierna.
   */
  tagInfo: Record<string, {label: string, dot: string}> = {
    push:  { label: 'Empuje', dot: 'rgb(var(--accent))' },
    pull:  { label: 'Tirón',  dot: 'rgb(var(--success))' },
    legs:  { label: 'Pierna', dot: 'rgb(var(--steel))' },
    other: { label: 'Rutina', dot: 'rgb(var(--text-primary))' }
  };

  selectedDay: CalendarCell | null = null;

  // --- Detalle del día seleccionado ---
  sesionesDelDia: { nombre: string; duracion: number; ejercicios: { nombre: string; series: string; volumen: number }[] }[] = [];
  cargandoDia = false;
  /** Dia que hay que abrir en cuanto el calendario este montado. */
  private diaAAbrir: string | null = null;
  errorDia = '';

  weightLogs: WeightLog[] = [];
  weightInput: number | null = null;
  /** Cambio respecto al registro de hace ~30 dias, en kilos. */
  weightDelta: number | null = null;
  /** Ultimos 90 dias de peso, ya en la unidad elegida, para la grafica. */
  serieDePeso: PuntoSerie[] = [];
  /** Mejores marcas por 1RM estimado, las cinco primeras. */
  records: PersonalRecord[] = [];

  /** Se muestra el esqueleto hasta que llega el calendario. */
  cargando = true;

  // --- Análisis del histórico ---
  volumenMuscular: MuscleVolume[] = [];
  volumenSemanal: WeeklyVolume[] = [];
  estancados: Plateau[] = [];

  ngOnInit() {
    this.generateCalendar();
    this.fetchData();
    this.cargarAnalisis();

    // Se puede llegar aqui desde el resumen de una sesion con ?dia=YYYY-MM-DD,
    // y entonces ese dia se abre solo.
    const dia = this.rutaActiva.snapshot.queryParamMap.get('dia');
    if (dia) {
      this.diaAAbrir = dia;
    }
  }

  /**
   * Reparto muscular, volumen semanal y estancamientos. Van aparte de fetchData
   * porque son lecturas derivadas: si alguna falla, el calendario sigue estando.
   */
  private cargarAnalisis() {
    this.analysisService.getMuscleVolume(28).subscribe({
      next: (v) => { this.volumenMuscular = v; },
      error: () => { this.volumenMuscular = []; }
    });
    this.analysisService.getWeeklyVolume(10).subscribe({
      next: (v) => { this.volumenSemanal = v; },
      error: () => { this.volumenSemanal = []; }
    });
    this.analysisService.getPlateaus().subscribe({
      next: (p) => { this.estancados = p; },
      error: () => { this.estancados = []; }
    });
    // Se calculaban desde el principio y no se enseñaban en ninguna pantalla.
    this.analysisService.getRecords().subscribe({
      next: (r) => {
        this.records = [...r].sort((a, b) => b.estimated1rm - a.estimated1rm).slice(0, 5);
      },
      error: () => { this.records = []; }
    });
  }

  fetchData() {
    this.progressService.getCalendarDays(this.month + 1, this.year).subscribe({
      next: (summary) => {
        this.summary = summary;
        this.mapSummaryToCalendar();
        this.cargando = false;
        if (this.diaAAbrir) {
          const celda = this.calendarCells.find(c => c.dateStr === this.diaAAbrir);
          this.diaAAbrir = null;
          if (celda) this.onDateClick(celda);
        }
      },
      // Un esqueleto que no se apaga nunca es peor que un mes vacío.
      error: () => { this.cargando = false; }
    });

    this.progressService.getWeightLogs().subscribe({
      next: (logs) => {
        this.weightLogs = logs;
        this.calculateWeightTrend();
      },
      error: (err) => console.error(err)
    });
  }

  generateCalendar() {
    this.calendarCells = [];
    const firstDay = new Date(this.year, this.month, 1);
    
    let startingDay = firstDay.getDay() - 1;
    if (startingDay < 0) startingDay = 6; 

    const startDate = new Date(firstDay);
    startDate.setDate(firstDay.getDate() - startingDay);

    const todayStr = this.formatDate(new Date());

    /*
     * Se pintaban 42 celdas siempre: seis semanas. En la mayoria de los meses
     * eso deja una fila entera del mes siguiente, en gris y sin nada que mirar.
     * Ahora se corta en cuanto termina la semana que contiene el ultimo dia del
     * mes.
     */
    const diasDelMes = new Date(this.year, this.month + 1, 0).getDate();
    const celdas = Math.ceil((startingDay + diasDelMes) / 7) * 7;

    for (let i = 0; i < celdas; i++) {
      const d = new Date(startDate);
      d.setDate(startDate.getDate() + i);
      const dateStr = this.formatDate(d);

      this.calendarCells.push({
        n: d.getDate(),
        dateStr,
        muted: d.getMonth() !== this.month,
        today: dateStr === todayStr
      });
    }
  }

  mapSummaryToCalendar() {
    if (!this.summary) return;
    
    const dayMap = new Map<string, CalendarDayDto>();
    this.summary.days.forEach(d => dayMap.set(d.date, d));

    this.calendarCells.forEach(cell => {
      const dayData = dayMap.get(cell.dateStr);
      if (dayData) {
        cell.tag = dayData.tag;
        cell.data = dayData;
      } else {
        cell.tag = undefined;
        cell.data = undefined;
      }
    });
    
    // reset selection
    if (this.selectedDay) {
      const reselected = this.calendarCells.find(c => c.dateStr === this.selectedDay!.dateStr);
      this.selectedDay = (reselected && reselected.tag) ? reselected : null;
    }
  }

  formatDate(d: Date): string {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  prevMonth() {
    if (this.month === 0) {
      this.month = 11;
      this.year--;
    } else {
      this.month--;
    }
    this.generateCalendar();
    this.fetchData();
    this.cargarAnalisis();
  }

  nextMonth() {
    if (this.month === 11) {
      this.month = 0;
      this.year++;
    } else {
      this.month++;
    }
    this.generateCalendar();
    this.fetchData();
    this.cargarAnalisis();
  }

  /**
   * Al tocar un día entrenado se carga lo que se hizo ese día, no solo el
   * resumen. Es lo que la gente busca al mirar el calendario: "¿qué levanté
   * el 8?". El endpoint ya existía y no lo llamaba nadie.
   */
  onDateClick(cell: CalendarCell) {
    if (!cell.tag) {
      this.selectedDay = null;
      this.sesionesDelDia = [];
      return;
    }

    // Volver a tocar el día abierto lo cierra: es lo que espera la mano.
    if (this.selectedDay?.dateStr === cell.dateStr) {
      this.selectedDay = null;
      this.sesionesDelDia = [];
      return;
    }

    this.selectedDay = cell;
    this.sesionesDelDia = [];
    this.cargandoDia = true;

    this.progressService.getSessionsByDate(cell.dateStr).subscribe({
      next: (sesiones) => {
        this.sesionesDelDia = sesiones.map(s => ({
          nombre: s.routineDay?.name || 'Entrenamiento',
          duracion: this.duracionMinutos(s),
          ejercicios: this.agruparPorEjercicio(s.setLogs || [])
        }));
        this.cargandoDia = false;
      },
      error: () => {
        this.cargandoDia = false;
        this.errorDia = 'No se pudo cargar ese día.';
      }
    });
  }

  private duracionMinutos(s: any): number {
    if (!s.startTime || !s.endTime) return 0;
    return Math.max(0, Math.round(
      (new Date(s.endTime).getTime() - new Date(s.startTime).getTime()) / 60000));
  }

  /**
   * Agrupa las series por ejercicio conservando el orden en que se hicieron.
   * Las de calentamiento se marcan pero no se esconden: forman parte de lo que
   * pasó ese día.
   */
  private agruparPorEjercicio(logs: any[]): { nombre: string; series: string; volumen: number }[] {
    const porEjercicio = new Map<string, any[]>();
    for (const l of logs) {
      const nombre = l.exerciseName || 'Ejercicio';
      if (!porEjercicio.has(nombre)) porEjercicio.set(nombre, []);
      porEjercicio.get(nombre)!.push(l);
    }

    return [...porEjercicio.entries()].map(([nombre, series]) => ({
      nombre,
      series: series
        .map(s => `${s.weightKg}×${s.reps}${s.isWarmup ? ' (cal.)' : ''}`)
        .join(' · '),
      volumen: series
        .filter(s => !s.isWarmup)
        .reduce((t, s) => t + (s.weightKg || 0) * (s.reps || 0), 0)
    }));
  }

  /**
   * El cambio se mide contra el registro de hace un mes, no contra el
   * anterior: entre dos pesadas seguidas hay ruido de agua y de comida, y
   * "+0.4 kg" de un dia para otro no dice nada. Un mes si.
   */
  calculateWeightTrend() {
    const logs = [...this.weightLogs].sort((a, b) => a.loggedDate.localeCompare(b.loggedDate));
    this.weightLogs = logs;

    const hoy = new Date();
    const hace90 = new Date(hoy); hace90.setDate(hoy.getDate() - 90);
    const hace30 = new Date(hoy); hace30.setDate(hoy.getDate() - 30);
    const iso = (d: Date) => d.toISOString().slice(0, 10);

    this.serieDePeso = logs
      .filter(l => l.loggedDate >= iso(hace90))
      .map(l => ({ fecha: l.loggedDate, valor: this.unidades.peso(l.weight) ?? 0 }));

    const ultimo = logs[logs.length - 1];
    // El registro mas cercano a hace 30 dias, por delante o por detras.
    const referencia = logs.filter(l => l.loggedDate <= iso(hace30)).pop()
                    ?? (logs.length > 1 ? logs[0] : undefined);
    this.weightDelta = ultimo && referencia && referencia !== ultimo
      ? Number((ultimo.weight - referencia.weight).toFixed(1))
      : null;

    if (ultimo && !this.weightInput) {
      this.weightInput = this.unidades.peso(ultimo.weight);
    }
  }


  fechaCorta(iso?: string): string {
    if (!iso) return '';
    return new Date(iso.slice(0, 10) + 'T12:00:00').toLocaleDateString('es-ES', { day: 'numeric', month: 'short' });
  }

  logTodayWeight() {
    if (!this.weightInput) return;
    const todayStr = this.formatDate(new Date());

    // A la API van kilos siempre. Lo escrito esta en la unidad elegida.
    const kg = this.unidades.pesoAMetrico(this.weightInput);
    if (kg === null) return;

    this.progressService.logWeight(kg, todayStr).subscribe({
      next: (newLog) => {
        const existing = this.weightLogs.findIndex(l => l.loggedDate === newLog.loggedDate);
        if (existing >= 0) this.weightLogs[existing] = newLog;
        else this.weightLogs.push(newLog);
        this.calculateWeightTrend();
      },
      error: (err) => console.error(err)
    });
  }

  getMonthName(): string {
    const names = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];
    return names[this.month];
  }
}
