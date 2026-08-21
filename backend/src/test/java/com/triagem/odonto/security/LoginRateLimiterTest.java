package com.triagem.odonto.security;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

import org.junit.jupiter.api.Test;

class LoginRateLimiterTest {

  private final LoginRateLimiter limiter = new LoginRateLimiter();

  @Test
  void bloqueiaAposCincoFalhas() {
    String chave = "cpf|ip";
    for (int i = 0; i < 4; i++) {
      assertFalse(limiter.registrarFalha(chave), "ainda não deve bloquear na falha " + (i + 1));
    }
    assertTrue(limiter.registrarFalha(chave), "quinta falha deve bloquear");
    assertTrue(limiter.estaBloqueado(chave));
  }

  @Test
  void loginBemSucedidoLimpaHistorico() {
    String chave = "outro|ip";
    for (int i = 0; i < 4; i++) limiter.registrarFalha(chave);
    limiter.limpar(chave);
    assertFalse(limiter.estaBloqueado(chave));
    assertFalse(limiter.registrarFalha(chave), "recomeça a contagem após sucesso");
  }

  @Test
  void chavesIndependentes() {
    for (int i = 0; i < 5; i++) limiter.registrarFalha("a|1");
    assertTrue(limiter.estaBloqueado("a|1"));
    assertFalse(limiter.estaBloqueado("b|2"));
  }

  @Test
  void nuncaBloqueouNaoEstaBloqueado() {
    assertFalse(limiter.estaBloqueado("inexistente|ip"));
  }
}
