package com.waterproofmat.backend.security;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.Cookie;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.util.Arrays;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.filter.OncePerRequestFilter;

public class SessionTokenFilter extends OncePerRequestFilter {
    private final SessionService sessions;
    public SessionTokenFilter(SessionService sessions) { this.sessions = sessions; }

    @Override protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
            throws ServletException, IOException {
        Cookie[] cookies = request.getCookies();
        if (cookies != null) Arrays.stream(cookies)
            .filter(cookie -> SessionService.COOKIE_NAME.equals(cookie.getName()))
            .findFirst()
            .flatMap(cookie -> sessions.findUser(cookie.getValue()))
            .ifPresent(user -> SecurityContextHolder.getContext().setAuthentication(
                new UsernamePasswordAuthenticationToken(user.id, null,
                    java.util.List.of(new SimpleGrantedAuthority("ROLE_" + user.role)))));
        chain.doFilter(request, response);
    }
}
