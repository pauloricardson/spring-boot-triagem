package com.triagem.odonto.controller;

import com.triagem.odonto.entity.Especialidade;
import com.triagem.odonto.service.EspecialidadeService;
import java.util.List;
import java.util.Map;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/especialidades")
public class EspecialidadeController {

  private final EspecialidadeService especialidadeService;

  public EspecialidadeController(EspecialidadeService especialidadeService) {
    this.especialidadeService = especialidadeService;
  }

  @GetMapping
  public List<Especialidade> listar() {
    return especialidadeService.listar();
  }

  @PostMapping
  public ResponseEntity<Especialidade> criar(@RequestBody Map<String, String> corpo) {
    return ResponseEntity.status(HttpStatus.CREATED)
        .body(especialidadeService.criar(corpo.get("nome"), corpo.get("descricao")));
  }

  @DeleteMapping("/{id}")
  public Map<String, String> excluir(@PathVariable String id) {
    return Map.of("mensagem", especialidadeService.excluir(id));
  }
}
