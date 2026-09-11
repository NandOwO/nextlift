package com.nexlift.api.security;

import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockFilterChain;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;
import tools.jackson.databind.json.JsonMapper;

import static org.assertj.core.api.Assertions.assertThat;

class RateLimitFilterTest {

    private final RateLimitFilter filtro = new RateLimitFilter(JsonMapper.builder().build());

    private MockHttpServletResponse pedir(String metodo, String ruta, String ip) throws Exception {
        MockHttpServletRequest req = new MockHttpServletRequest(metodo, ruta);
        req.setRequestURI(ruta);
        req.setRemoteAddr(ip);
        MockHttpServletResponse res = new MockHttpServletResponse();
        filtro.doFilter(req, res, new MockFilterChain());
        return res;
    }

    @Test
    void elUndecimoIntentoDeLoginEnUnMinutoRecibe429() throws Exception {
        for (int i = 1; i <= 10; i++) {
            assertThat(pedir("POST", "/api/auth/login", "10.0.0.1").getStatus())
                    .as("intento %d", i).isEqualTo(200);
        }
        MockHttpServletResponse bloqueado = pedir("POST", "/api/auth/login", "10.0.0.1");

        assertThat(bloqueado.getStatus()).isEqualTo(429);
        assertThat(bloqueado.getHeader("Retry-After")).isNotBlank();
        assertThat(bloqueado.getContentType()).startsWith("application/problem+json");
        assertThat(bloqueado.getContentAsString()).contains("Demasiados intentos");
    }

    @Test
    void elCupoEsPorIp() throws Exception {
        for (int i = 0; i < 10; i++) pedir("POST", "/api/auth/login", "10.0.0.1");

        assertThat(pedir("POST", "/api/auth/login", "10.0.0.1").getStatus()).isEqualTo(429);
        assertThat(pedir("POST", "/api/auth/login", "10.0.0.2").getStatus()).isEqualTo(200);
    }

    @Test
    void loginYRegistroTienenCuposSeparados() throws Exception {
        for (int i = 0; i < 10; i++) pedir("POST", "/api/auth/login", "10.0.0.1");

        assertThat(pedir("POST", "/api/auth/login", "10.0.0.1").getStatus()).isEqualTo(429);
        assertThat(pedir("POST", "/api/auth/register", "10.0.0.1").getStatus()).isEqualTo(200);
    }

    @Test
    void elRestoDeLaApiNoSeLimita() throws Exception {
        for (int i = 0; i < 50; i++) {
            assertThat(pedir("GET", "/api/routines", "10.0.0.1").getStatus()).isEqualTo(200);
            assertThat(pedir("POST", "/api/auth/refresh", "10.0.0.1").getStatus()).isEqualTo(200);
        }
    }
}
