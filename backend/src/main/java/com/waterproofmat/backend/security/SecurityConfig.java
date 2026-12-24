package com.waterproofmat.backend.security;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.http.HttpMethod;
import com.waterproofmat.backend.repo.UserRepository;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
import org.springframework.security.web.csrf.CookieCsrfTokenRepository;
import org.springframework.security.web.csrf.CsrfTokenRequestAttributeHandler;

@Configuration
public class SecurityConfig {
    @Bean PasswordEncoder passwordEncoder() { return new BCryptPasswordEncoder(); }

    @Bean UserDetailsService userDetailsService(UserRepository users) {
        return loginId -> users.findByLoginId(loginId)
            .filter(user -> "ACTIVE".equals(user.status))
            .map(user -> org.springframework.security.core.userdetails.User.withUsername(user.loginId)
                .password(user.passwordHash).roles(user.role).build())
            .orElseThrow(() -> new UsernameNotFoundException("User not found"));
    }

    @Bean SecurityFilterChain apiSecurity(HttpSecurity http, SessionService sessions) throws Exception {
        CookieCsrfTokenRepository csrfRepository = CookieCsrfTokenRepository.withHttpOnlyFalse();
        csrfRepository.setCookiePath("/");
        http.securityMatcher("/api/**")
            .sessionManagement(session -> session.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
            .csrf(csrf -> csrf.csrfTokenRepository(csrfRepository)
                .csrfTokenRequestHandler(new CsrfTokenRequestAttributeHandler()))
            .authorizeHttpRequests(auth -> auth
                .requestMatchers("/api/auth/login", "/api/auth/csrf").permitAll()
                .requestMatchers(HttpMethod.GET, "/api/services").permitAll()
                .requestMatchers(HttpMethod.GET, "/api/reservations/activity").permitAll()
                .requestMatchers(HttpMethod.POST, "/api/reservations").permitAll()
                .requestMatchers(HttpMethod.GET, "/api/staff/schedule/*").permitAll()
                .requestMatchers(HttpMethod.POST, "/api/staff/schedule/*/jobs/*/complete").permitAll()
                .requestMatchers(HttpMethod.GET, "/api/staff/schedule/*/jobs/*/photos/*").permitAll()
                .requestMatchers("/api/admin/**").hasRole("ADMIN")
                .requestMatchers("/api/auth/logout", "/api/me").authenticated()
                .anyRequest().denyAll())
            .exceptionHandling(ex -> ex.authenticationEntryPoint((request, response, error) -> response.sendError(401)))
            .httpBasic(basic -> basic.disable())
            .formLogin(form -> form.disable());
        http.addFilterBefore(new SessionTokenFilter(sessions), UsernamePasswordAuthenticationFilter.class);
        return http.build();
    }
}
