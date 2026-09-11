# NexLiftApp - Gym Tracker Migration

Este repositorio contiene la nueva versión de NexLiftApp, migrada desde una arquitectura monolítica (Next.js) hacia una arquitectura orientada a microservicios con **Angular 17+** (Frontend) y **Spring Boot 3** (Backend), utilizando **Supabase (PostgreSQL)** como base de datos.

## Arquitectura

* **Frontend:** Angular 17+ (TypeScript, pnpm, CSS Vanilla Premium)
* **Backend:** Java 21, Spring Boot 3, Spring Web MVC, Spring Data JPA, Spring Security (OAuth2)
* **Base de Datos:** PostgreSQL a través de Supabase (conexión JDBC)

## Requisitos Previos

* Node.js v18+ y pnpm instalados (`npm install -g pnpm`)
* Java 21 (JDK) y Maven instalados
* Cuenta en Supabase con los esquemas de tablas originales intactos.

## Configuración y Ejecución

### 1. Configurar el Backend (Spring Boot)

1. Abre el archivo `backend/src/main/resources/application.properties`.
2. Completa los datos de conexión a Supabase:
   ```properties
   spring.datasource.url=jdbc:postgresql://<SUPABASE_HOST>:6543/postgres
   spring.datasource.username=postgres.tu_id_supabase
   spring.datasource.password=TU_PASSWORD_REAL
   ```
3. Completa la URL de tu Supabase para validar los tokens de seguridad JWT:
   ```properties
   spring.security.oauth2.resourceserver.jwt.issuer-uri=https://<SUPABASE_PROJECT_ID>.supabase.co/auth/v1
   ```
4. Ejecuta el servidor:
   ```bash
   cd backend
   mvn spring-boot:run
   ```
   El servidor backend correrá en `http://localhost:8080`.

### 2. Configurar el Frontend (Angular)

1. Abre el archivo `frontend/src/environments/environment.ts`.
2. Configura tus llaves públicas de Supabase:
   ```typescript
   export const environment = {
     production: false,
     supabaseUrl: 'https://<SUPABASE_PROJECT_ID>.supabase.co',
     supabaseKey: 'TU_ANON_KEY'
   };
   ```
3. Instala dependencias y levanta la app:
   ```bash
   cd frontend
   pnpm install
   pnpm run dev
   ```
   El frontend correrá en `http://localhost:4200`.

## Estructura del Código

- `/backend/src/main/java/com/gymapp/model`: Entidades JPA que mapean tu base de datos de Supabase.
- `/backend/src/main/java/com/gymapp/repository`: Interfaces de acceso a datos (Spring Data JPA).
- `/backend/src/main/java/com/gymapp/service`: Lógica de negocio.
- `/backend/src/main/java/com/gymapp/controller`: Controladores REST.
- `/frontend/src/app/core`: Interceptores HTTP (para JWT) y servicios singleton (Auth).
- `/frontend/src/app/features`: Componentes de UI (Dashboard, Routines, etc).
- `/frontend/src/app/shared`: Modelos y utilidades compartidas.
