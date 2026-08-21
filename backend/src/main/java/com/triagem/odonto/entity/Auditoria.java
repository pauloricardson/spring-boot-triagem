package com.triagem.odonto.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Index;
import jakarta.persistence.Table;
import java.time.LocalDateTime;

/**
 * Trilha de auditoria de operações relevantes (login, acessos a dados de
 * pacientes, criação/alteração/exclusão de registros).
 *
 * Nunca registrar aqui dados pessoais sensíveis: apenas identificadores
 * internos (id do usuário, id da entidade), ação, resultado, IP e data/hora.
 */
@Entity
@Table(
    name = "auditoria",
    indexes = {
      @Index(name = "idx_aud_usuario", columnList = "usuario_id"),
      @Index(name = "idx_aud_criado", columnList = "created_at"),
    })
public class Auditoria extends BaseEntity {

  @Column(name = "usuario_id")
  private String usuarioId;

  @Column(name = "acao", nullable = false, length = 50)
  private String acao;

  @Column(name = "entidade", nullable = false, length = 50)
  private String entidade;

  @Column(name = "entidade_id")
  private String entidadeId;

  @Column(nullable = false, length = 20)
  private String resultado; // SUCESSO | FALHA

  @Column(length = 45)
  private String ip;

  public String getUsuarioId() { return usuarioId; }
  public void setUsuarioId(String usuarioId) { this.usuarioId = usuarioId; }
  public String getAcao() { return acao; }
  public void setAcao(String acao) { this.acao = acao; }
  public String getEntidade() { return entidade; }
  public void setEntidade(String entidade) { this.entidade = entidade; }
  public String getEntidadeId() { return entidadeId; }
  public void setEntidadeId(String entidadeId) { this.entidadeId = entidadeId; }
  public String getResultado() { return resultado; }
  public void setResultado(String resultado) { this.resultado = resultado; }
  public String getIp() { return ip; }
  public void setIp(String ip) { this.ip = ip; }
}
