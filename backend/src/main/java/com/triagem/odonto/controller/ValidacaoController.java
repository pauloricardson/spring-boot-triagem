package com.triagem.odonto.controller;

import com.triagem.odonto.service.EncaminhamentoService;
import java.util.List;
import java.util.Map;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api")
public class ValidacaoController {

  private final EncaminhamentoService encaminhamentoService;

  public ValidacaoController(EncaminhamentoService encaminhamentoService) {
    this.encaminhamentoService = encaminhamentoService;
  }

  // Validação pública (sem autenticação) da guia pela chave impressa no documento
  @GetMapping("/validacao/{codigo}")
  public Map<String, Object> validar(@PathVariable String codigo) {
    return encaminhamentoService.validarCodigo(codigo);
  }

  // Consulta pública do andamento dos encaminhamentos do cidadão (CPF + nascimento)
  @GetMapping("/validacao/andamento")
  public List<Map<String, Object>> andamento(
      @RequestParam String cpf, @RequestParam String dataNascimento) {
    return encaminhamentoService.consultarAndamento(cpf, dataNascimento);
  }
}
