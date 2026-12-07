# Despliegue de NexLift en un servidor propio

Este documento describe cómo se llevó a cabo el despliegue de NexLift en un
servidor propio, qué decisiones se tomaron y qué incidencias aparecieron. No es
un tutorial: es el registro de cómo quedó montado el sistema, para que pueda
reproducirse o retomarse.

La aplicación se sirve bajo un único dominio. El certificado TLS lo gestiona un
proxy inverso delante de los contenedores.

```
internet ──▶ router :80/:443 ──▶ proxy inverso ──▶ frontend :80 ──┬── /        Angular
                                                                   └── /api/*   backend :8081
                                                                                     │
                                                                                     ▼
                                                                         PostgreSQL (Supabase)
```

---

## 1. Decisiones de arquitectura

### Un solo dominio

El frontend y la API comparten origen: el nginx del contenedor del frontend actúa
como proxy inverso hacia el backend en `/api/`. El navegador nunca habla
directamente con la API.

La alternativa —un subdominio para la API— habría exigido configurar CORS en
producción, gestionar un segundo certificado y abrir el backend al exterior. Con
un solo dominio no hay peticiones entre orígenes distintos y desaparece una clase
entera de problemas.

### El backend no publica su puerto

Solo el contenedor del frontend expone un puerto al servidor; el backend es
alcanzable únicamente desde la red interna de Docker.

No es una decisión estética. El límite de intentos de inicio de sesión cuenta por
IP, y para conocerla el backend confía en la cabecera `X-Forwarded-For` que le
pasa el proxy. Si su puerto estuviera abierto, cualquiera podría enviar esa
cabecera inventada y saltarse el límite con un número ilimitado de intentos.

### Imágenes en dos etapas

Cada componente se empaqueta con un Dockerfile de dos etapas, porque lo que hace
falta para compilar no hace falta para ejecutar:

| | Etapa de compilación | Imagen final | Tamaño |
|---|---|---|---|
| backend | `eclipse-temurin:21-jdk-alpine` + Maven | `eclipse-temurin:21-jre-alpine` | ~250 MB |
| frontend | `node:22-alpine` + pnpm | `nginx:1.27-alpine` | ~50 MB |

El backend corre con un usuario sin privilegios, `MaxRAMPercentage=75` y un
healthcheck contra `/actuator/health`. En el frontend, las dependencias se
descargan en una capa anterior a la copia del código, de modo que cambiar una
clase no obliga a repetir la descarga completa.

---

## 2. Preparación del servidor

El servidor necesitaba tres cosas, todas previas al despliegue:

1. **Docker**, que ya estaba instalado.
2. **Un proxy inverso** con los puertos 80 y 443 del router redirigidos hacia él,
   encargado de la terminación TLS.
3. **Un dominio dinámico** apuntando a la IP pública, con su cliente de
   actualización activo, porque la IP doméstica cambia.

No hizo falta instalar nada más. En particular **no se instaló git en el
servidor**: se intentó, y el gestor de paquetes advirtió de que para resolver las
dependencias tendría que eliminar `ctdb`, el demonio de clúster de Samba. En un
servidor de archivos eso toca la pila de compartición, así que se descartó.

### Transferencia de archivos

El código se llevó al servidor **transfiriendo un archivo comprimido**, no
clonando el repositorio. Para generarlo se usó `git archive`, que empaqueta
exactamente los ficheros versionados:

```bash
git archive --format=tar.gz -o nexlift-despliegue.tar.gz HEAD
```

Son 1,1 MB y 394 ficheros: sin `node_modules`, sin `target/`, sin el historial de
git y sin los entregables del curso. Tampoco viaja ningún `.env`, porque están
excluidos del repositorio: las credenciales se escriben directamente en el
servidor.

Para actualizar basta con repetir el proceso: generar el paquete, transferirlo y
reconstruir. No hace falta git en el servidor en ningún momento.

---

## 3. Configuración

Dos ficheros, ninguno versionado.

**`backend/.env`** — credenciales de la base y clave de firma:

```
DB_URL=jdbc:postgresql://<host>:5432/postgres?sslmode=require
DB_USERNAME=
DB_PASSWORD=
JWT_SECRET=                 # generada con: openssl rand -base64 48
CORS_ALLOWED_ORIGINS=
```

La `JWT_SECRET` de producción se generó nueva, distinta de la de desarrollo. El
efecto práctico es que las sesiones abiertas en desarrollo dejan de valer, que es
justamente lo que se busca.

**`.env`** en la raíz — variables del `docker-compose.yml`:

```
PUBLIC_URL=https://<dominio>        # sin barra final
HOST_PORT=8095                      # puerto del servidor donde escucha el frontend
```

`PUBLIC_URL` alimenta la configuración de CORS y **sobrescribe** lo que haya en
`backend/.env`. Si no se define, el compose cae en un valor por defecto de
`localhost`, y entonces el navegador bloquea todas las llamadas a la API aunque
el backend esté perfectamente.

### Puesta en marcha

```bash
docker compose up -d --build
docker compose ps                   # ambos "healthy" en torno a un minuto
```

La primera construcción tarda varios minutos: compila Angular y Maven desde cero.
Las migraciones de Flyway se aplican solas al arrancar el backend. Las fotos de
perfil viven en el volumen `uploads` y sobreviven a cada reconstrucción.

### Proxy inverso

El host configurado quedó así:

| Campo | Valor |
|---|---|
| Dominio | el dominio dinámico |
| Esquema | `http` |
| Destino | IP del servidor, puerto `HOST_PORT` |
| TLS | certificado Let's Encrypt, con redirección forzada a HTTPS y HTTP/2 |

El esquema hacia el contenedor es **`http`** y no `https`: el TLS termina en el
proxy, y el nginx del frontend habla en claro por la red interna. Configurarlo
como `https` provoca un 502, porque el proxy intentaría un handshake TLS contra
un servidor que no lo espera.

No hace falta una regla aparte para `/api`: el contenedor del frontend ya reenvía
esa ruta al backend.

**HTTPS no es opcional en este proyecto.** Sin certificado no hay service worker,
y sin service worker no hay instalación como aplicación ni funcionamiento sin red.

---

## 4. Incidencias durante el despliegue

Todas aparecieron solo al desplegar. Ninguna se reproducía con el servidor de
desarrollo, y esa es justamente la razón de dejarlas por escrito.

### Puerto ocupado

El primer arranque falló con `Bind for 0.0.0.0:8090 failed: port is already
allocated`. El puerto elegido lo usaba otro contenedor del servidor que llevaba
semanas funcionando. Se cambió `HOST_PORT`.

El fallo dejó además el contenedor del frontend creado pero sin conectar a la red
interna, porque el error ocurrió durante el montaje de red. En el siguiente
intento, compose se limitó a **arrancarlo** en lugar de recrearlo, y nginx murió
con `host not found in upstream "backend"`: resuelve los nombres de los upstream
al cargar la configuración, y sin red no resolvía nada. La cura fue `docker
compose down` y volver a levantar, en vez de recrear un solo servicio.

### Permisos: nginx no podía leer las imágenes

Ni el logo, ni los iconos, ni las imágenes de los ejercicios se mostraban. En la
consola del navegador solo aparecía `FetchEvent ... resulted in a network error
response`, que apunta al service worker y no a la causa.

Los workers de nginx corren como usuario `nginx`, no como root. El JavaScript y el
CSS los genera el compilador dentro del contenedor y salen legibles, pero lo que
está en `public/` se copia **con los permisos del host**. Al extraer el paquete en
un recurso compartido del servidor, los ficheros quedaron en `770 root:root`, y
nginx respondía **403** a cada imagen.

Dos cosas encadenadas disfrazaron la causa: `try_files` evitaba que un fichero
ilegible diera un 404 limpio, y el service worker, al no poder validar el hash del
asset, convertía el 403 en un error genérico.

Se corrigió en el Dockerfile, no en el servidor, para que la imagen deje de
depender de los permisos de quien la construya:

```dockerfile
RUN chmod -R a+rX /usr/share/nginx/html
```

### La política de seguridad de contenido bloqueaba los recursos externos

Resuelto lo anterior, las imágenes de los ejercicios seguían sin cargar, ahora con
un mensaje explícito: `Refused to connect ... violates connect-src 'self'`.

La causa es el service worker. Intercepta todas las peticiones y las reemite con
`fetch()` desde su propio contexto, donde gobierna `connect-src`. Con el service
worker activo, **cualquier** recurso externo acaba siendo un `fetch`, aunque en la
página fuera un `<img>` o una fuente. Por eso no bastaba con `img-src` ni con
`font-src`, que ya los permitían.

Se añadieron a `connect-src` los tres orígenes externos que usa la aplicación —el
almacenamiento de imágenes y los dos de Google Fonts— en lugar de un comodín.

### Otras tres, detectadas al empaquetar

| Problema | Causa y solución |
|---|---|
| Las cabeceras de seguridad no llegaban | En nginx, un `add_header` dentro de un `location` anula los heredados del `server`; no los suma. Se trasladaron a un fragmento que se incluye donde hace falta. |
| El service worker no se actualizaba | La regla de caché larga para estáticos capturaba también `ngsw-worker.js`. Su regla se colocó antes, porque nginx aplica la primera que coincide. |
| El servidor rechazaba su propio origen | El proxy reenviaba el origen con `$host`, que no incluye el puerto. Se pasó a `$http_host` y se configuró `forward-headers-strategy: framework`. |

---

## 5. La aplicación instalable

No hay APK ni tienda: la web **es** la aplicación. Con HTTPS y el service worker,
Android e iOS ofrecen instalarla, y una vez instalada abre a pantalla completa,
con su icono y sin barra de navegador.

- En **Inicio** aparece una invitación a instalarla a partir de la tercera visita
  desde un móvil, y puede descartarse.
- En **Ajustes** hay una entrada fija, para quien la busque.
- Al desplegar una versión nueva, a quien tenga la aplicación abierta le aparece
  una barra con un botón. No se recarga sola: hacerlo en mitad de una serie
  perdería lo que esté escrito, y durante un entrenamiento ni siquiera se ofrece.

---

## 6. Actualizar

```bash
# en el equipo de desarrollo
git archive --format=tar.gz -o nexlift-despliegue.tar.gz HEAD

# en el servidor, tras transferir y extraer el paquete
docker compose up -d --build
```

Las migraciones se aplican solas. El volumen `uploads` no se toca.

---

## 7. Comprobaciones y problemas frecuentes

Verificación desde el propio servidor, antes de mirar el proxy o el router:

```bash
curl -s  http://localhost:<HOST_PORT>/actuator/health   # {"groups":[...],"status":"UP"}
curl -sI http://localhost:<HOST_PORT>/ | head -1        # 200
```

Si esas dos responden, lo que falle a partir de ahí es del proxy o de la red, no
de la aplicación.

| Síntoma | Causa habitual |
|---|---|
| 502 desde el dominio | El puerto de destino del proxy no coincide con `HOST_PORT`, o el contenedor del frontend está reiniciándose. `docker logs nexlift-frontend` |
| El inicio de sesión falla con error de red | `PUBLIC_URL` no coincide con el dominio real. Debe ser exactamente lo de la barra de direcciones, con `https://` |
| El backend aparece `unhealthy` | Casi siempre una variable vacía en `backend/.env`. Spring no arranca sin `DB_URL` ni `JWT_SECRET`, a propósito. `docker compose logs backend` |
| `tenant or user not found` en el log | El proyecto de Supabase está pausado: el plan gratuito pausa a los 7 días sin uso. Reanudarlo desde su panel y esperar un par de minutos, porque tarda en aceptar conexiones aunque el panel lo dé por activo |
| Las fotos salen con una URL interna | Falta `X-Forwarded-Host` en el proxy |
| Los cambios no se ven tras actualizar | Es lo esperado: el service worker sirve la versión anterior hasta que se pulsa «Actualizar». Para forzarlo: *Application → Service Workers → Unregister* |

Al depurar cualquier problema de recursos conviene desregistrar el service worker
primero. Guarda en caché las respuestas fallidas, de modo que se puede arreglar el
servidor y seguir viendo exactamente los mismos errores.
