package com.triagem.odonto.common;

/** Validação de CPF (dígitos verificadores), igual à do backend Node original. */
public final class Cpf {
  private Cpf() {}

  public static String apenasDigitos(String valor) {
    return valor == null ? "" : valor.replaceAll("\\D", "");
  }

  public static boolean valido(String valor) {
    String cpf = apenasDigitos(valor);
    if (cpf.length() != 11) return false;
    if (cpf.matches("(\\d)\\1{10}")) return false;

    int soma = 0;
    for (int i = 0; i < 9; i++) soma += (cpf.charAt(i) - '0') * (10 - i);
    int resto = (soma * 10) % 11;
    if (resto == 10 || resto == 11) resto = 0;
    if (resto != cpf.charAt(9) - '0') return false;

    soma = 0;
    for (int i = 0; i < 10; i++) soma += (cpf.charAt(i) - '0') * (11 - i);
    resto = (soma * 10) % 11;
    if (resto == 10 || resto == 11) resto = 0;
    return resto == cpf.charAt(10) - '0';
  }
}
