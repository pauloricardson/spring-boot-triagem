package com.triagem.odonto.service;

import com.triagem.odonto.common.RegraNegocioException;
import com.triagem.odonto.entity.Especialidade;
import com.triagem.odonto.repository.EspecialidadeRepository;
import java.util.List;
import org.springframework.stereotype.Service;

@Service
public class EspecialidadeService {

  private final EspecialidadeRepository especialidades;

  public EspecialidadeService(EspecialidadeRepository especialidades) {
    this.especialidades = especialidades;
  }

  public List<Especialidade> listar() {
    return especialidades.findAllByOrderByNomeAsc();
  }

  public Especialidade criar(String nome, String descricao) {
    if (nome == null || nome.isBlank() || descricao == null || descricao.isBlank()) {
      throw RegraNegocioException.badRequest("Informe o nome de exibição e a descrição da especialidade.");
    }
    if (especialidades.findByNomeIgnoreCase(nome.trim()).isPresent()) {
      throw RegraNegocioException.conflito("Já existe uma especialidade cadastrada com este nome.");
    }

    Especialidade especialidade = new Especialidade();
    especialidade.setNome(nome.trim());
    especialidade.setDescricao(descricao.trim());
    return especialidades.save(especialidade);
  }

  public String excluir(String id) {
    Especialidade especialidade = especialidades.findById(id).orElse(null);
    if (especialidade == null) {
      throw RegraNegocioException.naoEncontrado("Especialidade não encontrada.");
    }
    especialidades.delete(especialidade);
    return "Especialidade \"" + especialidade.getNome() + "\" excluída com sucesso.";
  }
}
