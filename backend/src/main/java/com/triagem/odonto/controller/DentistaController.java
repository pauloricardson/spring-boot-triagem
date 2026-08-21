package com.triagem.odonto.controller;

import com.triagem.odonto.dto.UsuarioPublico;
import com.triagem.odonto.dto.UsuarioRequest;
import com.triagem.odonto.entity.Usuario;
import com.triagem.odonto.service.DentistaService;
import jakarta.validation.Valid;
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
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/dentistas")
public class DentistaController {

  private final DentistaService dentistaService;

  public DentistaController(DentistaService dentistaService) {
    this.dentistaService = dentistaService;
  }

  @GetMapping
  public List<UsuarioPublico> listar() {
    return dentistaService.listar();
  }

  @PostMapping
  public ResponseEntity<UsuarioPublico> criar(@Valid @RequestBody UsuarioRequest dados,
      @AuthenticationPrincipal Usuario gestor) {
    return ResponseEntity.status(HttpStatus.CREATED).body(dentistaService.criar(dados, gestor));
  }

  @PatchMapping("/{id}")
  public UsuarioPublico atualizar(@PathVariable String id, @Valid @RequestBody UsuarioRequest dados,
      @AuthenticationPrincipal Usuario gestor) {
    return dentistaService.atualizar(id, dados, gestor);
  }

  @PatchMapping("/{id}/ativo")
  public UsuarioPublico alternarAtivo(@PathVariable String id, @AuthenticationPrincipal Usuario gestor) {
    return dentistaService.alternarAtivo(id, gestor);
  }

  @PatchMapping("/{id}/redefinir-senha")
  public Map<String, String> redefinirSenha(@PathVariable String id, @AuthenticationPrincipal Usuario gestor) {
    return Map.of("mensagem", dentistaService.redefinirSenha(id, gestor));
  }

  @DeleteMapping("/{id}")
  public Map<String, String> excluir(@PathVariable String id, @AuthenticationPrincipal Usuario gestor) {
    return Map.of("mensagem", dentistaService.excluir(id, gestor));
  }
}
