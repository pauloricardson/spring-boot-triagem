package com.triagem.odonto.security;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNull;

import java.time.LocalDateTime;
import org.junit.jupiter.api.Test;

class JwtServiceTest {

  private final JwtService jwtService = new JwtService("segredo-de-teste");

  @Test
  void geraTokenValidoComSubjectECredencial() {
    LocalDateTime cred = LocalDateTime.of(2026, 1, 1, 0, 0);
    String token = jwtService.gerarToken("usuario-1", cred);
    JwtService.TokenValido dados = jwtService.verificarToken(token);
    assertNotNull(dados);
    assertEquals("usuario-1", dados.subject());
    assertNotNull(dados.jti());
    assertEquals(cred.atZone(java.time.ZoneId.systemDefault()).toInstant().getEpochSecond(), dados.cred());
  }

  @Test
  void tokenSemCredencialFunciona() {
    String token = jwtService.gerarToken("usuario-2", null);
    assertEquals(0, jwtService.verificarToken(token).cred());
  }

  @Test
  void rejeitaTokenAssinadoComOutraChave() {
    String token = new JwtService("outra-chave").gerarToken("usuario-1", null);
    assertNull(jwtService.verificarToken(token));
  }

  @Test
  void rejeitaTokenAdulterado() {
    String token = jwtService.gerarToken("usuario-1", null);
    assertNull(jwtService.verificarToken(token + "x"));
    assertNull(jwtService.verificarToken("nao-e-um-token"));
  }

  @Test
  void cadaTokenTemJtiUnico() {
    String a = jwtService.gerarToken("u", null);
    String b = jwtService.gerarToken("u", null);
    assertNotEquals(jwtService.verificarToken(a).jti(), jwtService.verificarToken(b).jti());
  }
}
