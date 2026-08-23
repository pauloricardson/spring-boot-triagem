package com.triagem.odonto.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Convert;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import java.time.LocalDate;

@Entity
@Table(name = "pacientes")
public class Paciente extends BaseEntity {

  @Column(nullable = false)
  private String nome;

  // CPF criptografado (AES-256-GCM) + HMAC único para busca por CPF
  @Column(name = "cpf", nullable = false, columnDefinition = "TEXT")
  @Convert(converter = CampoCriptografadoConverter.class)
  private String cpf;

  @Column(name = "cpf_hmac", nullable = false, unique = true, length = 64)
  private String cpfHmac;

  @Column(nullable = false)
  private String sexo; // masculino | feminino

  @Column(name = "data_nascimento", nullable = false)
  private LocalDate dataNascimento;

  @Column(nullable = false, columnDefinition = "TEXT")
  @Convert(converter = CampoCriptografadoConverter.class)
  private String telefone;

  @Column(name = "nome_mae", nullable = false, columnDefinition = "TEXT")
  @Convert(converter = CampoCriptografadoConverter.class)
  private String nomeMae;

  @Column(name = "municipio_nascimento", nullable = false)
  private String municipioNascimento;

  @Column(columnDefinition = "TEXT")
  @Convert(converter = CampoCriptografadoConverter.class)
  private String endereco;

  @Column(columnDefinition = "TEXT")
  @Convert(converter = CampoCriptografadoConverter.class)
  private String email;

  /** Nome da Agente de Saúde (ACS) responsável pelo cidadão. */
  @Column(name = "agente_saude", columnDefinition = "TEXT")
  @Convert(converter = CampoCriptografadoConverter.class)
  private String agenteSaude;

  public String getNome() { return nome; }
  public void setNome(String nome) { this.nome = nome; }
  public String getCpf() { return cpf; }
  public void setCpf(String cpf) { this.cpf = cpf; }
  public String getCpfHmac() { return cpfHmac; }
  public void setCpfHmac(String cpfHmac) { this.cpfHmac = cpfHmac; }
  public String getSexo() { return sexo; }
  public void setSexo(String sexo) { this.sexo = sexo; }
  public LocalDate getDataNascimento() { return dataNascimento; }
  public void setDataNascimento(LocalDate dataNascimento) { this.dataNascimento = dataNascimento; }
  public String getTelefone() { return telefone; }
  public void setTelefone(String telefone) { this.telefone = telefone; }
  public String getNomeMae() { return nomeMae; }
  public void setNomeMae(String nomeMae) { this.nomeMae = nomeMae; }
  public String getMunicipioNascimento() { return municipioNascimento; }
  public void setMunicipioNascimento(String municipioNascimento) { this.municipioNascimento = municipioNascimento; }
  public String getEndereco() { return endereco; }
  public void setEndereco(String endereco) { this.endereco = endereco; }
  public String getEmail() { return email; }
  public void setEmail(String email) { this.email = email; }
  public String getAgenteSaude() { return agenteSaude; }
  public void setAgenteSaude(String agenteSaude) { this.agenteSaude = agenteSaude; }
}
