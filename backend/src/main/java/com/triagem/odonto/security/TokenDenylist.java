package com.triagem.odonto.security;

import java.time.Instant;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;

/**
 * Lista de tokens invalidados explicitamente (logout). Guarda o jti até a
 * expiração original do token — depois disso a entrada já não tem efeito e é
 * removida. Implementação em memória: suficiente para uma instância; em
 * implantação com múltiplas réplicas, mover para Redis ou equivalente.
 */
@Service
public class TokenDenylist {

  private final Map<String, Instant> invalidados = new ConcurrentHashMap<>();

  public void invalidar(String jti, Instant expiraEm) {
    if (jti != null && expiraEm != null && expiraEm.isAfter(Instant.now())) {
      invalidados.put(jti, expiraEm);
    }
  }

  public boolean estaInvalidado(String jti) {
    return jti != null && invalidados.containsKey(jti);
  }

  @Scheduled(fixedDelay = 300_000)
  void limparExpirados() {
    invalidados.values().removeIf(expiraEm -> !expiraEm.isAfter(Instant.now()));
  }
}
