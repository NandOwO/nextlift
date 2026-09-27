package com.nexlift.api.controllers;

import com.nexlift.api.dtos.ExerciseDetailDto;
import com.nexlift.api.dtos.ExerciseDto;
import com.nexlift.api.services.ExerciseService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.context.request.WebRequest;

import java.time.Duration;
import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/exercises")
@RequiredArgsConstructor
public class ExerciseController {

    private final ExerciseService exerciseService;

    /**
     * El catalogo pesa ~1.300 ejercicios y no cambia entre despliegues, asi que
     * se responde con ETag y Cache-Control: la segunda vez que el cliente pide
     * lo mismo recibe un 304 vacio en lugar de varios cientos de kilobytes.
     */
    @GetMapping
    public ResponseEntity<List<ExerciseDto>> getAllExercises(
            WebRequest request,
            @RequestParam(required = false) String targetMuscle,
            @RequestParam(required = false) String search
    ) {
        if (search != null && !search.isBlank()) {
            // Resultado variable por definicion: sin cache de cliente.
            return ResponseEntity.ok(exerciseService.searchExercises(search));
        }

        List<ExerciseDto> resultado = (targetMuscle != null && !targetMuscle.isBlank())
                ? exerciseService.getExercisesByMuscle(targetMuscle)
                : exerciseService.getAllExercises();

        // ETag DEBIL (prefijo W/) a proposito. Tomcat no comprime una respuesta
        // que lleve un ETag fuerte: al cambiar la codificacion cambiaria la
        // representacion y el ETag dejaria de ser valido. Con uno debil se
        // obtienen las dos cosas, gzip y 304. Aqui es ademas lo correcto:
        // lo que se afirma es "mismo contenido", no "mismos bytes".
        String etag = "W/\"ex-" + resultado.size() + "-" + resultado.hashCode() + "\"";

        // checkNotModified compara con If-None-Match. Si coincide, el cliente
        // ya tiene esta version y basta con un 304 sin cuerpo.
        if (request.checkNotModified(etag)) {
            return ResponseEntity.status(HttpStatus.NOT_MODIFIED).eTag(etag).build();
        }

        return ResponseEntity.ok()
                .eTag(etag)
                .cacheControl(CacheControl.maxAge(Duration.ofHours(6)).cachePrivate())
                .body(resultado);
    }

    /**
     * La ficha de un ejercicio: como se hace, con que y que musculos trabaja.
     * <p>
     * Aparte del listado a proposito: las instrucciones son 515 caracteres de
     * media y en el catalogo entero serian 680 kB de mas en cada carga.
     */
    @GetMapping("/{id}")
    public ResponseEntity<ExerciseDetailDto> getExerciseDetail(@PathVariable UUID id) {
        return ResponseEntity.ok(exerciseService.getExerciseDetail(id));
    }
}
