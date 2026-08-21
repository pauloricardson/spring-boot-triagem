package com.triagem.odonto.controller;

import com.triagem.odonto.entity.Slide;
import com.triagem.odonto.entity.Usuario;
import com.triagem.odonto.service.SlideService;
import java.util.List;
import java.util.Map;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RequestPart;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

@RestController
@RequestMapping("/api/slides")
public class SlideController {

  private final SlideService slideService;

  public SlideController(SlideService slideService) {
    this.slideService = slideService;
  }

  @GetMapping
  public List<Slide> listar() {
    return slideService.listar();
  }

  @PostMapping
  public ResponseEntity<Slide> criar(
      @RequestParam(required = false) String tag,
      @RequestParam String titulo,
      @RequestParam(required = false) String descricao,
      @RequestParam(required = false) String textoCompleto,
      @RequestParam(required = false) Integer ordem,
      @RequestPart("imagem") MultipartFile imagem, @AuthenticationPrincipal Usuario gestor) {
    Slide slide = slideService.criar(tag, titulo, descricao, textoCompleto, ordem, imagem, gestor);
    return ResponseEntity.status(HttpStatus.CREATED).body(slide);
  }

  @PatchMapping("/{id}")
  public Slide atualizar(
      @PathVariable String id,
      @RequestParam(required = false) String tag,
      @RequestParam String titulo,
      @RequestParam(required = false) String descricao,
      @RequestParam(required = false) String textoCompleto,
      @RequestParam(required = false) Integer ordem,
      @RequestPart(value = "imagem", required = false) MultipartFile imagem) {
    return slideService.atualizar(id, tag, titulo, descricao, textoCompleto, ordem, imagem);
  }

  @DeleteMapping("/{id}")
  public Map<String, String> remover(@PathVariable String id, @AuthenticationPrincipal Usuario gestor) {
    return Map.of("mensagem", slideService.remover(id, gestor));
  }
}
