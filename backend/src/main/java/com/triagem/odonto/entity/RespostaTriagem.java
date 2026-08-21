package com.triagem.odonto.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Embeddable;

/** Resposta de uma pergunta da triagem registrada no momento da emissão da guia. */
@Embeddable
public class RespostaTriagem {

  @Column(name = "pergunta_id")
  private String perguntaId;

  @Column(name = "texto", columnDefinition = "TEXT")
  private String texto;

  @Column(name = "pontos")
  private int pontos;

  @Column(name = "resposta")
  private String resposta; // sim | nao

  public String getPerguntaId() { return perguntaId; }
  public void setPerguntaId(String perguntaId) { this.perguntaId = perguntaId; }
  public String getTexto() { return texto; }
  public void setTexto(String texto) { this.texto = texto; }
  public int getPontos() { return pontos; }
  public void setPontos(int pontos) { this.pontos = pontos; }
  public String getResposta() { return resposta; }
  public void setResposta(String resposta) { this.resposta = resposta; }
}
