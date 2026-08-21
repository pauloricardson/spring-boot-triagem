package com.triagem.odonto.entity;

import jakarta.persistence.CollectionTable;
import jakarta.persistence.Entity;
import jakarta.persistence.ElementCollection;
import jakarta.persistence.FetchType;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.OrderColumn;
import jakarta.persistence.Table;
import java.util.ArrayList;
import java.util.List;

/** Metodologia de classificação de risco da triagem (uma única linha na tabela). */
@Entity
@Table(name = "classificacao_risco")
public class ClassificacaoRisco extends BaseEntity {

  @ElementCollection(fetch = FetchType.EAGER)
  @CollectionTable(name = "classificacao_regras", joinColumns = @JoinColumn(name = "classificacao_id"))
  @OrderColumn(name = "posicao")
  private List<RegraClassificacao> regras = new ArrayList<>();

  public List<RegraClassificacao> getRegras() { return regras; }
  public void setRegras(List<RegraClassificacao> regras) { this.regras = regras; }
}
