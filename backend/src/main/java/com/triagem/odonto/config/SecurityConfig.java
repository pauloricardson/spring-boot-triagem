package com.triagem.odonto.config;

import com.triagem.odonto.security.JwtAuthFilter;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;

/**
 * Regras de acesso por rota, espelhando o "exigirPapel" do backend original:
 * rotas públicas (login, validação de guia, slides do mural, health) e as
 * demais restritas por perfil (admin, gestor, dentista).
 */
@Configuration
@EnableWebSecurity
public class SecurityConfig {

  @Bean
  public PasswordEncoder passwordEncoder() {
    return new BCryptPasswordEncoder();
  }

  @Bean
  public SecurityFilterChain filterChain(HttpSecurity http, JwtAuthFilter jwtAuthFilter) throws Exception {
    http
        .csrf(csrf -> csrf.disable())
        .cors(Customizer.withDefaults())
        .sessionManagement(sess -> sess.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
        .authorizeHttpRequests(auth -> auth
            // Públicas
            .requestMatchers(HttpMethod.OPTIONS, "/**").permitAll()
            .requestMatchers("/api/health", "/api/auth/login").permitAll()
            .requestMatchers("/api/validacao/**").permitAll()
            // Tema visual: público para leitura; alteração é administração
            .requestMatchers(HttpMethod.GET, "/api/configuracoes/tema").permitAll()
            .requestMatchers("/api/configuracoes/**").hasRole("admin")
            .requestMatchers(HttpMethod.GET, "/api/slides").permitAll()
            .requestMatchers("/uploads/**").permitAll()
            // Encaminhamentos: gestor e dentista; movimentação de status só gestor
            .requestMatchers(HttpMethod.PATCH, "/api/encaminhamentos/*/status").hasRole("gestor")
            .requestMatchers("/api/encaminhamentos/**").hasAnyRole("gestor", "dentista")
            // Autenticação
            .requestMatchers("/api/auth/**").authenticated()
            // Usuários: administração (PATCH /usuarios/me é do próprio usuário)
            .requestMatchers(HttpMethod.PATCH, "/api/usuarios/me").authenticated()
            .requestMatchers("/api/usuarios/**").hasRole("admin")
            // Dentistas/profissionais: gestão dos gestores
            .requestMatchers("/api/dentistas/**").hasRole("gestor")
            // Unidades: gestão dos gestores; consulta da própria unidade pelo dentista
            .requestMatchers("/api/unidades/minha", "/api/unidades/verificar-cnes/**").hasAnyRole("gestor", "dentista")
            .requestMatchers("/api/unidades/**").hasRole("gestor")
            // Perguntas do formulário de triagem
            .requestMatchers(HttpMethod.GET, "/api/perguntas").hasAnyRole("gestor", "dentista")
            .requestMatchers("/api/perguntas/**").hasRole("gestor")
            // Metodologia de classificação de risco
            .requestMatchers(HttpMethod.GET, "/api/classificacao-risco").hasAnyRole("gestor", "dentista")
            .requestMatchers(HttpMethod.PUT, "/api/classificacao-risco").hasRole("gestor")
            // Especialidades
            .requestMatchers(HttpMethod.GET, "/api/especialidades").hasAnyRole("gestor", "dentista")
            .requestMatchers("/api/especialidades/**").hasRole("gestor")
            // Pacientes
            .requestMatchers("/api/pacientes/**").hasAnyRole("gestor", "dentista")
            // Estatísticas do dashboard e gestão de slides
            .requestMatchers("/api/estatisticas").hasRole("gestor")
            .requestMatchers("/api/slides/**").hasRole("gestor")
            .anyRequest().authenticated())
        .addFilterBefore(jwtAuthFilter, UsernamePasswordAuthenticationFilter.class);
    return http.build();
  }
}
