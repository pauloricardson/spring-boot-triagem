package com.triagem.odonto.controller;

import com.triagem.odonto.dto.UsuarioPublico;
import com.triagem.odonto.dto.UsuarioRequest;
import com.triagem.odonto.entity.Usuario;
import com.triagem.odonto.service.UsuarioService;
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
@RequestMapping("/api/usuarios")
public class UsuarioController {

  private final UsuarioService usuarioService;

  public UsuarioController(UsuarioService usuarioService) {
    this.usuarioService = usuarioService;
  }

  @GetMapping
  public List<UsuarioPublico> listar() {
    return usuarioService.listar();
  }

  @PostMapping
  public ResponseEntity<UsuarioPublico> criar(@Valid @RequestBody UsuarioRequest dados,
      @AuthenticationPrincipal Usuario admin) {
    return ResponseEntity.status(HttpStatus.CREATED).body(usuarioService.criarGestor(dados, admin));
  }

  @PatchMapping("/me")
  public UsuarioPublico atualizarPerfil(
      @AuthenticationPrincipal Usuario usuario, @RequestBody Map<String, String> corpo) {
    return usuarioService.atualizarPerfil(usuario, corpo.get("email"));
  }

  @DeleteMapping("/{id}")
  public Map<String, String> excluir(@PathVariable String id, @AuthenticationPrincipal Usuario admin) {
    return Map.of("mensagem", usuarioService.excluir(id, admin));
  }

  @PatchMapping("/{id}/ativo")
  public UsuarioPublico alternarAtivo(@PathVariable String id, @AuthenticationPrincipal Usuario admin) {
    return usuarioService.alternarAtivo(id, admin);
  }

  @PatchMapping("/{id}/redefinir-senha")
  public Map<String, String> redefinirSenha(@PathVariable String id, @AuthenticationPrincipal Usuario admin) {
    return Map.of("mensagem", usuarioService.redefinirSenha(id, admin));
  }
}
