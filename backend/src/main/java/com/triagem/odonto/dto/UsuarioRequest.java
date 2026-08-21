package com.triagem.odonto.dto;

import jakarta.validation.constraints.NotBlank;
import java.time.LocalDate;

/** Dados de cadastro/edição de usuários (gestor) e profissionais (dentista). */
public record UsuarioRequest(
    @NotBlank(message = "Nome e CPF são obrigatórios.") String nome,
    String cpf,
    LocalDate dataNascimento,
    String endereco,
    String funcao,
    String instituicao,
    String email,
    String cro,
    String unidadeSaude,
    String especialidade) {}

