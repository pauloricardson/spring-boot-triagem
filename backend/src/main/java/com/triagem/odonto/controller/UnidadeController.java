package com.triagem.odonto.controller;

import com.triagem.odonto.entity.Unidade;
import com.triagem.odonto.entity.Usuario;
import com.triagem.odonto.service.UnidadeService;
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
@RequestMapping("/api/unidades")
public class UnidadeController {

  private final UnidadeService unidadeService;

  public UnidadeController(UnidadeService unidadeService) {
    this.unidadeService = unidadeService;
  }

  @GetMapping
  public List<Unidade> listar() {
    return unidadeService.listar();
  }

  @GetMapping("/minha")
  public Unidade minhaUnidade(@AuthenticationPrincipal Usuario usuario) {
    return unidadeService.minhaUnidade(usuario);
  }

  @GetMapping("/verificar-cnes/{cnes}")
  public Map<String, Object> verificarCnes(@PathVariable String cnes) {
    return unidadeService.verificarCnes(cnes);
  }

  @PostMapping
  public ResponseEntity<Unidade> criar(@RequestBody UnidadeService.UnidadeDados dados,
      @AuthenticationPrincipal Usuario gestor) {
    return ResponseEntity.status(HttpStatus.CREATED).body(unidadeService.criar(dados, gestor));
  }

  @PatchMapping("/{id}")
  public Unidade atualizar(@PathVariable String id, @RequestBody UnidadeService.UnidadeDados dados) {
    return unidadeService.atualizar(id, dados);
  }

  @PatchMapping("/{id}/ativo")
  public Unidade alternarAtivo(@PathVariable String id, @RequestBody(required = false) Map<String, String> corpo) {
    return unidadeService.alternarAtivo(id, corpo == null ? null : corpo.get("motivo"));
  }

  @DeleteMapping("/{id}")
  public Map<String, String> excluir(@PathVariable String id, @AuthenticationPrincipal Usuario gestor) {
    return Map.of("mensagem", unidadeService.excluir(id, gestor));
  }
}
