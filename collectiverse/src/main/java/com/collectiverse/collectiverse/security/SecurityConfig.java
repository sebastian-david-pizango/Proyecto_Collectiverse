package com.collectiverse.collectiverse.security;

import java.io.IOException;
import javax.sql.DataSource;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.authentication.DisabledException;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.provisioning.JdbcUserDetailsManager;
import org.springframework.security.provisioning.UserDetailsManager;
import org.springframework.security.core.AuthenticationException;
import org.springframework.security.web.SecurityFilterChain;

@Configuration
@EnableWebSecurity
public class SecurityConfig {

    @Bean
    public UserDetailsManager userDetailsManager(DataSource dataSource) {
        return new JdbcUserDetailsManager(dataSource);   // usa las tablas users/authorities
    }

    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }

    @Bean
    public SecurityFilterChain filterChain(HttpSecurity http) throws Exception {
    http
        .cors(Customizer.withDefaults())
        .csrf(csrf -> csrf.disable())
        .sessionManagement(s -> s.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
        .authorizeHttpRequests(auth -> auth
            .requestMatchers(HttpMethod.POST, "/api/auth/register").permitAll()
            .requestMatchers(HttpMethod.POST, "/api/auth/login").permitAll()      // F01: login con CAPTCHA
            .requestMatchers(HttpMethod.GET, "/api/auth/captcha").permitAll()     // F01: imagen del CAPTCHA
            .requestMatchers("/api/admin/**").hasRole("ADMIN")
            .requestMatchers("/api/me").authenticated()
            .requestMatchers(HttpMethod.GET, "/api/publication/mine").authenticated()
            .requestMatchers(HttpMethod.GET, "/api/**").permitAll()
            .anyRequest().authenticated())
        // Responde 401 (JSON) sin el header que hace aparecer el popup del navegador
        .httpBasic(basic -> basic.authenticationEntryPoint(this::unauthorized));
    return http.build();
}

    /** 401 con un mensaje claro; distingue una cuenta baneada (enabled = false) de credenciales erróneas. */
    private void unauthorized(HttpServletRequest request, HttpServletResponse response,
            AuthenticationException ex) throws IOException {
        String message;
        if (ex instanceof DisabledException) {
            message = "Tu cuenta ha sido suspendida por un administrador";
        } else if (request.getHeader("Authorization") != null) {
            message = "Usuario o contraseña incorrectos";
        } else {
            message = "Debes iniciar sesión";
        }
        response.setStatus(HttpServletResponse.SC_UNAUTHORIZED);
        response.setContentType("application/json;charset=UTF-8");
        response.getWriter().write("{\"error\":\"" + message + "\"}");
    }
}
