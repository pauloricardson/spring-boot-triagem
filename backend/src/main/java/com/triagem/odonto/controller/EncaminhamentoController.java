package com.triagem.odonto.controller;

import com.triagem.odonto.entity.Encaminhamento;
import com.triagem.odonto.entity.Usuario;
import com.triagem.odonto.service.EncaminhamentoService;
import java.util.List;
import java.util.Map;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/encaminhamentos")
public class EncaminhamentoController {

  private final EncaminhamentoService encaminhamentoService;

  public EncaminhamentoController(EncaminhamentoService encaminhamentoService) {
    this.encaminhamentoService = encaminhamentoService;
  }

  @GetMapping
  public List<Encaminhamento> listar(@AuthenticationPrincipal Usuario usuario) {
    return encaminhamentoService.listar(usuario);
  }

  // Antes de /:id para não ser capturado como id
  @GetMapping("/reimpressao")
  public List<Encaminhamento> reimpressao(
      @RequestParam String cpf,
      @RequestParam String dataNascimento,
      @AuthenticationPrincipal Usuario usuario) {
    return encaminhamentoService.buscarParaReimpressao(cpf, dataNascimento, usuario);
  }

  @GetMapping("/{id}")
  public Encaminhamento obter(@PathVariable String id, @AuthenticationPrincipal Usuario usuario) {
    return encaminhamentoService.obter(id, usuario);
  }

  @PostMapping
  public ResponseEntity<Encaminhamento> criar(
      @RequestBody EncaminhamentoService.CriarEncaminhamentoDados dados,
      @AuthenticationPrincipal Usuario dentista) {
    return ResponseEntity.status(HttpStatus.CREATED).body(encaminhamentoService.criar(dados, dentista));
  }

  @PatchMapping("/{id}/status")
  public Encaminhamento atualizarStatus(@PathVariable String id, @RequestBody Map<String, String> corpo,
      @AuthenticationPrincipal Usuario gestor) {
    return encaminhamentoService.atualizarStatus(id, corpo.get("status"), corpo.get("dataAgendamento"),
        corpo.get("idAgendamento"), corpo.get("localAgendamento"), corpo.get("observacoesAgendamento"), gestor);
  }
}
