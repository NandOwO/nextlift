# NexLift

Aplicación web para planificar rutinas de gimnasio, registrar las series mientras
entrenas y ver si de verdad estás progresando.

El problema que resuelve es concreto: quien entrena anota sus series en un cuaderno
o no las anota, y sin registro no hay forma de aplicar sobrecarga progresiva, que es
el principio que hace que el entrenamiento dé resultados. Registrar una serie tiene
que costar menos que el descanso entre ellas, o no se hace.

---

## Qué hace

**Te monta la rutina.** A partir de tu peso, altura, experiencia, objetivo y días
disponibles, genera un plan completo con sus días y ejercicios. Ningún día sale
vacío: siembra primero un ejercicio de cada patrón de movimiento de la zona.

**Te acompaña serie a serie.** El peso y las repeticiones de la vez anterior vienen
precargados, así que normalmente basta con confirmar. Temporizador de descanso entre
series, sugerencia de carga para la siguiente sesión y ficha de cada ejercicio con
la técnica paso a paso y los músculos que trabaja.

**Funciona sin cobertura.** Muchos gimnasios están en sótanos. Si se cae la red, las
series se guardan en el dispositivo y se sincronizan solas al volver. Cada serie
lleva un identificador propio, de modo que reenviarla no la duplica.

**Te enseña el progreso.** Volumen por semana, evolución de cada ejercicio, mapa de
los músculos trabajados y qué llevas tiempo sin tocar, marcas personales, peso
corporal y porcentaje de grasa.

**Se instala en el móvil.** Es una PWA: se añade a la pantalla de inicio y se abre
sin la barra del navegador.

---

## Cómo está construida

Tres capas, desplegables por separado.

| Capa | Tecnología |
|---|---|
| Frontend | Angular 21, componentes standalone, signals, Tailwind CSS y PrimeNG |
| Backend | Java 21, Spring Boot 4.1, Spring Data JPA, Spring Security |
| Base de datos | PostgreSQL 17 (Supabase), esquema versionado con Flyway |

La autenticación es **JWT propio**, emitido y firmado por el backend: un token de
acceso de una hora y uno de refresco de 30 días con rotación y detección de
reutilización. No se usa el servicio de autenticación de Supabase, solo su
PostgreSQL y su almacenamiento de imágenes.

### Estructura

```
backend/src/main/java/com/nexlift/api/
  controllers/   endpoints REST
  services/      lógica de negocio y transacciones
  repositories/  acceso a datos con Spring Data JPA
  models/        entidades JPA
  dtos/          lo que entra y sale por la API
  mappers/       conversión entidad ↔ DTO (MapStruct)
  security/      filtro JWT, emisión de tokens, límite de intentos
  exceptions/    traducción de errores a respuestas RFC 7807

frontend/src/app/
  core/          servicios, interceptor HTTP, guards
  features/      una carpeta por pantalla
  shared/        componentes y utilidades comunes
```

### Control de acceso

No hay roles: todas las personas que usan NexLift pueden lo mismo, y lo que cambia
es sobre qué datos. El acceso se decide **por propiedad del recurso**: ningún
endpoint acepta un identificador de usuario como parámetro, la identidad sale
siempre del token, y pedir un recurso ajeno devuelve 404 —no 403, que confirmaría
que ese identificador existe—.

---

## Ponerla en marcha en local

Hacen falta **Java 21**, **Node 22** con **pnpm**, y una base PostgreSQL accesible.

### Backend

Crea `backend/.env` a partir de `backend/.env.example`:

```
DB_URL=jdbc:postgresql://<host>:5432/postgres?sslmode=require
DB_USERNAME=
DB_PASSWORD=
JWT_SECRET=                      # openssl rand -base64 48
CORS_ALLOWED_ORIGINS=http://localhost:4200
```

```bash
cd backend
./mvnw spring-boot:run           # escucha en el 8081
```

Flyway aplica las migraciones al arrancar. Si la base está dormida, el arranque
reintenta durante un minuto en lugar de rendirse al primer intento.

### Frontend

```bash
cd frontend
pnpm install
pnpm start                       # escucha en el 4200
```

Levanta primero el backend: si no, el inicio de sesión falla con un error de red
que parece de credenciales.

---

## Pruebas

| Nivel | Cantidad | Cómo se ejecuta |
|---|---|---|
| Unitarias del backend | 32 | `cd backend && ./mvnw test` |
| Unitarias del frontend | 11 | `cd frontend && pnpm test` |
| Integración (Postman) | 113 peticiones, 230 comprobaciones | Colección aparte, con newman |

Las de integración se ejecutan contra la base real y cubren el CRUD, la integridad
de la base (unicidad, clave ajena, rollback, cascada) y la seguridad (token
ausente, manipulado, caducado, de otra persona, inyección SQL y límite de intentos).

---

## Despliegue

Dos imágenes Docker y un solo dominio. El proceso seguido y las incidencias que
aparecieron están en [DESPLIEGUE.md](DESPLIEGUE.md).

```bash
cp backend/.env.example backend/.env
cp .env.example .env
docker compose up -d --build
```

---

## Estado

La aplicación está desplegada y en uso. Lo que queda pendiente, por si alguien
retoma el proyecto:

- `V1__baseline.sql` está vacío: las migraciones aplican cambios sobre una base que
  ya existe, pero no la crean desde cero.
- Quedan pares de columnas heredadas que representan lo mismo (`started_at` y
  `start_time`, `session_id` y `workout_session_id`).
- Unos 460 nombres del catálogo de ejercicios arrastran una traducción automática
  defectuosa. El nombre en inglés está intacto, así que el arreglo es mecánico.
- El token de refresco se guarda en `localStorage`; en una cookie `HttpOnly` estaría
  fuera del alcance de JavaScript.
