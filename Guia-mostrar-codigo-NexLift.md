# Guía para mostrar código en la sustentación — NexLift

> Para cuando el docente diga: «a ver, muéstrame cómo funciona esto en el código».
> Los números de línea corresponden al código de hoy (15/11/2026). Si cambias algo, búscalo por el nombre del método con `Ctrl+P` y `Ctrl+F`.

---

## 0. Antes de entrar (5 minutos de preparación)

- [ ] **Un solo VS Code con la carpeta `NexLiftApp` abierta**, para tener `frontend/` y `backend/` en el mismo árbol y no cambiar de ventana.
- [ ] **Backend corriendo:** `cd backend` → `./mvnw spring-boot:run` (puerto 8081).
- [ ] **Frontend corriendo:** `cd frontend` → `pnpm start` (puerto 4200).
- [ ] **Sesión iniciada** en el navegador y la **pestaña Red de las herramientas de desarrollo (F12)** abierta, con el filtro en *Fetch/XHR*.
- [ ] **Cierra todas las pestañas de VS Code** y deja abiertos solo los archivos del flujo principal, en orden.
- [ ] **Sube el tamaño de letra** (`Ctrl` + `+`) para que se lea desde el proyector.

**Atajos que vas a usar:**

| Atajo | Qué hace |
|---|---|
| `Ctrl+P` y escribir el nombre del archivo | Abrir un archivo sin buscarlo en el árbol |
| `Ctrl+G` y el número | Ir a una línea |
| `F12` o `Ctrl+clic` sobre un método | Ir a donde está definido |
| `Alt+←` | Volver adonde estabas |
| `Ctrl+Shift+F` | Buscar un texto en todo el proyecto |
| `Ctrl+K Ctrl+0` | Plegar todo el archivo, para que se vean solo los métodos |

---

## 1. La fórmula para explicar cada parada (aquí está el 20)

La vez pasada mostraste el código, pero un flujo «a medias» suele significar que se veían los archivos y no la conexión entre ellos. En cada archivo di estas cuatro cosas, siempre en este orden:

1. **Dónde estoy:** «Estoy en el *controlador* del backend, la capa que recibe la petición HTTP».
2. **Qué hace esta parte:** «Este método recibe el JSON de la rutina y se lo pasa al servicio».
3. **Por qué está hecho así:** «El usuario no viene en el cuerpo de la petición, sale del token. Así nadie puede crear rutinas a nombre de otro».
4. **A dónde voy ahora:** «Ahora entro al servicio para ver la transacción» → `F12`.

El punto 3 es el que diferencia un 18 de un 20: demuestra que **entiendes las decisiones** y no solo que sabes dónde está el código.

---

## 2. Flujo principal: «Guardar una rutina» (de un clic a la base de datos y de vuelta)

**Por qué este flujo:** en un solo recorrido aparecen casi todos los temas de la rúbrica de los tres avances: componente, data binding, servicio, HttpClient, interceptor con JWT, Spring Security, controlador, validación, transacción, JPQL, JPA con cascada y manejo de errores.

**Cómo empezarlo:** «Le voy a mostrar qué pasa desde que pulso *Guardar* en el editor de rutinas hasta que la rutina queda en PostgreSQL, y cómo vuelve la respuesta».

### Mapa rápido

| # | Capa | Archivo (`Ctrl+P`) | Línea | En una frase |
|---|---|---|---|---|
| 1 | Plantilla | `routine-editor.html` | 55 | El botón llama a `saveRoutine()` (event binding) |
| 2 | Componente | `routine-editor.ts` | 413 | Arma el objeto `Routine` y se suscribe |
| 3 | Modelo | `routine.model.ts` | 25 | La interfaz que refleja el DTO |
| 4 | Servicio Angular | `routine.service.ts` | 24 | `http.post` a `/api/routines` |
| 5 | Configuración | `app.config.ts` | 17 | HttpClient con el interceptor |
| 6 | Interceptor | `auth.interceptor.ts` | 56–64 | Añade `Authorization: Bearer` |
| 7 | Navegador | Pestaña Red (F12) | — | Se ve la petición real |
| 8 | Seguridad | `SecurityConfig.java` / `JwtAuthenticationFilter.java` | 92–104 / 27–56 | Valida el token y fija el usuario |
| 9 | Controlador | `RoutineController.java` | 42–48 | `@AuthenticationPrincipal` y `@Valid` |
| 10 | Validación | `RoutineDto.java` | 24 | `@NotBlank` en el título |
| 11 | Servicio | `RoutineService.java` | 54–87 | `@Transactional`: todo o nada |
| 12 | Repositorio | `RoutineRepository.java` | 44–47 | UPDATE en JPQL con `@Modifying` |
| 13 | Entidad | `Routine.java` / `RoutineDay.java` | 51 / 32 | Cascada a días y ejercicios |
| 14 | Vuelta | `routine-editor.ts` | 446–454 | `next` navega y `error` muestra el mensaje |

---

### Paso 1 — La plantilla · `routine-editor.html`, línea 55

```html
(click)="saveRoutine()"
```

**Qué decir:** «Empiezo en la vista. Esto es *event binding*: cuando la persona pulsa el botón, Angular llama al método `saveRoutine()` del componente».

---

### Paso 2 — El componente · `routine-editor.ts`, línea 413

Lo importante de `saveRoutine()`:

```ts
saveRoutine() {
  if (this.isSaving) return;          // evita guardar dos veces con doble clic
  this.isSaving = true;
  const routine: Routine = { title: this.routineName, isActive: true, days: routineDays, ... };

  const esNueva = this.routineId === 'nueva';
  const request = esNueva
    ? this.routineService.createRoutine(routine)                  // POST
    : this.routineService.updateRoutine(this.routineId, routine); // PUT

  request.subscribe({
    next: () => { this.isSaving = false; this.router.navigate(['/rutinas']); },
    error: (err) => { this.isSaving = false; this.saveError = mensajeDeError(err, '...'); }
  });
}
```

**Qué decir:**
- «El componente **no hace HTTP**: arma el objeto con la interfaz `Routine` y se lo pasa al servicio».
- «La misma pantalla sirve para crear y para editar: si la ruta es `/rutinas/nueva/editar` hace un POST, y si trae un id hace un PUT».
- «`subscribe` es lo que lanza la petición: un Observable no hace nada hasta que alguien se suscribe. Le digo qué hacer si sale bien (`next`) y si sale mal (`error`)».
- «`isSaving` desactiva el botón con property binding para que no se envíe dos veces».

👉 Pon el cursor sobre `createRoutine` y pulsa `F12`.

---

### Paso 3 (opcional) — El modelo · `shared/models/routine.model.ts`, línea 25

**Qué decir:** «Esta interfaz es una copia del `RoutineDto` del backend. Si escribo mal un campo, TypeScript me avisa al compilar, antes de que llegue al servidor».

---

### Paso 4 — El servicio Angular · `routine.service.ts`, líneas 12 y 24

```ts
private apiUrl = `${environment.apiUrl}/routines`;   // línea 12

createRoutine(routine: Routine): Observable<Routine> {
  return this.http.post<Routine>(this.apiUrl, routine);
}
```

**Qué decir:**
- «El servicio es `@Injectable({ providedIn: 'root' })`: hay una sola instancia para toda la app y Angular la inyecta en el constructor del componente».
- «La URL sale de `environment`: en desarrollo es `http://localhost:8081/api` y en producción es `/api`, porque nginx hace de proxy».
- «Devuelve un `Observable<Routine>` tipado: la respuesta tendrá la forma de una rutina».

---

### Paso 5 — Dónde se registra el interceptor · `app.config.ts`, línea 17

```ts
provideHttpClient(withInterceptors([authInterceptor])),
```

**Qué decir:** «Aquí registro HttpClient y le digo que **todas** las peticiones pasen por `authInterceptor`. Por eso ningún servicio tiene que acordarse de poner el token».

---

### Paso 6 — El interceptor · `auth.interceptor.ts`, líneas 56–64

```ts
const conToken = (r: typeof req) => {
  const token = authService.getToken();
  return token && !esRutaDeSesion(r.url)
    ? r.clone({ setHeaders: { Authorization: `Bearer ${token}` } })
    : r;
};
```

**Qué decir:**
- «Las peticiones son **inmutables**, por eso no la modifico: la clono y le añado la cabecera `Authorization: Bearer <token>`».
- «Las rutas de login, registro y refresco no llevan el token: si fuera caducado, el filtro del backend rechazaría justo la petición que viene a renovarlo».
- Si hay tiempo, baja a la línea 88: «Si el backend responde 401, aquí renuevo el token y repito la petición sin que la persona lo note» (lo explica el Flujo 2).

---

### Paso 7 — Mostrarlo en vivo · pestaña Red del navegador

Guarda una rutina con la pestaña Red abierta y haz clic en la petición `routines`:
- **Headers** → *Request Method: POST* y *Authorization: Bearer eyJ…* «Este es el token que puso el interceptor».
- **Payload** → el JSON con `title` y `days`.
- **Response** → la rutina guardada, con el `id` que asignó el servidor.

> Si en desarrollo el docente pregunta por **CORS**: el frontend está en el puerto 4200 y el backend en el 8081, que son orígenes distintos. El backend lo permite en `SecurityConfig.java`, línea 110 (`corsConfigurationSource`). En producción no hace falta, porque nginx sirve los dos en el mismo dominio.

---

### Paso 8 — Llega al backend: la seguridad

**`SecurityConfig.java`, líneas 92–104**

```java
.requestMatchers("/api/auth/**", "/api/routines/shared/**", "/actuator/health").permitAll()
.anyRequest().authenticated()
.sessionCreationPolicy(SessionCreationPolicy.STATELESS)
.addFilterBefore(jwtAuthFilter, UsernamePasswordAuthenticationFilter.class);
```

**Qué decir:** «Solo tres rutas son públicas; `/api/routines` exige autenticación. Es **stateless**: el servidor no guarda sesión, cada petición se autentica con su token. Por eso CSRF está desactivado».

**`JwtAuthenticationFilter.java`, líneas 27–56** (recórrelo con el cursor):

| Línea | Qué pasa |
|---|---|
| 32 | Lee la cabecera `Authorization` |
| 36 | Si no empieza por `Bearer `, la deja pasar sin usuario (Spring responderá 403) |
| 43 | Saca el correo del token (`extractUsername`) |
| 46 | Carga el usuario de la base |
| 47 | Comprueba la firma y la caducidad (`isTokenValid`) |
| 56 | Guarda el usuario en el `SecurityContext` |
| 59 | Si el token caducó, responde 401 |

**Qué decir:** «Este filtro se ejecuta antes que el controlador. Si el token es válido, deja al usuario autenticado en el contexto de seguridad, y de ahí lo va a sacar el controlador».

---

### Paso 9 — El controlador · `RoutineController.java`, líneas 42–48

```java
@PostMapping
public ResponseEntity<RoutineDto> createRoutine(
        @AuthenticationPrincipal User user,
        @Valid @RequestBody RoutineDto routineDto) {
    return ResponseEntity.ok(routineService.createRoutine(user, routineDto));
}
```

**Qué decir:**
- «`@AuthenticationPrincipal` me da el usuario que dejó el filtro JWT. **El usuario nunca viene en el cuerpo de la petición**, así que nadie puede crear una rutina a nombre de otro. Ese es nuestro modelo de permisos: por propiedad del recurso».
- «`@RequestBody` convierte el JSON en un `RoutineDto` y `@Valid` lo valida antes de entrar al método».
- «El controlador no tiene lógica: solo recibe y delega en el servicio. Es la arquitectura en capas».

---

### Paso 10 — La validación · `RoutineDto.java`, línea 24

```java
@NotBlank(message = "La rutina necesita un nombre")
@Size(max = 120, message = "El nombre es demasiado largo")
private String title;
```

**Qué decir:** «Si el título llega vacío, el método ni se ejecuta: Spring lanza `MethodArgumentNotValidException`, el `GlobalExceptionHandler` (línea 76) la convierte en un 400 con formato ProblemDetail, y en el frontend `mensajeDeError()` muestra *"La rutina necesita un nombre"*. Se valida en los dos lados».

---

### Paso 11 — El servicio y la transacción · `RoutineService.java`, líneas 54–87

```java
@Transactional                                          // 54
public RoutineDto createRoutine(User user, RoutineDto routineDto) {
    if (routineDto.isActive()) {
        routineRepository.desactivarRutinasDe(user.getId());   // 64: UPDATE en JPQL
    }
    Routine routine = routineMapper.toEntity(routineDto);       // 67: DTO → entidad
    routine.setUser(userRepository.getReferenceById(user.getId())); // 68
    routine.setId(null);                                        // 72: el id lo pone la base
    routine.getDays().forEach(day -> {                          // 79–82: relación en los dos sentidos
        day.setRoutine(routine);
        day.getExercises().forEach(ex -> ex.setRoutineDay(day));
    });
    return routineMapper.toDto(routineRepository.save(routine)); // 87
}
```

**Qué decir (despacio, es lo más importante):**
- «`@Transactional`: todo lo que pasa dentro es **atómico**. Aquí se escribe en tres tablas (`routines`, `routine_days`, `routine_exercises`) y además se desactivan las otras rutinas. Si algo falla a mitad, por ejemplo un ejercicio que no existe, se deshace **todo**: no queda una rutina a medias ni el usuario sin rutina activa».
- «Línea 64: solo puede haber una rutina activa por usuario. Va primero porque el UPDATE masivo limpia el contexto de persistencia».
- «Línea 72: el cliente no decide el id aunque lo mande; el UUID lo genera la base».
- «Líneas 79–82: cierro la relación en los dos sentidos para que la **cascada** de JPA guarde los días y los ejercicios con un solo `save`».

---

### Paso 12 — El repositorio y JPQL · `RoutineRepository.java`, líneas 36 y 44–47

```java
Optional<Routine> findByIdAndUserId(UUID id, UUID userId);              // 36

@Modifying(clearAutomatically = true, flushAutomatically = true)        // 44
@Query("UPDATE Routine r SET r.isActive = false WHERE r.user.id = :userId AND r.isActive = true")
int desactivarRutinasDe(@Param("userId") UUID userId);                   // 47
```

**Qué decir:**
- «Esto es **JPQL**: trabaja con la entidad `Routine` y sus atributos, no con la tabla, e Hibernate lo traduce a SQL de PostgreSQL. `@Modifying` es obligatorio porque es un UPDATE y no un SELECT».
- «El `:userId` es un parámetro: el valor nunca se pega al texto de la consulta, así que no hay inyección SQL».
- «`findByIdAndUserId` es un método derivado: Spring genera la consulta a partir del nombre. Lo uso siempre que el id viene del cliente; si la rutina es de otra persona, no la encuentra y responde **404**, no 403, para no confirmar que ese id existe».

---

### Paso 13 — La entidad y la cascada · `Routine.java`, línea 51 y `RoutineDay.java`, línea 32

```java
@OneToMany(mappedBy = "routine", cascade = CascadeType.ALL, orphanRemoval = true)
private List<RoutineDay> days;
```

**Qué decir:** «`cascade = ALL` hace que, al guardar la rutina, se guarden sus días y, en cascada, sus ejercicios. `orphanRemoval` borra un día que quito de la lista al editar. En la base de datos esto también está como `ON DELETE CASCADE`. Lo que **no** se propaga es el borrado hacia el catálogo de ejercicios, que es compartido».

---

### Paso 14 — La vuelta · `routine-editor.ts`, líneas 446–454

**Qué decir:** «El servicio devuelve el DTO, el controlador responde **200** con el JSON, la respuesta pasa por el interceptor y llega al `next` del `subscribe`: se apaga `isSaving` y navego a `/rutinas`, donde se piden las rutinas con un GET. Si hubiera fallado, entraría en `error`, y `mensajeDeError()` convierte el ProblemDetail en un texto que se muestra arriba con `*ngIf="saveError"` (línea 3 del HTML)».

**Cierre del flujo (dilo así):** «Resumiendo: vista → componente → servicio → interceptor con el token → filtro JWT → controlador con validación → servicio transaccional → repositorio con JPQL → PostgreSQL, y de vuelta con el JSON hasta la pantalla».

---

## 3. Flujo 2: Iniciar sesión y JWT (si preguntan por seguridad)

| # | Archivo | Línea | Qué decir |
|---|---|---|---|
| 1 | `login.html` | — | `(ngSubmit)="handleSubmit()"` y `[(ngModel)]="email"`: two-way binding |
| 2 | `login.ts` | 34–56 | Valida que no esté vacío, `loading = true` y `subscribe` con `next` y `error` |
| 3 | `auth.service.ts` | 72–75 | `http.post` a `/auth/login` y `tap(handleAuthResponse)` |
| 4 | `auth.service.ts` | 101 | Guarda `access_token`, `refresh_token` y el usuario en `localStorage` |
| 5 | `AuthController.java` | 28–29 | `@PostMapping("/login")` con `@Valid` |
| 6 | `RateLimitFilter.java` | 59 | Máximo 10 intentos por minuto por IP; después responde 429 |
| 7 | `AuthService.java` | 61–62 | `authenticationManager.authenticate(...)` compara con el hash **BCrypt** (`ApplicationConfig.java`, línea 42) |
| 8 | `JwtService.java` | 35–50 | `generateToken`: el correo como *subject*, caducidad de 1 hora y firma HMAC con `signWith` |
| 9 | `auth.guard.ts` | 15 | `authGuard`: sin token, redirige a `/login?redirigir=...` |
| 10 | `auth.interceptor.ts` | 88–112 | Si llega un 401: `authService.refrescar()` y `switchMap` repite la petición |
| 11 | `auth.service.ts` | 54–67 | `shareReplay(1)`: si fallan 5 peticiones a la vez, se hace una sola renovación |

**Las frases clave:**
- «El token de acceso dura **1 hora**; el de refresco, **30 días**, y se **rota** en cada uso. Si alguien reutiliza uno ya usado, el backend lo toma como robo y cierra todas las sesiones».
- «El guard **no es seguridad**, es comodidad: evita mostrar una pantalla vacía. La seguridad real es el filtro JWT del backend».
- «Un 403 no cierra la sesión: significa *esto no es tuyo*, no *tu sesión caducó*».

---

## 4. Flujo 3: Registrar una serie sin conexión (si preguntan por la integración)

| # | Archivo | Línea | Qué decir |
|---|---|---|---|
| 1 | `workout-active.ts` | 347 | La pantalla llama a `sync.registrarSerie(...)` y no sabe si hay red |
| 2 | `offline-sync.service.ts` | 59–60 | Genera un `clientId` (UUID) en el móvil **antes** de enviar |
| 3 | `offline-sync.service.ts` | 63–64 | Sin red: la serie va a la cola en `localStorage` y la pantalla sigue |
| 4 | `offline-sync.service.ts` | 47–48 | Un `effect()` vacía la cola cuando vuelve la conexión |
| 5 | `WorkoutSessionController.java` | 43–49 | `POST /api/workouts/{sessionId}/log` |
| 6 | `WorkoutSessionService.java` | 108–113 | Si ese `clientId` ya existe, devuelve la serie que había: **no la duplica** |
| 7 | `WorkoutSessionService.java` | 387–393 | `getSessionValidated`: comprueba que la sesión es tuya (404 si no) |
| 8 | `WorkoutSessionService.java` | 142 | `saveAndFlush` para que `@CreationTimestamp` rellene la hora en la respuesta |

**La frase clave:** «La garantía de que no se duplica no es un `if`: es un **índice único** sobre `client_id` en la base de datos (migración V4). Aunque lleguen dos peticiones iguales a la vez, la base rechaza la segunda».

---

## 5. Si te piden algo concreto: dónde está

| Te piden… | Abre | Línea |
|---|---|---|
| «¿Dónde se pone el token?» | `auth.interceptor.ts` | 61–64 |
| «¿Dónde se renueva el token?» | `auth.interceptor.ts` / `auth.service.ts` | 107–112 / 54–67 |
| «¿Dónde se protegen las rutas del frontend?» | `auth.guard.ts` + `app.routes.ts` (`canActivate`) | 15 |
| «¿Dónde se protegen los endpoints?» | `SecurityConfig.java` | 92–104 |
| «¿Dónde se valida el token?» | `JwtAuthenticationFilter.java` | 27–56 |
| «Muéstrame una transacción» | `RoutineService.java` | 54 |
| «Muéstrame una consulta JPQL» | `RoutineRepository.java` o `WorkoutSessionRepository.java` (`findCalendarRows`) | 44–47 |
| «¿Dónde están los roles?» | `Role.java` + `User.java` (`getAuthorities` → `ROLE_USER`) | — |
| «¿Dónde se manejan los errores?» | `GlobalExceptionHandler.java` / `auth.interceptor.ts` (`mensajeDeError`) | 36, 76, 126 / 16 |
| «¿Dónde está CORS?» | `SecurityConfig.java` (`corsConfigurationSource`) | 110 |
| «¿Dónde se conecta a la base?» | `application.yml` (`spring.datasource`, `ddl-auto: validate`) | — |
| «Un formulario reactivo» | `onboarding.ts` (`this.fb.group`) | `ngOnInit` |
| «Comunicación entre componentes» | `exercise-item.ts` (`@Input`, `@Output`) | 117–127 |
| «Un pipe propio» | `shared/pipes/peso.pipe.ts` | — |
| «La URL del backend» | `environments/environment.ts` y `environment.prod.ts` | — |

---

## 6. Preguntas que te pueden hacer (respuesta corta)

**¿Qué es un Observable y por qué hay que suscribirse?**
Es un flujo de datos que llega en el futuro, como la respuesta HTTP. Es «perezoso»: la petición no sale hasta que alguien hace `subscribe`, y ahí dices qué hacer con la respuesta (`next`) y con el error (`error`).

**¿Diferencia entre interceptor y guard?**
El guard decide si se puede **entrar a una pantalla** (frontend). El interceptor actúa sobre **cada petición HTTP**: pone el token y trata los errores.

**¿Por qué el usuario no va en el JSON?**
Porque se sacaría de algo que el cliente puede manipular. Sale del token, que está firmado por el servidor, mediante `@AuthenticationPrincipal`.

**¿Qué pasa si la transacción falla a mitad?**
Se hace *rollback*: se deshacen todas las escrituras del método. Lo comprobamos en Postman (carpeta 11) y con SQL: la «Rutina imposible» no aparece.

**¿Diferencia entre JPQL y SQL?**
JPQL usa entidades y atributos (`Routine r`, `r.user.id`); SQL usa tablas y columnas (`routines`, `user_id`). Hibernate traduce JPQL al SQL de PostgreSQL.

**¿Por qué responden 404 y no 403 con una rutina ajena?**
Un 403 confirmaría que ese id existe. El 404 no da ninguna información.

**¿Qué es standalone?**
Un componente que declara en `imports` lo que usa, sin necesitar un `NgModule`. Toda la app es así y arranca con `bootstrapApplication`.

**¿Por qué el token dura solo una hora?**
Si alguien lo roba, solo le sirve una hora. Para no pedir la contraseña cada hora está el token de refresco, que se renueva solo en el interceptor.

**¿Por qué hay un solo rol?**
NexLift tiene un único tipo de actor: quien entrena. No hay panel de administración ni nadie que vea datos de otros. Los permisos se aplican por propiedad: cada consulta se filtra por el usuario del token. Si en el futuro se gestiona el catálogo desde la API, ese sería el primer motivo para un rol ADMIN.

**¿Qué pasa si recargo `/rutinas` en producción?**
nginx tiene `try_files ... /index.html`: devuelve la app y el router de Angular muestra la pantalla.

**¿Por qué los pesos están siempre en kg?**
La base guarda en métrico; `PesoPipe` convierte a libras solo para mostrarlo, según la preferencia de la persona.

---

## 7. Si te quedas en blanco

- **Frase puente:** «Déjeme seguir la petición»: pon el cursor sobre el método y pulsa `F12`. El propio código te lleva al siguiente paso.
- **Si no encuentras algo:** `Ctrl+Shift+F` y busca la URL (por ejemplo, `"/log"`) o el nombre del método. Busca con calma; es mejor que inventar.
- **Si no sabes una respuesta:** «No lo recuerdo de memoria, pero está en…» y muéstralo. Enseñar dónde está vale más que una respuesta de memoria.
- **No leas el código línea por línea.** Señala con el cursor la línea importante y explica la idea.

---

## 8. Plan de tiempo (si te dan unos 5 minutos)

| Tiempo | Qué muestras |
|---|---|
| 0:00 – 0:30 | Demo: guardar una rutina con la pestaña Red abierta (paso 7) |
| 0:30 – 1:30 | Frontend: plantilla → componente → servicio → interceptor (pasos 1, 2, 4 y 6) |
| 1:30 – 2:30 | Seguridad: filtro JWT y controlador (pasos 8 y 9) |
| 2:30 – 4:00 | Servicio `@Transactional`, JPQL y cascada (pasos 11, 12 y 13) |
| 4:00 – 5:00 | La vuelta y un error: título vacío → 400 → mensaje en pantalla (pasos 10 y 14) |

**Consejo final:** practícalo una vez en voz alta con el cronómetro. Si sabes de memoria el **orden de los archivos**, lo demás sale solo.
