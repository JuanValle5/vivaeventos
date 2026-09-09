package com.vivaeventos.common.security;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import org.springframework.stereotype.Component;

import javax.crypto.SecretKey;
import java.nio.charset.StandardCharsets;
import java.util.Date;
import java.util.List;
import java.util.Map;

@Component
public class JwtUtils {

    // Clave secreta fija por defecto para desarrollo (en prod se inyecta por ENV)
    private static final String DEFAULT_SECRET = "VivaEventosSecretKeySuperSecureForJwtSigning2026WithSufficientBits!";
    private final SecretKey key;
    private final long expirationMs = 86400000; // 24 horas

    public JwtUtils() {
        this.key = Keys.hmacShaKeyFor(DEFAULT_SECRET.getBytes(StandardCharsets.UTF_8));
    }

    public JwtUtils(String secret) {
        String effectiveSecret = (secret != null && secret.length() >= 32) ? secret : DEFAULT_SECRET;
        this.key = Keys.hmacShaKeyFor(effectiveSecret.getBytes(StandardCharsets.UTF_8));
    }

    public String generateToken(Long userId, String email, String role) {
        return Jwts.builder()
                .subject(email)
                .claim("userId", userId)
                .claim("role", role)
                .issuedAt(new Date())
                .expiration(new Date(System.currentTimeMillis() + expirationMs))
                .signWith(key)
                .compact();
    }

    public String generateTicketToken(Long ticketId, Long eventId, Long orderId, String tierName) {
        // Token firmado para el QR de la boleta (inmutable y verificable offline)
        return Jwts.builder()
                .subject(String.valueOf(ticketId))
                .claim("eventId", eventId)
                .claim("orderId", orderId)
                .claim("tier", tierName)
                .issuedAt(new Date())
                .signWith(key)
                .compact();
    }

    public Claims extractClaims(String token) {
        return Jwts.parser()
                .verifyWith(key)
                .build()
                .parseSignedClaims(token)
                .getPayload();
    }

    public boolean isTokenValid(String token) {
        try {
            Claims claims = extractClaims(token);
            return claims.getExpiration() == null || claims.getExpiration().after(new Date());
        } catch (Exception e) {
            return false;
        }
    }
}
