package com.triagem.odonto.entity;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.Column;
import jakarta.persistence.Convert;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(name = "usuarios")
public class Usuario extends BaseEntity {

  @Column(nullable = false)
  private String nome;

  // CPF criptografado (AES-256-GCM) + versão HMAC para busca por login
  @Column(name = "cpf", nullable = false, columnDefinition = "TEXT")
  @Convert(converter = CampoCriptografadoConverter.class)
  private String cpf;

  @Column(name = "cpf_hmac", nullable = false, unique = true, length = 64)
  private String cpfHmac;

  /** Momento da última troca de senha: invalida tokens emitidos antes dele. */
  @Column(name = "credenciais_atualizadas_em")
  private LocalDateTime credenciaisAtualizadasEm;

  @Column(name = "data_nascimento")
  private LocalDate dataNascimento;

  @Column(columnDefinition = "TEXT")
  @Convert(converter = CampoCriptografadoConverter.class)
  private String endereco;
  private String funcao;
  private String instituicao;
  private String email;
  private String cro;

  /** Especialidade do profissional (nome, ex.: "Ortodontia") — opcional. */
  private String especialidade;

  @Column(name = "unidade_saude")
  private String unidadeSaude;

  @JsonIgnore
  @Column(nullable = false)
  private String senha;

  @Column(nullable = false)
  private String role; // admin | gestor | dentista

  @Column(name = "primeiro_acesso", nullable = false)
  private boolean primeiroAcesso = true;

  @Column(nullable = false)
  private boolean ativo = true;

  public String getNome() { return nome; }
  public void setNome(String nome) { this.nome = nome; }
  public String getCpf() { return cpf; }
  public void setCpf(String cpf) { this.cpf = cpf; }
  public LocalDate getDataNascimento() { return dataNascimento; }
  public void setDataNascimento(LocalDate dataNascimento) { this.dataNascimento = dataNascimento; }
  public String getEndereco() { return endereco; }
  public void setEndereco(String endereco) { this.endereco = endereco; }
  public String getFuncao() { return funcao; }
  public void setFuncao(String funcao) { this.funcao = funcao; }
  public String getInstituicao() { return instituicao; }
  public void setInstituicao(String instituicao) { this.instituicao = instituicao; }
  public String getEmail() { return email; }
  public void setEmail(String email) { this.email = email; }
  public String getCro() { return cro; }
  public void setCro(String cro) { this.cro = cro; }
  public String getEspecialidade() { return especialidade; }
  public void setEspecialidade(String especialidade) { this.especialidade = especialidade; }
  public String getUnidadeSaude() { return unidadeSaude; }
  public void setUnidadeSaude(String unidadeSaude) { this.unidadeSaude = unidadeSaude; }
  public String getCpfHmac() { return cpfHmac; }
  public void setCpfHmac(String cpfHmac) { this.cpfHmac = cpfHmac; }
  public LocalDateTime getCredenciaisAtualizadasEm() { return credenciaisAtualizadasEm; }
  public void setCredenciaisAtualizadasEm(LocalDateTime credenciaisAtualizadasEm) { this.credenciaisAtualizadasEm = credenciaisAtualizadasEm; }
  public String getSenha() { return senha; }
  public void setSenha(String senha) { this.senha = senha; }
  public String getRole() { return role; }
  public void setRole(String role) { this.role = role; }
  public boolean isPrimeiroAcesso() { return primeiroAcesso; }
  public void setPrimeiroAcesso(boolean primeiroAcesso) { this.primeiroAcesso = primeiroAcesso; }
  public boolean isAtivo() { return ativo; }
  public void setAtivo(boolean ativo) { this.ativo = ativo; }
}
