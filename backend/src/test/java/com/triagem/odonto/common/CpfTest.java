package com.triagem.odonto.common;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

import org.junit.jupiter.api.Test;

class CpfTest {

  @Test
  void aceitaCpfValidoComFormatacao() {
    assertTrue(Cpf.valido("123.456.789-09"));
    assertTrue(Cpf.valido("52998224725"));
  }

  @Test
  void rejeitaCpfInvalido() {
    assertFalse(Cpf.valido("12345678900")); // dígito verificador errado
    assertFalse(Cpf.valido("11111111111")); // todos iguais
    assertFalse(Cpf.valido("123")); // tamanho
    assertFalse(Cpf.valido(null));
    assertFalse(Cpf.valido(""));
  }

  @Test
  void apenasDigitosRemoveFormatacao() {
    assertEquals("12345678909", Cpf.apenasDigitos("123.456.789-09"));
    assertEquals("", Cpf.apenasDigitos(null));
  }
}
