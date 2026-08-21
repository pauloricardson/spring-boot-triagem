package com.triagem.odonto.service;

import com.triagem.odonto.common.RegraNegocioException;
import com.triagem.odonto.entity.Pergunta;
import com.triagem.odonto.repository.PerguntaRepository;
import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Perguntas do formulário de triagem, com ordenação arrastar-e-soltar. */
@Service
public class PerguntaService {

  private final PerguntaRepository perguntas;

  public PerguntaService(PerguntaRepository perguntas) {
    this.perguntas = perguntas;
  }

  public List<Pergunta> listar() {
    return perguntas.findAllByOrderByOrdemAscCreatedAtAsc();
  }

  public record PerguntaDados(String texto, Integer pontos) {}

  public Pergunta criar(PerguntaDados dados) {
    if (dados.texto() == null || dados.texto().isBlank()) {
      throw RegraNegocioException.badRequest("Informe o texto da pergunta.");
    }
    int pontos = validarPontos(dados.pontos());
    int ordem = perguntas.findFirstByOrderByOrdemDesc().map(Pergunta::getOrdem).orElse(0) + 1;

    Pergunta pergunta = new Pergunta();
    pergunta.setTexto(dados.texto().trim());
    pergunta.setPontos(pontos);
    pergunta.setOrdem(ordem);
    return perguntas.save(pergunta);
  }

  public Pergunta atualizar(String id, PerguntaDados dados) {
    Pergunta pergunta = buscar(id);
    if (dados.texto() == null || dados.texto().isBlank()) {
      throw RegraNegocioException.badRequest("Informe o texto da pergunta.");
    }
    pergunta.setTexto(dados.texto().trim());
    pergunta.setPontos(validarPontos(dados.pontos()));
    return perguntas.save(pergunta);
  }

  public String excluir(String id) {
    Pergunta pergunta = buscar(id);
    perguntas.delete(pergunta);
    return "Pergunta excluída com sucesso.";
  }

  /** Pergunta oculta não aparece na triagem, mas continua cadastrada. */
  public Pergunta alternarAtivo(String id) {
    Pergunta pergunta = buscar(id);
    pergunta.setAtivo(!pergunta.isAtivo());
    return perguntas.save(pergunta);
  }

  @Transactional
  public List<Pergunta> reordenar(List<String> ordem) {
    if (ordem == null || ordem.isEmpty()) {
      throw RegraNegocioException.badRequest("Envie a lista de ids na nova ordem.");
    }
    for (int i = 0; i < ordem.size(); i++) {
      Pergunta pergunta = buscar(ordem.get(i));
      pergunta.setOrdem(i + 1);
      perguntas.save(pergunta);
    }
    return listar();
  }

  private Pergunta buscar(String id) {
    return perguntas.findById(id)
        .orElseThrow(() -> RegraNegocioException.naoEncontrado("Pergunta não encontrada."));
  }

  private int validarPontos(Integer pontos) {
    if (pontos == null || pontos < 0) {
      throw RegraNegocioException.badRequest("Informe uma pontuação válida (número maior ou igual a zero).");
    }
    return pontos;
  }
}
