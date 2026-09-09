package com.vivaeventos.auth.security;

import com.vivaeventos.auth.entity.User;
import com.vivaeventos.auth.repository.UserRepository;
import com.vivaeventos.common.dto.UserRole;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

@Component
@RequiredArgsConstructor
@Slf4j
public class DataInitializer implements CommandLineRunner {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    @Override
    public void run(String... args) {
        seedUser("admin@vivaeventos.com", "admin123", "Gerente VivaEventos", "3001112233", UserRole.ROLE_ADMIN);
        seedUser("organizador@vivaeventos.com", "org123", "Carlos Producciones", "3002223344", UserRole.ROLE_ORGANIZER);
        seedUser("logistica@vivaeventos.com", "log123", "Andrés Logística Puerta", "3003334455", UserRole.ROLE_LOGISTICS);
        seedUser("cliente@gmail.com", "cliente123", "Juan Comprador", "3004445566", UserRole.ROLE_CUSTOMER);
    }

    private void seedUser(String email, String rawPassword, String name, String phone, UserRole role) {
        if (!userRepository.existsByEmail(email)) {
            User user = User.builder()
                    .email(email)
                    .password(passwordEncoder.encode(rawPassword))
                    .fullName(name)
                    .phone(phone)
                    .role(role)
                    .active(true)
                    .build();
            userRepository.save(user);
            log.info("Usuario inicial sembrado: {} [{}]", email, role);
        }
    }
}
