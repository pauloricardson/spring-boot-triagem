package com.triagem.odonto.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Embeddable;

/** Regra da metodologia de classificação de risco (título, nível, tempo e fila). */
@Embeddable
public class RegraClassificacao {

  @Column(name = "minimo", nullable = false)
  private int minimo;

  @Column(name = "titulo", nullable = false)
  private String titulo;

  @Column(name = "nivel", nullable = false)
  private String nivel;

  @Column(name = "tempo", nullable = false)
  private String tempo;

  @Column(name = "fila", nullable = false)
  private String fila;

  public int getMinimo() { return minimo; }
  public void setMinimo(int minimo) { this.minimo = minimo; }
  public String getTitulo() { return titulo; }
  public void setTitulo(String titulo) { this.titulo = titulo; }
  public String getNivel() { return nivel; }
  public void setNivel(String nivel) { this.nivel = nivel; }
  public String getTempo() { return tempo; }
  public void setTempo(String tempo) { this.tempo = tempo; }
  public String getFila() { return fila; }
  public void setFila(String fila) { this.fila = fila; }
}
