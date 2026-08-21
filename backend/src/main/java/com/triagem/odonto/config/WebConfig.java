package com.triagem.odonto.config;

import java.nio.file.Paths;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.config.annotation.CorsRegistry;
import org.springframework.web.servlet.config.annotation.ResourceHandlerRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

@Configuration
public class WebConfig implements WebMvcConfigurer {

  private final String uploadDir;
  private final String[] origensPermitidas;

  public WebConfig(@Value("${app.upload-dir}") String uploadDir,
      @Value("${app.cors.allowed-origins:http://localhost:3000}") String origensPermitidas) {
    this.uploadDir = uploadDir;
    this.origensPermitidas = origensPermitidas.split(",");
  }

  @Override
  public void addCorsMappings(CorsRegistry registry) {
    registry.addMapping("/**")
        .allowedOriginPatterns(origensPermitidas)
        .allowedMethods("GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS")
        .allowedHeaders("Authorization", "Content-Type")
        .allowCredentials(true);
  }

  @Override
  public void addResourceHandlers(ResourceHandlerRegistry registry) {
    // Imagens enviadas pelos gestores, salvas no sistema de arquivos
    registry.addResourceHandler("/uploads/**")
        .addResourceLocations(Paths.get(uploadDir).toAbsolutePath().toUri().toString());
  }
}
