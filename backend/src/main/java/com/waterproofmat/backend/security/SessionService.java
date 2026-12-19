package com.waterproofmat.backend.security;

import com.waterproofmat.backend.domain.AuthSession;
import com.waterproofmat.backend.domain.UserAccount;
import com.waterproofmat.backend.repo.AuthSessionRepository;
import com.waterproofmat.backend.repo.UserRepository;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.time.LocalDateTime;
import java.util.Base64;
import java.util.HexFormat;
import java.util.Optional;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class SessionService {
    public static final String COOKIE_NAME = "WM_SESSION";
    private static final SecureRandom RANDOM = new SecureRandom();
    private final AuthSessionRepository sessions;
    private final UserRepository users;

    public SessionService(AuthSessionRepository sessions, UserRepository users) {
        this.sessions = sessions;
        this.users = users;
    }

    @Transactional
    public String issue(UserAccount user) {
        byte[] bytes = new byte[32];
        RANDOM.nextBytes(bytes);
        String token = Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
        AuthSession session = new AuthSession();
        session.userId = user.id;
        session.tokenHash = hash(token);
        session.expiresAt = LocalDateTime.now(java.time.Clock.systemUTC()).plusHours(12);
        sessions.save(session);
        return token;
    }

    @Transactional(readOnly = true)
    public Optional<UserAccount> findUser(String token) {
        if (token == null || token.length() != 43) return Optional.empty();
        return sessions.findByTokenHash(hash(token))
            .filter(session -> session.revokedAt == null && session.expiresAt.isAfter(LocalDateTime.now(java.time.Clock.systemUTC())))
            .flatMap(session -> users.findById(session.userId))
            .filter(user -> "ACTIVE".equals(user.status));
    }

    @Transactional
    public void revoke(String token) {
        if (token == null || token.length() != 43) return;
        sessions.findByTokenHash(hash(token)).ifPresent(session -> session.revokedAt = LocalDateTime.now(java.time.Clock.systemUTC()));
    }

    private static byte[] hash(String token) {
        try { return MessageDigest.getInstance("SHA-256").digest(token.getBytes(StandardCharsets.UTF_8)); }
        catch (java.security.NoSuchAlgorithmException ex) { throw new IllegalStateException(ex); }
    }

    public static String randomStaffCode() {
        byte[] bytes = new byte[16];
        RANDOM.nextBytes(bytes);
        return "ST-" + HexFormat.of().withUpperCase().formatHex(bytes);
    }
}
