package com.vivaeventos.auth.controller;

import com.vivaeventos.auth.dto.AuthResponse;
import com.vivaeventos.auth.dto.LoginRequest;
import com.vivaeventos.auth.dto.RegisterRequest;
import com.vivaeventos.auth.entity.User;
import com.vivaeventos.auth.service.AuthService;
import com.vivaeventos.common.dto.ApiResponse;
import com.vivaeventos.common.security.JwtUtils;
import io.jsonwebtoken.Claims;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/auth")
@RequiredArgsConstructor
public class AuthController {

    private final AuthService authService;
    private final JwtUtils jwtUtils;

    @PostMapping("/register")
    public ResponseEntity<ApiResponse<AuthResponse>> register(@Valid @RequestBody RegisterRequest request) {
        AuthResponse response = authService.register(request);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok(response, "Usuario registrado exitosamente"));
    }

    @PostMapping("/login")
    public ResponseEntity<ApiResponse<AuthResponse>> login(@Valid @RequestBody LoginRequest request) {
        AuthResponse response = authService.login(request);
        return ResponseEntity.ok(ApiResponse.ok(response, "Inicio de sesión exitoso"));
    }

    @GetMapping("/me")
    public ResponseEntity<ApiResponse<User>> getProfile(@RequestHeader("Authorization") String authHeader) {
        if (authHeader == null || !authHeader.startsWith("Bearer ")) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        }
        String token = authHeader.substring(7);
        Claims claims = jwtUtils.extractClaims(token);
        Long userId = claims.get("userId", Long.class);

        User user = authService.getProfile(userId);
        return ResponseEntity.ok(ApiResponse.ok(user, "Perfil de usuario obtenido"));
    }
}
