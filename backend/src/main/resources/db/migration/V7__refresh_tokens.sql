-- Tokens de refresco.
--
-- Hasta ahora el JWT de acceso duraba 24 horas y no habia nada mas: en el
-- movil, eso era volver a escribir la contrasena cada dia. Ahora el acceso
-- dura una hora y este token, un mes; cuando el de acceso caduca, el cliente
-- pide otro con este sin molestar a nadie.
--
-- Se guarda el hash SHA-256, no el token: quien lea esta tabla no obtiene
-- nada que pueda usar. Y se rota en cada uso (el usado se revoca y se emite
-- otro), de modo que un token robado deja de valer en cuanto su dueno
-- legitimo lo use, y si lo usa antes el ladron, el dueno se queda fuera y se
-- da cuenta.

CREATE TABLE IF NOT EXISTS refresh_tokens (
    id          uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id     uuid        NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    token_hash  text        NOT NULL UNIQUE,
    expires_at  timestamptz NOT NULL,
    revoked     boolean     NOT NULL DEFAULT false,
    created_at  timestamptz NOT NULL DEFAULT now()
);

-- Cerrar todas las sesiones de un usuario, y la limpieza diaria de caducados.
CREATE INDEX IF NOT EXISTS ix_refresh_tokens_usuario ON refresh_tokens (user_id);
CREATE INDEX IF NOT EXISTS ix_refresh_tokens_caducidad ON refresh_tokens (expires_at);
