package com.triagem.odonto.service;

import com.triagem.odonto.common.RegraNegocioException;
import com.triagem.odonto.entity.Slide;
import com.triagem.odonto.entity.Usuario;
import com.triagem.odonto.repository.SlideRepository;
import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

/** Slides do mural informativo da página inicial (com imagem no sistema de arquivos). */
@Service
public class SlideService {

  private final SlideRepository slides;
  private final StorageService storage;
  private final AuditService auditoria;

  public SlideService(SlideRepository slides, StorageService storage, AuditService auditoria) {
    this.slides = slides;
    this.storage = storage;
    this.auditoria = auditoria;
  }

  public List<Slide> listar() {
    return slides.findAllByOrderByOrdemAscCreatedAtAsc();
  }

  public Slide criar(String tag, String titulo, String descricao, String textoCompleto, Integer ordem,
      MultipartFile imagem, Usuario gestor) {
    if (titulo == null || titulo.isBlank()) {
      throw RegraNegocioException.badRequest("O título do informativo é obrigatório.");
    }
    Slide slide = new Slide();
    slide.setImagem(storage.salvar(imagem));
    preencher(slide, tag, titulo, descricao, textoCompleto, ordem);
    Slide salvo = slides.save(slide);
    auditoria.sucesso(gestor, "CRIOU_SLIDE", "SLIDE", salvo.getId());
    return salvo;
  }

  public Slide atualizar(String id, String tag, String titulo, String descricao, String textoCompleto,
      Integer ordem, MultipartFile imagem) {
    Slide slide = slides.findById(id).orElse(null);
    if (slide == null) {
      throw RegraNegocioException.naoEncontrado("Slide não encontrado.");
    }
    if (titulo == null || titulo.isBlank()) {
      throw RegraNegocioException.badRequest("O título do informativo é obrigatório.");
    }

    // Troca a imagem apenas se um novo arquivo foi enviado
    String imagemAntiga = null;
    if (imagem != null && !imagem.isEmpty()) {
      imagemAntiga = slide.getImagem();
      slide.setImagem(storage.salvar(imagem));
    }

    preencher(slide, tag, titulo, descricao, textoCompleto, ordem);
    Slide atualizado = slides.save(slide);
    if (imagemAntiga != null) storage.remover(imagemAntiga);
    return atualizado;
  }

  public String remover(String id, Usuario gestor) {
    Slide slide = slides.findById(id).orElse(null);
    if (slide == null) {
      throw RegraNegocioException.naoEncontrado("Slide não encontrado.");
    }
    slides.delete(slide);
    storage.remover(slide.getImagem());
    auditoria.sucesso(gestor, "EXCLUIU_SLIDE", "SLIDE", id);
    return "Slide removido com sucesso.";
  }

  private void preencher(Slide slide, String tag, String titulo, String descricao, String textoCompleto, Integer ordem) {
    slide.setTag(tag);
    slide.setTitulo(titulo);
    slide.setDescricao(descricao);
    slide.setTextoCompleto(textoCompleto);
    slide.setOrdem(ordem == null ? 0 : ordem);
  }
}
