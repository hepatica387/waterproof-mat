package com.waterproofmat.backend.security;

import com.waterproofmat.backend.domain.UserAccount;
import com.waterproofmat.backend.repo.UserRepository;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import java.time.LocalDateTime;
import java.util.Arrays;
import java.util.Map;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpHeaders;
import org.springframework.http.ResponseCookie;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.csrf.CsrfToken;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import static org.springframework.http.HttpStatus.UNAUTHORIZED;

@RestController @RequestMapping("/api")
public class AuthController {
    public record LoginRequest(@NotBlank String loginId, @NotBlank String password) {}
    public record MeResponse(Long id, String loginId, String role) {}

    private final UserRepository users;
    private final PasswordEncoder passwords;
    private final SessionService sessions;
    private final boolean secureCookie;

    public AuthController(UserRepository users, PasswordEncoder passwords, SessionService sessions,
                          @Value("${app.auth.secure-cookie:true}") boolean secureCookie) {
        this.users = users; this.passwords = passwords; this.sessions = sessions; this.secureCookie = secureCookie;
    }

    @GetMapping("/auth/csrf") public Map<String, String> csrf(CsrfToken token) { return Map.of("token", token.getToken()); }

    @PostMapping("/auth/login")
    public ResponseEntity<MeResponse> login(@Valid @RequestBody LoginRequest request) {
        UserAccount user = users.findByLoginId(request.loginId()).orElse(null);
        if (user == null || !"ACTIVE".equals(user.status) || !passwords.matches(request.password(), user.passwordHash))
            throw new ResponseStatusException(UNAUTHORIZED, "Invalid credentials");
        user.lastLoginAt = LocalDateTime.now(java.time.Clock.systemUTC());
        users.save(user);
        String token = sessions.issue(user);
        ResponseCookie cookie = ResponseCookie.from(SessionService.COOKIE_NAME, token)
            .httpOnly(true).secure(secureCookie).sameSite("Lax").path("/").maxAge(12 * 60 * 60).build();
        return ResponseEntity.ok().header(HttpHeaders.SET_COOKIE, cookie.toString()).body(new MeResponse(user.id, user.loginId, user.role));
    }

    @PostMapping("/auth/logout")
    public ResponseEntity<Void> logout(HttpServletRequest request) {
        if (request.getCookies() != null) Arrays.stream(request.getCookies())
            .filter(cookie -> SessionService.COOKIE_NAME.equals(cookie.getName()))
            .findFirst().ifPresent(cookie -> sessions.revoke(cookie.getValue()));
        ResponseCookie cookie = ResponseCookie.from(SessionService.COOKIE_NAME, "")
            .httpOnly(true).secure(secureCookie).sameSite("Lax").path("/").maxAge(0).build();
        return ResponseEntity.noContent().header(HttpHeaders.SET_COOKIE, cookie.toString()).build();
    }

    @GetMapping("/me")
    public MeResponse me(Authentication authentication) {
        Long id = (Long) authentication.getPrincipal();
        UserAccount user = users.findById(id).orElseThrow(() -> new ResponseStatusException(UNAUTHORIZED));
        return new MeResponse(user.id, user.loginId, user.role);
    }
}
