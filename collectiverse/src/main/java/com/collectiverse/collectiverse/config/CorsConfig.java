package com.collectiverse.collectiverse.config;

import java.util.ArrayList;
import java.util.List;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.config.annotation.CorsRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

/**
 * CORS para el front Angular: dev server local (cualquier puerto), Codespaces y el frontend publicado en la nube.
 * La URL del frontend publicado se define en la variable de entorno FRONTEND_URL
 * (ej. https://collectiverse.onrender.com, sin barra final).
 *
 * Nota: el navegador envía la cabecera Origin en todo POST, incluso si va por el proxy de Angular.
 * Por eso los GET (ej. el CAPTCHA) funcionan y el POST del login falla con "Invalid CORS request"
 * cuando el origen no está en esta lista.
 */
@Configuration
public class CorsConfig {
    @Bean
    public WebMvcConfigurer corsConfigurer(@Value("${FRONTEND_URL:}") String frontendUrl) {
        return new WebMvcConfigurer() {
            @Override
            public void addCorsMappings(CorsRegistry registry) {
                List<String> origenes = new ArrayList<>(List.of(
                        "http://localhost:*", "http://127.0.0.1:*", "https://*.app.github.dev"));
                if (!frontendUrl.isBlank()) {
                    // se quita la barra final por si se copió la URL con "/"
                    origenes.add(frontendUrl.trim().replaceAll("/+$", ""));
                }
                registry.addMapping("/**")
                        .allowedOriginPatterns(origenes.toArray(new String[0]))
                        .allowedMethods("GET", "POST", "PUT", "DELETE", "OPTIONS")
                        .allowedHeaders("*");
            }
        };
    }
}