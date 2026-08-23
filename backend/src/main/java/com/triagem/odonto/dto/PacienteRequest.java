package com.triagem.odonto.dto;

import java.time.LocalDate;

/** Dados do paciente usados na identificação e na emissão de guias. */
public record PacienteRequest(
    String nome,
    String cpf,
    String sexo,
    LocalDate dataNascimento,
    String telefone,
    String nomeMae,
    String municipioNascimento,
    String endereco,
    String email,
    String agenteSaude) {

  public boolean campoFaltando() {
    return vazio(nome) || vazio(cpf) || vazio(sexo) || dataNascimento == null
        || vazio(telefone) || vazio(nomeMae) || vazio(municipioNascimento);
  }

  private static boolean vazio(String valor) {
    return valor == null || valor.isBlank();
  }
}
