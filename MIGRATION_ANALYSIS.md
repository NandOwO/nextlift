# MIGRATION ANALYSIS - GymApp

## Fase 0 - Auditoría del Proyecto Actual (NextLift)

### Páginas Identificadas
A partir del análisis del directorio `app/`, se han identificado las siguientes páginas/rutas:
- `/login` (Login)
- `/registro` (Registro)
- `/dashboard` (Dashboard / Tablero principal)
- `/perfil` (Perfil de usuario)
- `/rutinas` (Gestión de rutinas)
- `/entrenar` (Modo entrenamiento)
- `/historial` (Historial de sesiones)
- `/nutricion` (Sección de nutrición)
- `/onboarding` (Flujo de inicio / Onboarding)
- `/compartir` (Compartir rutinas)

### Componentes Identificados
A partir del directorio `components/`, se categorizaron los siguientes componentes:
- **Formularios/Inputs**: `ExerciseAutocomplete`, `NumberStepper`, `UnitPreferenceSelector`
- **Tablas/Listas/Cards**: `HistoryList`, `RoutineShareCard`, `RecommendationCard`, `ExerciseThumbnail`
- **Modales/Sheets**: `AddFoodSheet`, `BodyMetricsSheet`, `ExerciseSelectorSheet`, `HistoryDetailSheet`, `PlateCalculatorSheet`, `ShareRoutineSheet`, `UploadProgressPhotoModal`
- **Navegación**: `BottomNav`, `HistoryTabsManager`
- **Gráficos/Visualización**: `BodyHeatmap`, `VolumeChart`, `WeightChart`, `WeeklyVolumeTracker`, `ProgressPhotosGallery`
- **Componentes de Entrenamiento/Rutinas**: `CopyRoutineButton`, `DeloadAlert`, `ExpressSessionTrigger`, `NewRoutineButton`, `RestTimer`, `RoutineBuilder`
- **Calculadoras**: `BodyFatCalculator`, `TDEECalculator`
- **Otros**: `Animated`, `FloatingAssistant`, `ProfileMetricsManager`, `ThemeProvider`, `OnboardingWizard`, `HistoryProgressTab`, `NutritionDashboard`

### Funcionalidades (Actions)
A partir de los Server Actions en `app/actions/`:
- **auth**: Registro, login y gestión de sesiones.
- **dashboard**: Carga de métricas y estado del tablero.
- **generateRoutineExercises**: Generación o sugerencia de ejercicios para rutinas.
- **history**: Obtención de logs e historiales.
- **nutrition**: Registro y lectura de datos nutricionales.
- **onboarding**: Guardado del estado inicial del usuario.
- **plateau**: Detección y manejo de estancamientos musculares/fuerza.
- **profile**: Actualización de información personal y métricas corporales.
- **progress_photos**: Subida y visualización de fotos de progreso.
- **routines**: CRUD de rutinas.
- **shared_routines**: Lógica para compartir o clonar rutinas públicas.
- **workouts**: Inicio, actualización y finalización de entrenamientos.

### Base de datos (Entidades Inferidas)
El proyecto utiliza **Supabase** (PostgreSQL). Según las acciones y componentes, las tablas o esquemas principales incluyen:
- `users` / `profiles` (Auth + Perfiles)
- `routines` (Rutinas de entrenamiento)
- `exercises` (Catálogo de ejercicios)
- `routine_exercises` (Relación M:N entre rutinas y ejercicios)
- `workouts` / `sessions` (Entrenamientos registrados)
- `workout_logs` (Series, reps, peso)
- `body_metrics` (Medidas, peso corporal)
- `progress_photos` (Fotos de progreso)
- `nutrition_logs` (Registros de comida y macros)

*Nota: La estructura exacta (Primary Keys, Foreign Keys, Triggers, Políticas RLS) reside en Supabase y no será alterada durante la migración.*
