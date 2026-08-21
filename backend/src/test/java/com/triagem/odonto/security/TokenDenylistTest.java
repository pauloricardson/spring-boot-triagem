package com.triagem.odonto.security;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.time.Instant;
import org.junit.jupiter.api.Test;

class TokenDenylistTest {

  private final TokenDenylist denylist = new TokenDenylist();

  @Test
  void tokenInvalidadoFicaBloqueadoAteExpiracao() {
    denylist.invalidar("jti-1", Instant.now().plusSeconds(3600));
    assertTrue(denylist.estaInvalidado("jti-1"));
    assertFalse(denylist.estaInvalidado("jti-2"));
  }

  @Test
  void tokenJaExpiradoNaoPrecisaFicarNaLista() {
    denylist.invalidar("jti-velho", Instant.now().minusSeconds(1));
    assertFalse(denylist.estaInvalidado("jti-velho"));
  }

  @Test
  void limpezaPeriodicaRemoveExpirados() {
    denylist.invalidar("jti-antigo", Instant.now().plusSeconds(1));
    denylist.limparExpirados(); // ainda não expirou: permanece
    assertTrue(denylist.estaInvalidado("jti-antigo"));
  }
}
