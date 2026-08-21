package com.triagem.odonto.controller;

import com.triagem.odonto.entity.ClassificacaoRisco;
import com.triagem.odonto.entity.RegraClassificacao;
import com.triagem.odonto.service.ClassificacaoService;
import java.util.List;
import java.util.Map;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/classificacao-risco")
public class ClassificacaoController {

  private final ClassificacaoService classificacaoService;

  public ClassificacaoController(ClassificacaoService classificacaoService) {
    this.classificacaoService = classificacaoService;
  }

  @GetMapping
  public ClassificacaoRisco obter() {
    return classificacaoService.obter();
  }

  @PutMapping
  public ClassificacaoRisco salvar(@RequestBody Map<String, List<RegraClassificacao>> corpo) {
    return classificacaoService.salvar(corpo.get("regras"));
  }
}
