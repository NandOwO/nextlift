package com.nexlift.api.exceptions;

import org.springframework.http.HttpStatus;
import org.springframework.http.ProblemDetail;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.validation.FieldError;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;
import org.springframework.web.multipart.MaxUploadSizeExceededException;
import org.springframework.web.servlet.NoHandlerFoundException;
import org.springframework.web.servlet.resource.NoResourceFoundException;

import java.sql.SQLException;
import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.Map;

/**
 * Traduce las excepciones de la aplicacion a respuestas HTTP.
 * <p>
 * Antes todo salia como 400: "no encontrado", "no autorizado" y "email duplicado"
 * eran indistinguibles para el cliente, y el interceptor del frontend no podia
 * decidir si cerrar sesion o mostrar un mensaje. Ahora cada caso tiene su codigo.
 * <p>
 * El cuerpo es un {@code ProblemDetail} (RFC 7807), el formato estandar de Spring:
 * <pre>{ "status": 404, "title": "...", "detail": "...", "timestamp": "..." }</pre>
 */
@RestControllerAdvice
public class GlobalExceptionHandler {

    @ExceptionHandler(NotFoundException.class)
    public ProblemDetail handleNotFound(NotFoundException ex) {
        return problem(HttpStatus.NOT_FOUND, "Recurso no encontrado", ex.getMessage());
    }

    @ExceptionHandler(ForbiddenException.class)
    public ProblemDetail handleForbidden(ForbiddenException ex) {
        return problem(HttpStatus.FORBIDDEN, "Operación no permitida", ex.getMessage());
    }

    @ExceptionHandler(ConflictException.class)
    public ProblemDetail handleConflict(ConflictException ex) {
        return problem(HttpStatus.CONFLICT, "Conflicto con el estado actual", ex.getMessage());
    }

    @ExceptionHandler(BadRequestException.class)
    public ProblemDetail handleBadRequest(BadRequestException ex) {
        return problem(HttpStatus.BAD_REQUEST, "Datos inválidos", ex.getMessage());
    }

    /**
     * Sesión que ya no vale (token de refresco caducado o revocado). El 401 es lo
     * que hace que el cliente cierre la sesión y vuelva al login, a diferencia
     * del 403, que significa "esto no es tuyo" y se queda en la pantalla.
     */
    @ExceptionHandler(UnauthorizedException.class)
    public ProblemDetail handleUnauthorized(UnauthorizedException ex) {
        return problem(HttpStatus.UNAUTHORIZED, "Sesión no válida", ex.getMessage());
    }

    @ExceptionHandler(BadCredentialsException.class)
    public ProblemDetail handleBadCredentials(BadCredentialsException ex) {
        return problem(HttpStatus.UNAUTHORIZED, "Credenciales incorrectas",
                "El correo o la contraseña no son correctos.");
    }

    /**
     * Errores de Bean Validation. Se devuelve el detalle campo a campo para que
     * el formulario pueda marcar exactamente el que falla.
     */
    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ProblemDetail handleValidation(MethodArgumentNotValidException ex) {
        Map<String, String> errores = new LinkedHashMap<>();
        ex.getBindingResult().getAllErrors().forEach(error -> {
            String campo = (error instanceof FieldError fe) ? fe.getField() : error.getObjectName();
            errores.put(campo, error.getDefaultMessage());
        });

        ProblemDetail problem = problem(HttpStatus.BAD_REQUEST, "Datos inválidos",
                "Revisa los campos marcados.");
        problem.setProperty("errors", errores);
        return problem;
    }

    @ExceptionHandler(MaxUploadSizeExceededException.class)
    public ProblemDetail handleUploadTooLarge(MaxUploadSizeExceededException ex) {
        return problem(HttpStatus.PAYLOAD_TOO_LARGE, "Archivo demasiado grande",
                "La imagen supera el máximo de 5 MB.");
    }

    @ExceptionHandler(MethodArgumentTypeMismatchException.class)
    public ProblemDetail handleTypeMismatch(MethodArgumentTypeMismatchException ex) {
        return problem(HttpStatus.BAD_REQUEST, "Parámetro inválido",
                "El valor de '" + ex.getName() + "' no tiene el formato esperado.");
    }

    @ExceptionHandler(HttpMessageNotReadableException.class)
    public ProblemDetail handleUnreadable(HttpMessageNotReadableException ex) {
        return problem(HttpStatus.BAD_REQUEST, "Petición ilegible",
                "El cuerpo de la petición no tiene el formato esperado.");
    }

    @ExceptionHandler(IllegalArgumentException.class)
    public ProblemDetail handleIllegalArgument(IllegalArgumentException ex) {
        return problem(HttpStatus.BAD_REQUEST, "Datos inválidos", ex.getMessage());
    }

    /**
     * La base rechaza la escritura: clave ajena, unicidad o un NOT NULL.
     *
     * Sin esto lo recogia el catch-all y salia un 500 "error interno", que es
     * mentira: el servidor esta bien y quien se equivoco fue quien llamo. Crear
     * una rutina apuntando a un ejercicio que no existe devolvia 500, cuando es
     * un 400 de manual.
     *
     * Se mira el SQLState de PostgreSQL y no el texto del mensaje, porque el
     * texto cambia con la version del driver y con el idioma del servidor.
     * El detalle que se devuelve no incluye el nombre de la restriccion ni el
     * SQL: eso describe el esquema por dentro y no es asunto de quien llama.
     */
    @ExceptionHandler(DataIntegrityViolationException.class)
    public ProblemDetail handleIntegridad(DataIntegrityViolationException ex) {
        String estado = sqlState(ex);
        return switch (estado == null ? "" : estado) {
            case "23503" -> problem(HttpStatus.BAD_REQUEST, "Referencia inválida",
                    "Alguno de los elementos que has indicado no existe.");
            case "23505" -> problem(HttpStatus.CONFLICT, "Conflicto con el estado actual",
                    "Ya existe un registro con esos datos.");
            case "23502" -> problem(HttpStatus.BAD_REQUEST, "Datos inválidos",
                    "Falta un campo obligatorio.");
            case "23514" -> problem(HttpStatus.BAD_REQUEST, "Datos inválidos",
                    "Alguno de los valores está fuera de lo permitido.");
            default -> problem(HttpStatus.CONFLICT, "Conflicto con el estado actual",
                    "La operación choca con los datos que ya hay guardados.");
        };
    }

    /** Baja por la cadena de causas hasta la SQLException, que es la que trae el estado. */
    private static String sqlState(Throwable t) {
        for (Throwable c = t; c != null; c = c.getCause()) {
            if (c instanceof SQLException sql && sql.getSQLState() != null) {
                return sql.getSQLState();
            }
            if (c.getCause() == c) break;
        }
        return null;
    }

    /**
     * Ruta que no existe. Sin este handler la recogia el catch-all de abajo y una
     * URL mal escrita salia como 500 "error interno", cuando el servidor esta
     * perfectamente: simplemente ahi no hay nada.
     */
    @ExceptionHandler({NoHandlerFoundException.class, NoResourceFoundException.class})
    public ProblemDetail handleNoHandler(Exception ex) {
        return problem(HttpStatus.NOT_FOUND, "Recurso no encontrado",
                "Esa dirección no existe en la API.");
    }

    /**
     * Spring Security lanza esto desde dentro del controlador. Sin este handler
     * lo recogeria el catch-all de abajo y saldria como 500 en vez de 403.
     */
    @ExceptionHandler(AccessDeniedException.class)
    public ProblemDetail handleAccessDenied(AccessDeniedException ex) {
        return problem(HttpStatus.FORBIDDEN, "Operación no permitida",
                "No tienes permiso para hacer esto.");
    }

    /**
     * Red de seguridad. A diferencia de antes, NO devuelve el mensaje interno:
     * un fallo inesperado puede llevar detalles del esquema o de la conexion.
     */
    @ExceptionHandler(Exception.class)
    public ProblemDetail handleUnexpected(Exception ex) {
        return problem(HttpStatus.INTERNAL_SERVER_ERROR, "Error interno",
                "Algo ha fallado por nuestra parte. Inténtalo de nuevo en unos segundos.");
    }

    private ProblemDetail problem(HttpStatus status, String title, String detail) {
        ProblemDetail problem = ProblemDetail.forStatusAndDetail(status, detail);
        problem.setTitle(title);
        problem.setProperty("timestamp", Instant.now());
        return problem;
    }
}
