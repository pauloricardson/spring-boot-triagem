package com.triagem.odonto.controller;

import com.triagem.odonto.entity.ConfiguracaoSistema;
import com.triagem.odonto.entity.Usuario;
import com.triagem.odonto.service.ConfiguracaoService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestPart;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

@RestController
@RequestMapping("/api/configuracoes")
public class ConfiguracaoController {

  private final ConfiguracaoService configuracaoService;

  public ConfiguracaoController(ConfiguracaoService configuracaoService) {
    this.configuracaoService = configuracaoService;
  }

  /**
   * Tema de cores do sistema. Leitura pública: a identidade visual é aplicada
   * antes do login (tela inicial, validação de documentos pelo cidadão).
   */
  @GetMapping("/tema")
  public ConfiguracaoSistema obterTema() {
    return configuracaoService.obter();
  }

  // Alteração restrita ao administrador (modo seguro)
  @PutMapping("/tema")
  public ResponseEntity<ConfiguracaoSistema> salvarTema(
      @RequestBody ConfiguracaoSistema tema, @AuthenticationPrincipal Usuario admin) {
    return ResponseEntity.ok(configuracaoService.salvar(tema, admin));
  }

  /** Envio da logo do cliente (imagem até 5 MB: JPG, PNG, WEBP ou GIF). */
  @org.springframework.web.bind.annotation.PostMapping("/logo")
  public ResponseEntity<ConfiguracaoSistema> salvarLogo(
      @RequestPart("logo") MultipartFile arquivo, @AuthenticationPrincipal Usuario admin) {
    return ResponseEntity.ok(configuracaoService.salvarLogo(arquivo, admin));
  }

  /** Remove a logo e volta ao ícone padrão do sistema. */
  @DeleteMapping("/logo")
  public ResponseEntity<ConfiguracaoSistema> removerLogo(@AuthenticationPrincipal Usuario admin) {
    return ResponseEntity.ok(configuracaoService.removerLogo(admin));
  }

  /** Envio do timbre da organização/instituição (imagem até 5 MB: JPG, PNG, WEBP ou GIF). */
  @org.springframework.web.bind.annotation.PostMapping("/timbre")
  public ResponseEntity<ConfiguracaoSistema> salvarTimbre(
      @RequestPart("timbre") MultipartFile arquivo, @AuthenticationPrincipal Usuario admin) {
    return ResponseEntity.ok(configuracaoService.salvarTimbre(arquivo, admin));
  }

  /** Remove o timbre; documentos impressos voltam ao cabeçalho padrão. */
  @DeleteMapping("/timbre")
  public ResponseEntity<ConfiguracaoSistema> removerTimbre(@AuthenticationPrincipal Usuario admin) {
    return ResponseEntity.ok(configuracaoService.removerTimbre(admin));
  }

  /** Envio do favicon (ICO ou PNG até 1 MB). */
  @org.springframework.web.bind.annotation.PostMapping("/favicon")
  public ResponseEntity<ConfiguracaoSistema> salvarFavicon(
      @RequestPart("favicon") MultipartFile arquivo, @AuthenticationPrincipal Usuario admin) {
    return ResponseEntity.ok(configuracaoService.salvarFavicon(arquivo, admin));
  }

  /** Remove o favicon e volta ao padrão do sistema. */
  @DeleteMapping("/favicon")
  public ResponseEntity<ConfiguracaoSistema> removerFavicon(@AuthenticationPrincipal Usuario admin) {
    return ResponseEntity.ok(configuracaoService.removerFavicon(admin));
  }
}
