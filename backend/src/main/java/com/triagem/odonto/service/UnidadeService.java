package com.triagem.odonto.service;

import com.triagem.odonto.common.RegraNegocioException;
import com.triagem.odonto.entity.Unidade;
import com.triagem.odonto.entity.Usuario;
import com.triagem.odonto.entity.Usuario;
import com.triagem.odonto.repository.UnidadeRepository;
import java.util.List;
import java.util.Map;
import org.springframework.stereotype.Service;

/** Cadastro de unidades de saúde (por CNES), usado no vínculo dos profissionais. */
@Service
public class UnidadeService {

  private final UnidadeRepository unidades;
  private final AuditService auditoria;

  public UnidadeService(UnidadeRepository unidades, AuditService auditoria) {
    this.unidades = unidades;
    this.auditoria = auditoria;
  }

  public List<Unidade> listar() {
    return unidades.findAllByOrderByCreatedAtDesc();
  }

  public record UnidadeDados(String cnes, String apelido, String nome, String endereco) {}

  public Unidade criar(UnidadeDados dados, Usuario gestor) {
    String cnes = dados.cnes() == null ? "" : dados.cnes().replaceAll("\\D", "");
    if (cnes.isBlank()) {
      throw RegraNegocioException.badRequest("Informe o número do CNES da unidade.");
    }
    if (vazio(dados.apelido()) || vazio(dados.nome()) || vazio(dados.endereco())) {
      throw RegraNegocioException.badRequest("Informe apelido, nome e endereço da unidade.");
    }
    if (unidades.findByCnes(cnes).isPresent()) {
      throw RegraNegocioException.conflito("Já existe uma unidade cadastrada com este CNES.");
    }

    Unidade unidade = new Unidade();
    preencher(unidade, cnes, dados);
    Unidade salvo = unidades.save(unidade);
    auditoria.sucesso(gestor, "CRIOU_UNIDADE", "UNIDADE", salvo.getId());
    return salvo;
  }

  public Unidade atualizar(String id, UnidadeDados dados) {
    Unidade unidade = unidades.findById(id).orElse(null);
    if (unidade == null) {
      throw RegraNegocioException.naoEncontrado("Unidade não encontrada.");
    }

    String cnes = dados.cnes() == null ? "" : dados.cnes().replaceAll("\\D", "");
    if (cnes.isBlank() || vazio(dados.apelido()) || vazio(dados.nome()) || vazio(dados.endereco())) {
      throw RegraNegocioException.badRequest("Informe CNES, apelido, nome e endereço da unidade.");
    }
    unidades.findByCnes(cnes).filter(u -> !u.getId().equals(id)).ifPresent(u -> {
      throw RegraNegocioException.conflito("Outra unidade já usa este CNES.");
    });

    preencher(unidade, cnes, dados);
    return unidades.save(unidade);
  }

  public Unidade alternarAtivo(String id, String motivo) {
    Unidade unidade = unidades.findById(id).orElse(null);
    if (unidade == null) {
      throw RegraNegocioException.naoEncontrado("Unidade não encontrada.");
    }

    if (unidade.isAtivo()) {
      // Ao inativar, o motivo é obrigatório e fica registrado
      if (motivo == null || motivo.isBlank()) {
        throw RegraNegocioException.badRequest("Informe o motivo da inativação da unidade.");
      }
      unidade.setAtivo(false);
      unidade.setMotivoInativo(motivo.trim());
    } else {
      unidade.setAtivo(true);
      unidade.setMotivoInativo(null);
    }
    return unidades.save(unidade);
  }

  public String excluir(String id, Usuario gestor) {
    Unidade unidade = unidades.findById(id).orElse(null);
    if (unidade == null) {
      throw RegraNegocioException.naoEncontrado("Unidade não encontrada.");
    }
    unidades.delete(unidade);
    auditoria.sucesso(gestor, "EXCLUIU_UNIDADE", "UNIDADE", id);
    return "Unidade " + unidade.getApelido() + " excluída com sucesso.";
  }

  /** Verificação usada pelo cadastro rápido (evita duplicar unidade). */
  public Map<String, Object> verificarCnes(String cnes) {
    String digitos = cnes == null ? "" : cnes.replaceAll("\\D", "");
    Unidade unidade = unidades.findByCnes(digitos).orElse(null);
    Map<String, Object> resposta = new java.util.HashMap<>();
    resposta.put("existe", unidade != null);
    resposta.put("unidade", unidade);
    return resposta;
  }

  /** Dados da unidade vinculada ao dentista logado (usados na guia impressa). */
  public Unidade minhaUnidade(Usuario usuario) {
    if (usuario.getUnidadeSaude() == null || usuario.getUnidadeSaude().isBlank()) {
      throw RegraNegocioException.naoEncontrado("Nenhuma unidade vinculada ao profissional.");
    }
    return unidades.findByApelido(usuario.getUnidadeSaude().trim())
        .orElseThrow(() -> RegraNegocioException.naoEncontrado("Unidade de saúde não encontrada."));
  }

  private void preencher(Unidade unidade, String cnes, UnidadeDados dados) {
    unidade.setCnes(cnes);
    unidade.setApelido(dados.apelido().trim());
    unidade.setNome(dados.nome().trim());
    unidade.setEndereco(dados.endereco().trim());
  }

  private static boolean vazio(String valor) {
    return valor == null || valor.isBlank();
  }
}
