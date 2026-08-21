package com.triagem.odonto.dto;

import com.fasterxml.jackson.annotation.JsonProperty;
import com.triagem.odonto.entity.Usuario;
import java.time.LocalDate;

/** Visão pública do usuário (nunca expõe a senha) — mesmo formato do backend Node. */
public record UsuarioPublico(
    @JsonProperty("_id") String id,
    String nome,
    String cpf,
    String email,
    String role,
    String funcao,
    String instituicao,
    String cro,
    String especialidade,
    String unidadeSaude,
    String endereco,
    LocalDate dataNascimento,
    boolean primeiroAcesso,
    boolean ativo) {

  public static UsuarioPublico de(Usuario u) {
    return new UsuarioPublico(
        u.getId(),
        u.getNome(),
        u.getCpf(),
        u.getEmail(),
        u.getRole(),
        u.getFuncao(),
        u.getInstituicao(),
        u.getCro(),
        u.getEspecialidade(),
        u.getUnidadeSaude(),
        u.getEndereco(),
        u.getDataNascimento(),
        u.isPrimeiroAcesso(),
        u.isAtivo());
  }
}
