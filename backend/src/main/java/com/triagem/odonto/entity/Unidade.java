package com.triagem.odonto.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;

@Entity
@Table(name = "unidades")
public class Unidade extends BaseEntity {

  /** Identificador nacional da unidade no CADSUS/CNES. */
  @Column(nullable = false, unique = true, length = 20)
  private String cnes;

  @Column(nullable = false)
  private String apelido;

  @Column(nullable = false)
  private String nome;

  @Column(nullable = false)
  private String endereco;

  @Column(nullable = false)
  private boolean ativo = true;

  @Column(name = "motivo_inativo")
  private String motivoInativo;

  public String getCnes() { return cnes; }
  public void setCnes(String cnes) { this.cnes = cnes; }
  public String getApelido() { return apelido; }
  public void setApelido(String apelido) { this.apelido = apelido; }
  public String getNome() { return nome; }
  public void setNome(String nome) { this.nome = nome; }
  public String getEndereco() { return endereco; }
  public void setEndereco(String endereco) { this.endereco = endereco; }
  public boolean isAtivo() { return ativo; }
  public void setAtivo(boolean ativo) { this.ativo = ativo; }
  public String getMotivoInativo() { return motivoInativo; }
  public void setMotivoInativo(String motivoInativo) { this.motivoInativo = motivoInativo; }
}
