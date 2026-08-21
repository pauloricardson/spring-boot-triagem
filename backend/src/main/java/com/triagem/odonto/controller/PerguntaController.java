package com.triagem.odonto.controller;

import com.triagem.odonto.entity.Pergunta;
import com.triagem.odonto.service.PerguntaService;
import java.util.List;
import java.util.Map;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/perguntas")
public class PerguntaController {

  private final PerguntaService perguntaService;

  public PerguntaController(PerguntaService perguntaService) {
    this.perguntaService = perguntaService;
  }

  @GetMapping
  public List<Pergunta> listar() {
    return perguntaService.listar();
  }

  @PutMapping("/ordem")
  public List<Pergunta> reordenar(@RequestBody Map<String, List<String>> corpo) {
    return perguntaService.reordenar(corpo.get("ordem"));
  }

  @PostMapping
  public ResponseEntity<Pergunta> criar(@RequestBody PerguntaService.PerguntaDados dados) {
    return ResponseEntity.status(HttpStatus.CREATED).body(perguntaService.criar(dados));
  }

  @PatchMapping("/{id}")
  public Pergunta atualizar(@PathVariable String id, @RequestBody PerguntaService.PerguntaDados dados) {
    return perguntaService.atualizar(id, dados);
  }

  @PatchMapping("/{id}/ativo")
  public Pergunta alternarAtivo(@PathVariable String id) {
    return perguntaService.alternarAtivo(id);
  }

  @DeleteMapping("/{id}")
  public Map<String, String> excluir(@PathVariable String id) {
    return Map.of("mensagem", perguntaService.excluir(id));
  }
}
