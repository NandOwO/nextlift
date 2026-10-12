package com.nexlift.api.models;

/**
 * El único rol que existe en NexLift.
 *
 * <p>Aquí había también un {@code ADMIN} que no se asignaba nunca, no protegía
 * ninguna ruta y no aparecía en ninguna comprobación: código muerto que hacía
 * parecer que faltaba por terminar un control de acceso por roles. Se quita,
 * porque un solo rol deliberado se defiende mejor que un segundo rol de adorno.
 *
 * <p><b>El control de acceso de esta aplicación no es por rol, es por propiedad
 * del recurso.</b> Todas las personas que usan NexLift pueden hacer lo mismo;
 * lo que cambia es sobre qué datos. Una rutina, una sesión de entrenamiento o
 * un registro de peso pertenecen a quien los creó, y cada consulta se acota por
 * el usuario autenticado: no existe forma de nombrar el recurso de otra persona
 * y que te lo devuelvan. No hay un panel de administración ni nadie que vea los
 * datos de los demás, así que un rol elevado no tendría a qué dar acceso.
 *
 * <p>Si algún día hace falta mantener el catálogo de ejercicios desde la API
 * —hoy se corrige con migraciones de Flyway—, ese sería el primer permiso que
 * justificaría un segundo rol. Mientras tanto, el enum tiene un solo valor a
 * propósito: se conserva porque {@code User.getAuthorities()} lo convierte en
 * la autoridad {@code ROLE_USER} que Spring Security espera.
 */
public enum Role {
    USER
}
