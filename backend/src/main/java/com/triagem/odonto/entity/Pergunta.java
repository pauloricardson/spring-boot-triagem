package com.triagem.odonto.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;

@Entity
@Table(name = "perguntas")
public class Pergunta extends BaseEntity {

  @Column(nullable = false, columnDefinition = "TEXT")
  private String texto;

  @Column(nullable = false)
  private int pontos;

  @Column(nullable = false)
  private int ordem = 0;

  @Column(nullable = false)
  private boolean ativo = true;

  public String getTexto() { return texto; }
  public void setTexto(String texto) { this.texto = texto; }
  public int getPontos() { return pontos; }
  public void setPontos(int pontos) { this.pontos = pontos; }
  public int getOrdem() { return ordem; }
  public void setOrdem(int ordem) { this.ordem = ordem; }
  public boolean isAtivo() { return ativo; }
  public void setAtivo(boolean ativo) { this.ativo = ativo; }
}
