package com.triagem.odonto.controller;

import com.triagem.odonto.dto.PacienteRequest;
import com.triagem.odonto.entity.Usuario;
import com.triagem.odonto.entity.Paciente;
import com.triagem.odonto.service.PacienteService;
import java.util.List;
import java.util.Map;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/pacientes")
public class PacienteController {

  private final PacienteService pacienteService;

  public PacienteController(PacienteService pacienteService) {
    this.pacienteService = pacienteService;
  }

  @GetMapping("/cpf/{cpf}")
  public Map<String, Object> buscarPorCpf(@PathVariable String cpf, @AuthenticationPrincipal Usuario usuario) {
    return pacienteService.buscarPorCpf(cpf, usuario);
  }

  @GetMapping("/busca")
  public List<Paciente> buscar(@RequestParam String q) {
    return pacienteService.buscar(q);
  }

  @PostMapping
  public ResponseEntity<Paciente> criar(@RequestBody PacienteRequest dados, @AuthenticationPrincipal Usuario usuario) {
    return ResponseEntity.status(HttpStatus.CREATED).body(pacienteService.criar(dados, usuario));
  }

  @PutMapping("/{id}")
  public Paciente atualizar(@PathVariable String id, @RequestBody PacienteRequest dados,
      @AuthenticationPrincipal Usuario usuario) {
    return pacienteService.atualizar(id, dados, usuario);
  }

  @DeleteMapping("/{id}")
  public Map<String, String> excluir(@PathVariable String id, @AuthenticationPrincipal Usuario usuario) {
    pacienteService.excluir(id, usuario);
    return Map.of("mensagem", "Cadastro do paciente excluído com sucesso.");
  }
}
