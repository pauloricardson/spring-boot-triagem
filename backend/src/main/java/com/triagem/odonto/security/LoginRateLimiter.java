package com.triagem.odonto.security;

import java.time.Duration;
import java.time.Instant;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;

/**
 * Proteção contra força bruta no login: bloqueia temporariamente a combinação
 * CPF + IP após tentativas falhadas repetidas (5 falhas dentro de uma janela de
 * 15 minutos geram bloqueio de 15 minutos). Em memória; para múltiplas
 * réplicas, mover para Redis ou equivalente.
 */
@Service
public class LoginRateLimiter {

  private static final int MAXIMO_FALHAS = 5;
  private static final Duration JANELA = Duration.ofMinutes(15);

  private final Map<String, Estado> estados = new ConcurrentHashMap<>();

  private record Estado(int falhas, Instant inicioJanela, Instant bloqueadoAte) {}

  public boolean estaBloqueado(String chave) {
    Estado e = estados.get(chave);
    if (e == null) return false;
    if (e.bloqueadoAte() == null) return false;
    if (Instant.now().isBefore(e.bloqueadoAte())) return true;
    estados.remove(chave); // bloqueamento expirou
    return false;
  }

  /** Registra uma falha; devolve true quando a chave passou a ficar bloqueada. */
  public boolean registrarFalha(String chave) {
    Instant agora = Instant.now();
    Estado e = estados.compute(chave, (k, atual) -> {
      if (atual == null
          || (atual.bloqueadoAte() != null && agora.isAfter(atual.bloqueadoAte()))
          || agora.isAfter(atual.inicioJanela().plus(JANELA))) {
        return new Estado(1, agora, null);
      }
      int falhas = atual.falhas() + 1;
      return new Estado(falhas, atual.inicioJanela(), falhas >= MAXIMO_FALHAS ? agora.plus(JANELA) : null);
    });
    return e.bloqueadoAte() != null && Instant.now().isBefore(e.bloqueadoAte());
  }

  /** Login bem-sucedido limpa o histórico da chave. */
  public void limpar(String chave) {
    estados.remove(chave);
  }

  @Scheduled(fixedDelay = 300_000)
  void limparAntigos() {
    Instant agora = Instant.now();
    estados.values().removeIf(e ->
        (e.bloqueadoAte() != null && agora.isAfter(e.bloqueadoAte()))
            || agora.isAfter(e.inicioJanela().plus(JANELA)));
  }
}
