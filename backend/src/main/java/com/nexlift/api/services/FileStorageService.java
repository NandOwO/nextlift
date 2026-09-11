package com.nexlift.api.services;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.servlet.support.ServletUriComponentsBuilder;

import java.io.IOException;
import java.io.InputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.util.Map;
import java.util.UUID;

@Service
public class FileStorageService {

    /** Tamano maximo aceptado, en bytes. Coincide con spring.servlet.multipart.max-file-size. */
    private static final long MAX_FILE_SIZE_BYTES = 5L * 1024 * 1024;

    /**
     * Tipos permitidos y la extension que se les asigna.
     * <p>
     * La extension SIEMPRE sale de aqui, nunca del nombre que envia el cliente:
     * un fichero llamado "foto.jpg.html" no debe acabar servido como HTML.
     */
    private static final Map<String, String> ALLOWED_TYPES = Map.of(
            "image/jpeg", ".jpg",
            "image/png", ".png",
            "image/webp", ".webp"
    );

    private final Path fileStorageLocation;

    public FileStorageService(@Value("${file.upload-dir:uploads}") String uploadDir) {
        this.fileStorageLocation = Paths.get(uploadDir).toAbsolutePath().normalize();
        try {
            Files.createDirectories(this.fileStorageLocation);
        } catch (Exception ex) {
            throw new RuntimeException("No se pudo crear el directorio de subidas.", ex);
        }
    }

    public String storeFile(MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw new IllegalArgumentException("No se recibio ningun fichero.");
        }
        if (file.getSize() > MAX_FILE_SIZE_BYTES) {
            throw new IllegalArgumentException("La imagen supera el maximo de 5 MB.");
        }

        // El contenido manda sobre lo que declare el cliente: se leen los
        // primeros bytes y se comprueba que la firma sea la de una imagen.
        String detectedType = detectImageType(file);
        if (detectedType == null || !ALLOWED_TYPES.containsKey(detectedType)) {
            throw new IllegalArgumentException("Formato no admitido. Solo se aceptan JPG, PNG y WebP.");
        }

        String fileName = UUID.randomUUID() + ALLOWED_TYPES.get(detectedType);
        Path targetLocation = this.fileStorageLocation.resolve(fileName).normalize();

        // Defensa contra path traversal: el destino debe quedar dentro del directorio.
        if (!targetLocation.startsWith(this.fileStorageLocation)) {
            throw new IllegalArgumentException("Ruta de destino invalida.");
        }

        try (InputStream in = file.getInputStream()) {
            Files.copy(in, targetLocation, StandardCopyOption.REPLACE_EXISTING);
        } catch (IOException ex) {
            throw new RuntimeException("No se pudo guardar la imagen. Intentalo de nuevo.", ex);
        }

        return ServletUriComponentsBuilder.fromCurrentContextPath()
                .path("/uploads/")
                .path(fileName)
                .toUriString();
    }

    /**
     * Devuelve el tipo MIME deducido de los magic bytes del fichero,
     * o {@code null} si no corresponde a ninguna imagen admitida.
     */
    private String detectImageType(MultipartFile file) {
        byte[] head = new byte[12];
        try (InputStream in = file.getInputStream()) {
            if (in.readNBytes(head, 0, 12) < 12) {
                return null;
            }
        } catch (IOException ex) {
            return null;
        }

        // JPEG: FF D8 FF
        if ((head[0] & 0xFF) == 0xFF && (head[1] & 0xFF) == 0xD8 && (head[2] & 0xFF) == 0xFF) {
            return "image/jpeg";
        }
        // PNG: 89 50 4E 47 0D 0A 1A 0A
        if ((head[0] & 0xFF) == 0x89 && head[1] == 'P' && head[2] == 'N' && head[3] == 'G'
                && (head[4] & 0xFF) == 0x0D && (head[5] & 0xFF) == 0x0A
                && (head[6] & 0xFF) == 0x1A && (head[7] & 0xFF) == 0x0A) {
            return "image/png";
        }
        // WebP: "RIFF" .... "WEBP"
        if (head[0] == 'R' && head[1] == 'I' && head[2] == 'F' && head[3] == 'F'
                && head[8] == 'W' && head[9] == 'E' && head[10] == 'B' && head[11] == 'P') {
            return "image/webp";
        }
        return null;
    }
}
