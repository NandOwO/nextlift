# syntax=docker/dockerfile:1

# ---------------------------------------------------------------------------
# Etapa 1: compilar Angular. Node y pnpm no hacen falta luego.
# ---------------------------------------------------------------------------
FROM node:22-alpine AS build
WORKDIR /src

# pnpm y no npm: es lo que usa el proyecto y el lockfile es de pnpm.
# La versión la fija packageManager en package.json: la misma aquí que en local.
RUN corepack enable

# Dependencias antes que el código: mientras el lockfile no cambie, esta capa
# se reutiliza y no se vuelve a descargar nada.
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN pnpm install --frozen-lockfile

COPY . .
# Producción: environment.prod.ts (API en /api), service worker, hashes.
RUN pnpm exec ng build --configuration production

# ---------------------------------------------------------------------------
# Etapa 2: servir. Solo nginx y los ficheros compilados.
# ---------------------------------------------------------------------------
FROM nginx:1.27-alpine

COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY nginx-seguridad.conf /etc/nginx/snippets/seguridad.conf
# Angular 17+ deja la salida en dist/<proyecto>/browser.
COPY --from=build /src/dist/frontend/browser /usr/share/nginx/html

EXPOSE 80

HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD wget -qO- http://localhost/ > /dev/null || exit 1
