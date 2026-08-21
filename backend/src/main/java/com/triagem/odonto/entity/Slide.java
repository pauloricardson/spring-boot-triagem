package com.triagem.odonto.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;

@Entity
@Table(name = "slides")
public class Slide extends BaseEntity {

  private String tag;

  @Column(nullable = false)
  private String titulo;

  @Column(columnDefinition = "TEXT")
  private String descricao;

  @Column(name = "texto_completo", columnDefinition = "TEXT")
  private String textoCompleto;

  @Column(nullable = false)
  private String imagem;

  @Column(nullable = false)
  private int ordem = 0;

  public String getTag() { return tag; }
  public void setTag(String tag) { this.tag = tag; }
  public String getTitulo() { return titulo; }
  public void setTitulo(String titulo) { this.titulo = titulo; }
  public String getDescricao() { return descricao; }
  public void setDescricao(String descricao) { this.descricao = descricao; }
  public String getTextoCompleto() { return textoCompleto; }
  public void setTextoCompleto(String textoCompleto) { this.textoCompleto = textoCompleto; }
  public String getImagem() { return imagem; }
  public void setImagem(String imagem) { this.imagem = imagem; }
  public int getOrdem() { return ordem; }
  public void setOrdem(int ordem) { this.ordem = ordem; }
}
