package com.nexlift.api.dtos;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@AllArgsConstructor
@NoArgsConstructor
public class AuthResponse {
    /** JWT de acceso: dura una hora. Va en la cabecera Authorization. */
    private String token;
    /** Token de refresco: dura un mes y se rota en cada uso. Solo se manda a /auth/refresh y /auth/logout. */
    private String refreshToken;
    private String message;
    private UserDto user;

    @Data
    @Builder
    @AllArgsConstructor
    @NoArgsConstructor
    public static class UserDto {
        private java.util.UUID id;
        private String email;
        private String name;
    }
}
