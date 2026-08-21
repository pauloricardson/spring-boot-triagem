package com.triagem.odonto.security;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNull;

import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.Test;

class CryptoServiceTest {

  @BeforeAll
  static void setup() {
    // Inicializa as chaves estáticas usadas pelos métodos de criptografia
    new CryptoService("chave-aes-teste", "chave-hmac-teste");
  }

  @Test
  void criptografaEDescriptografaValor() {
    String original = "12345678909";
    String cifrado = CryptoService.criptografar(original);
    assertNotNull(cifrado);
    assertNotEquals(original, cifrado);
    assertEquals(original, CryptoService.descriptografar(cifrado));
  }

  @Test
  void cadaEscritaGeraCiphertextDiferente_porIVAleatorio() {
    assertNotEquals(CryptoService.criptografar("mesmo valor"), CryptoService.criptografar("mesmo valor"));
  }

  @Test
  void valoresNulosPermanecemNulos() {
    assertNull(CryptoService.criptografar(null));
    assertNull(CryptoService.descriptografar(null));
    assertNull(CryptoService.hmac(null));
  }

  @Test
  void hmacEDeterministicoEDiferenteDoValor() {
    String a = CryptoService.hmac("12345678909");
    String b = CryptoService.hmac("12345678909");
    assertEquals(a, b, "mesma entrada deve gerar o mesmo HMAC (busca indexada)");
    assertNotEquals("12345678909", a);
  }

  @Test
  void hmacDiferenciaValores() {
    assertNotEquals(CryptoService.hmac("12345678909"), CryptoService.hmac("12345678900"));
  }
}
