# syntax=docker/dockerfile:1

# ---------------------------------------------------------------------------
# Etapa 1: compilar. Lleva Maven y el JDK entero, que no hacen falta luego.
# ---------------------------------------------------------------------------
FROM eclipse-temurin:21-jdk-alpine AS build
WORKDIR /src

# Primero solo lo que hace falta para resolver dependencias. Así, mientras el
# pom no cambie, Docker reutiliza esta capa y no vuelve a descargar nada aunque
# se toque el código.
COPY .mvn/ .mvn/
COPY mvnw pom.xml ./
RUN chmod +x mvnw && ./mvnw -q -B dependency:go-offline

COPY src/ src/
# Las pruebas ya corren en el pipeline o en local; aquí solo se empaqueta.
RUN ./mvnw -q -B package -DskipTests

# ---------------------------------------------------------------------------
# Etapa 2: ejecutar. Solo el JRE y el jar.
# ---------------------------------------------------------------------------
FROM eclipse-temurin:21-jre-alpine
WORKDIR /app

# curl para el healthcheck; sin usuario root porque la app no necesita serlo.
RUN apk add --no-cache curl \
    && addgroup -S nexlift && adduser -S nexlift -G nexlift \
    && mkdir -p /app/uploads && chown -R nexlift:nexlift /app

COPY --from=build --chown=nexlift:nexlift /src/target/*.jar app.jar
USER nexlift

EXPOSE 8081

# Docker pregunta cada 30 s; el arranque tarda ~40 s en un NAS, de ahí start-period.
HEALTHCHECK --interval=30s --timeout=5s --start-period=60s --retries=3 \
  CMD curl -fsS http://localhost:8081/actuator/health || exit 1

# -XX:MaxRAMPercentage en lugar de -Xmx: el límite lo pone el compose y la JVM
# se adapta a él, sin repetir el número en dos sitios.
ENTRYPOINT ["java", "-XX:MaxRAMPercentage=75", "-Djava.security.egd=file:/dev/./urandom", "-jar", "app.jar"]
