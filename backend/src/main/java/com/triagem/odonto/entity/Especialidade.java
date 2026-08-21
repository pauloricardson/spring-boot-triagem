package com.triagem.odonto.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;

@Entity
@Table(name = "especialidades")
public class Especialidade extends BaseEntity {

  @Column(nullable = false)
  private String nome;

  @Column(nullable = false, columnDefinition = "TEXT")
  private String descricao;

  public String getNome() { return nome; }
  public void setNome(String nome) { this.nome = nome; }
  public String getDescricao() { return descricao; }
  public void setDescricao(String descricao) { this.descricao = descricao; }
}
