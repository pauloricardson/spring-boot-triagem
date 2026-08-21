package com.triagem.odonto.service;

import com.triagem.odonto.common.RegraNegocioException;
import com.triagem.odonto.entity.ClassificacaoRisco;
import com.triagem.odonto.entity.RegraClassificacao;
import com.triagem.odonto.repository.ClassificacaoRepository;
import java.util.List;
import org.springframework.stereotype.Service;

/** Metodologia de classificação de risco (singleton: uma única configuração). */
@Service
public class ClassificacaoService {

  // Metodologia padrão (mesmos valores do protocolo original)
  private static final List<RegraClassificacao> REGRAS_PADRAO = List.of(
      regra(64, "EMERGÊNCIA", "Risco Altíssimo", "Imediato a 24h", "Fila 1"),
      regra(32, "MUITO URGENTE", "Risco Alto", "Até 7 dias", "Fila 2"),
      regra(16, "URGENTE", "Risco Médio", "Até 30 dias", "Fila 3"),
      regra(4, "POUCO URGENTE", "Risco Baixo", "Até 3 meses", "Fila 4"),
      regra(0, "NÃO URGENTE", "Sem risco", "Até 6 meses", "Fila 5"));

  private final ClassificacaoRepository classificacoes;

  public ClassificacaoService(ClassificacaoRepository classificacoes) {
    this.classificacoes = classificacoes;
  }

  public ClassificacaoRisco obter() {
    return classificacoes.findAll().stream().findFirst().orElseGet(() -> {
      ClassificacaoRisco config = new ClassificacaoRisco();
      config.setRegras(new java.util.ArrayList<>(REGRAS_PADRAO));
      return classificacoes.save(config);
    });
  }

  public ClassificacaoRisco salvar(List<RegraClassificacao> regras) {
    if (regras == null || regras.isEmpty()) {
      throw RegraNegocioException.badRequest("Envie a lista de regras de classificação.");
    }
    for (RegraClassificacao regra : regras) {
      if (regra == null || regra.getMinimo() < 0) {
        throw RegraNegocioException.badRequest("Informe uma pontuação mínima válida em todas as regras.");
      }
      if (vazio(regra.getTitulo()) || vazio(regra.getNivel()) || vazio(regra.getTempo()) || vazio(regra.getFila())) {
        throw RegraNegocioException.badRequest("Preencha título, nível, tempo de espera e fila em todas as regras.");
      }
    }

    ClassificacaoRisco config = obter();
    config.setRegras(new java.util.ArrayList<>(regras));
    return classificacoes.save(config);
  }

  private static RegraClassificacao regra(int minimo, String titulo, String nivel, String tempo, String fila) {
    RegraClassificacao r = new RegraClassificacao();
    r.setMinimo(minimo);
    r.setTitulo(titulo);
    r.setNivel(nivel);
    r.setTempo(tempo);
    r.setFila(fila);
    return r;
  }

  private static boolean vazio(String valor) {
    return valor == null || valor.isBlank();
  }
}
