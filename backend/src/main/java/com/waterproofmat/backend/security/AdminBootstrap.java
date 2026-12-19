package com.waterproofmat.backend.security;

import com.waterproofmat.backend.domain.UserAccount;
import com.waterproofmat.backend.repo.UserRepository;
import org.springframework.boot.ApplicationRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.core.env.Environment;
import org.springframework.security.crypto.password.PasswordEncoder;

@Configuration
public class AdminBootstrap {
    @Bean ApplicationRunner initialAdmin(UserRepository users, PasswordEncoder passwords, Environment environment) {
        return args -> {
            String login = environment.getProperty("APP_BOOTSTRAP_ADMIN_LOGIN");
            String password = environment.getProperty("APP_BOOTSTRAP_ADMIN_PASSWORD");
            if (users.existsByRole("ADMIN") || login == null || password == null) return;
            if (login.isBlank() || password.length() < 12) throw new IllegalStateException("Bootstrap admin requires a login and password of at least 12 characters");
            UserAccount admin = new UserAccount();
            admin.loginId = login.trim(); admin.passwordHash = passwords.encode(password); admin.role = "ADMIN";
            users.save(admin);
        };
    }
}
