package com.triagem.odonto.service;

import com.triagem.odonto.common.RegraNegocioException;
import com.triagem.odonto.dto.PacienteRequest;
import com.triagem.odonto.entity.Paciente;
import com.triagem.odonto.entity.Usuario;
import com.triagem.odonto.repository.PacienteRepository;
import com.triagem.odonto.security.CryptoService;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import org.springframework.stereotype.Service;

/** Identificação de pacientes por CPF usada na emissão de encaminhamentos. */
@Service
public class PacienteService {

  private final PacienteRepository pacientes;
  private final AuditService auditoria;

  public PacienteService(PacienteRepository pacientes, AuditService auditoria) {
    this.pacientes = pacientes;
    this.auditoria = auditoria;
  }

  public Map<String, Object> buscarPorCpf(String cpf, Usuario usuario) {
    String digitos = cpf == null ? "" : cpf.replaceAll("\\D", "");
    if (digitos.length() != 11) {
      throw RegraNegocioException.badRequest("CPF inválido.");
    }
    Paciente paciente = pacientes.findByCpfHmac(CryptoService.hmac(digitos)).orElse(null);
    if (paciente != null) {
      auditoria.sucesso(usuario, "VISUALIZOU_PACIENTE", "PACIENTE", paciente.getId());
    }
    Map<String, Object> resposta = new HashMap<>();
    resposta.put("encontrado", paciente != null);
    resposta.put("paciente", paciente);
    return resposta;
  }

  /** Busca de pacientes por CPF (11 dígitos) ou por trecho do nome. */
  public List<Paciente> buscar(String termo) {
    String consulta = termo == null ? "" : termo.trim();
    if (consulta.isEmpty()) {
      return List.of();
    }
    String digitos = consulta.replaceAll("\\D", "");
    if (digitos.length() == 11) {
      return pacientes.findByCpfHmac(CryptoService.hmac(digitos)).stream().toList();
    }
    if (!digitos.isEmpty() && digitos.length() < 11 && consulta.equals(digitos)) {
      throw RegraNegocioException.badRequest("Informe o CPF completo ou busque pelo nome.");
    }
    return pacientes.findTop30ByNomeContainingIgnoreCase(consulta);
  }

  public Paciente criar(PacienteRequest dados, Usuario usuario) {
    validar(dados);
    String cpf = dados.cpf().replaceAll("\\D", "");
    if (pacientes.findByCpfHmac(CryptoService.hmac(cpf)).isPresent()) {
      throw RegraNegocioException.conflito("Já existe um paciente cadastrado com este CPF.");
    }
    Paciente salvo = pacientes.save(montar(new Paciente(), dados, cpf));
    auditoria.sucesso(usuario, "CRIOU_PACIENTE", "PACIENTE", salvo.getId());
    return salvo;
  }

  public Paciente atualizar(String id, PacienteRequest dados, Usuario usuario) {
    validar(dados);
    Paciente paciente = pacientes.findById(id).orElse(null);
    if (paciente == null) {
      throw RegraNegocioException.naoEncontrado("Paciente não encontrado.");
    }
    Paciente salvo = pacientes.save(montar(paciente, dados, dados.cpf().replaceAll("\\D", "")));
    auditoria.sucesso(usuario, "ALTEROU_PACIENTE", "PACIENTE", id);
    return salvo;
  }

  private void validar(PacienteRequest dados) {
    if (dados.campoFaltando()) {
      throw RegraNegocioException.badRequest(
          "Informe os seguintes campos: nome, CPF, sexo, data de nascimento, telefone/WhatsApp, "
              + "nome da mãe e município de nascimento.");
    }
  }

  private Paciente montar(Paciente paciente, PacienteRequest dados, String cpf) {
    paciente.setNome(dados.nome().trim());
    paciente.setCpf(cpf);
    paciente.setCpfHmac(CryptoService.hmac(cpf));
    paciente.setSexo(dados.sexo());
    paciente.setDataNascimento(dados.dataNascimento());
    paciente.setTelefone(dados.telefone().trim());
    paciente.setNomeMae(dados.nomeMae().trim());
    paciente.setMunicipioNascimento(dados.municipioNascimento().trim());
    paciente.setEndereco(dados.endereco() == null ? null : dados.endereco().trim());
    paciente.setEmail(dados.email() == null || dados.email().isBlank()
        ? null : dados.email().trim().toLowerCase());
    paciente.setAgenteSaude(dados.agenteSaude() == null ? null : dados.agenteSaude().trim());
    return paciente;
  }

  /** Exclusão do cadastro: as guias já emitidas preservam a cópia dos dados. */
  public void excluir(String id, Usuario usuario) {
    Paciente paciente = pacientes.findById(id).orElse(null);
    if (paciente == null) {
      throw RegraNegocioException.naoEncontrado("Paciente não encontrado.");
    }
    pacientes.delete(paciente);
    auditoria.sucesso(usuario, "EXCLUIU_PACIENTE", "PACIENTE", id);
  }
}
