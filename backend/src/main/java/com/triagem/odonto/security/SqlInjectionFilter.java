package com.triagem.odonto.security;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.util.regex.Pattern;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

/**
 * Defesa em profundidade contra SQL injection: bloqueia requisições cujos
 * parâmetros carregam payloads clássicos (UNION SELECT, OR 1=1, time-based,
 * stacked queries). A proteção principal continua sendo o acesso exclusivo
 * via Spring Data JPA com queries parametrizadas (prepared statements).
 */
@Component
@Order(1)
public class SqlInjectionFilter extends OncePerRequestFilter {

  private static final Logger log = LoggerFactory.getLogger(SqlInjectionFilter.class);

  // Padrões estruturais de ataque — evitam falsos positivos com textos comuns
  private static final Pattern[] PADROES = {
      // UNION ... SELECT (inclusive com comentários/quebras no meio)
      Pattern.compile("\\bunion\\b[\\s\\S]{0,40}?\\b(select|all)\\b", Pattern.CASE_INSENSITIVE),
      // Tautologias numéricas/strings: OR 1=1, 'a'='a'
      Pattern.compile("\\b(or|and)\\b\\s+['\"]?\\w+['\"]?\\s*=\\s*['\"]?\\w+['\"]?", Pattern.CASE_INSENSITIVE),
      // Stacked queries e comentários de fim de linha: ;--, '; --, # fim
      Pattern.compile(";\\s*--|--\\s*$|#\\s*$", Pattern.CASE_INSENSITIVE),
      // Time-based MySQL: SLEEP(), BENCHMARK(), WAITFOR DELAY
      Pattern.compile("\\b(sleep|benchmark|waitfor)\\b[\\s\\S]{0,10}?\\(?\\b(delay)?\\b", Pattern.CASE_INSENSITIVE),
      // Execução de comando e metadados
      Pattern.compile("\\b(xp_cmdshell|information_schema|pg_sleep)\\b", Pattern.CASE_INSENSITIVE),
      // Destruição direta de tabelas
      Pattern.compile("\\b(drop|truncate)\\s+table\\b", Pattern.CASE_INSENSITIVE),
      // Comentário condicional do MySQL: /*!12345 ... */
      Pattern.compile("/\\*!\\d*", Pattern.CASE_INSENSITIVE),
  };

  @Override
  protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
      throws ServletException, IOException {
    if (request.getParameterMap().size() > 0 && contemPayload(request)) {
      log.warn("Possível SQL injection bloqueado: ip={} uri={}", request.getRemoteAddr(), request.getRequestURI());
      response.sendError(HttpServletResponse.SC_BAD_REQUEST, "Requisição rejeitada: parâmetros inválidos.");
      return;
    }
    chain.doFilter(request, response);
  }

  private boolean contemPayload(HttpServletRequest request) {
    for (String[] valores : request.getParameterMap().values()) {
      for (String valor : valores) {
        if (valor == null) continue;
        for (Pattern padrao : PADROES) {
          if (padrao.matcher(valor).find()) return true;
        }
      }
    }
    return false;
  }
}
