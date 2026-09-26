# Desplegar NexLift en el NAS

Dos contenedores y un solo dominio. El TLS lo pone Nginx Proxy Manager (NPM).

```
internet ──▶ router :80/:443 ──▶ NPM ──▶ nexlift-frontend :8080 ──┬── /        Angular
                                                                   └── /api/*   nexlift-backend :8081 (red interna)
```

El backend **no** publica su puerto al exterior: solo el frontend llega a él.
Si 8081 estuviera abierto, cualquiera podría inventarse `X-Forwarded-For` y
saltarse el límite de intentos del login.

## 1. Preparar el NAS (una vez)

1. Docker instalado (Container Manager en Synology, Container Station en QNAP).
2. Nginx Proxy Manager corriendo, con los puertos 80 y 443 del router hacia él.
3. Un dominio de DuckDNS apuntando a tu IP pública, con el cliente de
   actualización de DuckDNS activo (la IP de casa cambia).

## 2. Configurar

```bash
git clone <repo> nexlift && cd nexlift

cp backend/.env.example backend/.env    # BD, JWT_SECRET
cp .env.example .env                    # PUBLIC_URL, HOST_PORT
```

- `backend/.env`: los datos de Supabase y un `JWT_SECRET` nuevo
  (`openssl rand -base64 48`). Nunca el mismo que en desarrollo.
- `.env`: `PUBLIC_URL=https://tu-dominio.duckdns.org` (sin barra final) y el
  puerto del NAS en el que escuchará el frontend.

## 3. Levantar

```bash
docker compose up -d --build
docker compose ps        # los dos "healthy" en ~1 min
```

Comprobación rápida desde el propio NAS:

```bash
curl -s http://localhost:8080/actuator/health     # {"status":"UP"}
curl -sI http://localhost:8080/rutinas | head -1  # 200 (fallback SPA)
```

## 4. Proxy Host en NPM

- Domain: `tu-dominio.duckdns.org`
- Scheme `http`, Forward Host: IP del NAS, Port: el `HOST_PORT` del `.env`
- SSL: pedir certificado Let's Encrypt, **Force SSL** y **HTTP/2** activados
- Websockets: no hace falta

No hay que añadir una *custom location* para `/api`: el contenedor del frontend
ya reenvía esa ruta al backend.

## 5. Actualizar

```bash
git pull
docker compose up -d --build
```

Las fotos de perfil viven en el volumen `uploads` y sobreviven a cada rebuild.
Las migraciones de la base (Flyway) se aplican solas al arrancar el backend.

## Qué hay dentro de cada imagen

| | Base | Tamaño aprox. | Notas |
|---|---|---|---|
| backend | `eclipse-temurin:21-jre-alpine` | ~250 MB | Usuario sin privilegios, `MaxRAMPercentage=75`, healthcheck en `/actuator/health` |
| frontend | `nginx:1.27-alpine` | ~50 MB | Build de producción con service worker, fallback SPA, cabeceras CSP, cache de un año para ficheros con hash |

## La app instalable (PWA)

No hay APK ni tienda: la web **es** la app. Con HTTPS y el service worker,
Android y iOS ofrecen instalarla, y una vez instalada abre a pantalla completa,
con su icono, y funciona sin cobertura.

- En **Inicio** aparece una invitación a instalarla a partir de la tercera
  visita desde un móvil, y se puede descartar.
- En **Ajustes** hay una entrada fija, para quien la busque.
- Cuando despliegas una versión nueva, a quien la tenga abierta le sale una
  barra **«Hay una versión nueva»** con un botón. No se recarga sola: hacerlo
  en mitad de una serie perdería lo que esté escrito. Durante un entrenamiento
  ni siquiera se ofrece.

**HTTPS no es opcional.** Sin certificado no hay service worker, y sin service
worker no hay instalación ni funcionamiento sin red. Con NPM y Let's Encrypt
es un clic.

## Si algo falla

- **Login responde 403 desde el navegador**: `PUBLIC_URL` no coincide con el
  dominio real. Debe ser exactamente lo que sale en la barra de direcciones,
  con `https://` y sin barra final.
- **`docker compose ps` dice `unhealthy` en el backend**: `docker compose logs
  backend`. Casi siempre es una variable del `.env` vacía; Spring no arranca
  sin `DB_URL` o `JWT_SECRET`, a propósito.
- **Las fotos salen con una URL interna** (`http://backend:8081/...`): falta
  la cabecera `X-Forwarded-Host` en NPM. En *Advanced* del Proxy Host:
  `proxy_set_header X-Forwarded-Host $host;`
- **Cambios que no se ven tras actualizar**: es lo esperado. El service worker
  sigue sirviendo la versión anterior hasta que alguien pulsa «Actualizar» en
  la barra que aparece, o hasta la siguiente carga completa. Para forzarlo en
  el navegador: *Application → Service Workers → Unregister*.
- **El backend no arranca y el log dice `tenant or user not found`**: el
  proyecto de Supabase estaba pausado (el plan gratuito pausa a los 7 días sin
  uso). La app reintenta durante un minuto y normalmente se despierta sola; si
  no, entra al panel de Supabase para reactivarlo.
