package com.triagem.odonto.entity;

import jakarta.persistence.CollectionTable;
import jakarta.persistence.Column;
import jakarta.persistence.Convert;
import jakarta.persistence.ElementCollection;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.Index;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.OrderColumn;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(
    name = "encaminhamentos",
    indexes = {
      @Index(name = "idx_enc_paciente", columnList = "paciente_id"),
      @Index(name = "idx_enc_dentista", columnList = "dentista_id"),
      @Index(name = "idx_enc_cpf_hmac", columnList = "cpf_hmac"),
    },
    uniqueConstraints = @UniqueConstraint(name = "uk_enc_codigo", columnNames = "codigo_verificador"))
public class Encaminhamento extends BaseEntity {

  // Cópia dos dados do paciente no momento da emissão
  @Column(nullable = false)
  private String paciente;

  @Column(name = "paciente_id")
  private String pacienteId;

  @Column(nullable = false, columnDefinition = "TEXT")
  @Convert(converter = CampoCriptografadoConverter.class)
  private String cpf;

  /** HMAC do CPF para a busca de reimpressão por CPF + data de nascimento. */
  @Column(name = "cpf_hmac", nullable = false, length = 64)
  private String cpfHmac;

  @Column(nullable = false)
  private String sexo;

  @Column(name = "data_nascimento", nullable = false)
  private LocalDate dataNascimento;

  @Column(nullable = false, columnDefinition = "TEXT")
  @Convert(converter = CampoCriptografadoConverter.class)
  private String telefone;

  @Column(name = "nome_mae", nullable = false, columnDefinition = "TEXT")
  @Convert(converter = CampoCriptografadoConverter.class)
  private String nomeMae;

  @Column(name = "municipio_nascimento", nullable = false)
  private String municipioNascimento;

  /** Cópia do endereço e da agente de saúde (ACS) no momento da emissão. */
  @Column(name = "endereco_paciente", columnDefinition = "TEXT")
  @Convert(converter = CampoCriptografadoConverter.class)
  private String enderecoPaciente;

  @Column(name = "agente_saude", columnDefinition = "TEXT")
  @Convert(converter = CampoCriptografadoConverter.class)
  private String agenteSaude;

  // Dados do encaminhamento
  @Column(name = "especialidade_id", nullable = false)
  private String especialidadeId;

  @Column(name = "especialidade_nome")
  private String especialidadeNome;

  /** Descrição da especialidade no momento da emissão (exibida na guia). */
  @Column(name = "especialidade_descricao", columnDefinition = "TEXT")
  private String especialidadeDescricao;

  @Column(nullable = false, columnDefinition = "TEXT")
  private String motivo;

  // Campos clínicos sensíveis: hipótese diagnóstica e observações criptografados
  @Column(name = "hipotese_diagnostico", columnDefinition = "TEXT")
  @Convert(converter = CampoCriptografadoConverter.class)
  private String hipoteseDiagnostico; // CID-10 (opcional)

  @Column(columnDefinition = "TEXT")
  @Convert(converter = CampoCriptografadoConverter.class)
  private String observacoes;

  @ElementCollection(fetch = FetchType.EAGER)
  @CollectionTable(name = "encaminhamento_triagem", joinColumns = @JoinColumn(name = "encaminhamento_id"))
  @OrderColumn(name = "posicao")
  private List<RespostaTriagem> triagem = new ArrayList<>();

  @Column(name = "pontuacao_triagem", nullable = false)
  private int pontuacaoTriagem = 0;

  @Column(nullable = false)
  private String dentista;

  @Column(name = "dentista_id")
  private String dentistaId;

  /** Cópia dos dados do profissional no momento da emissão (documento emitido). */
  @Column(name = "cpf_dentista", columnDefinition = "TEXT")
  @Convert(converter = CampoCriptografadoConverter.class)
  private String cpfDentista;

  @Column(name = "cro_dentista")
  private String croDentista;

  @Column(name = "funcao_dentista")
  private String funcaoDentista;

  /** Unidade de saúde do profissional no momento da emissão da guia. */
  @Column(name = "unidade_saude")
  private String unidadeSaude;

  /** Nome, CNES e endereço da unidade no momento da emissão da guia. */
  @Column(name = "unidade_nome")
  private String unidadeNome;

  @Column(name = "unidade_cnes")
  private String unidadeCnes;

  @Column(name = "unidade_endereco", columnDefinition = "TEXT")
  private String unidadeEndereco;

  /** Chave pública impressa na guia para validação do documento (XXXX-XXXX-XXXX-XXXX). */
  @Column(name = "codigo_verificador", length = 19)
  private String codigoVerificador;

  @Column(nullable = false)
  private String status = "encaminhado"; // encaminhado | agendado | concluido | cancelado

  @Column(name = "data_agendamento")
  private LocalDateTime dataAgendamento;

  /** Identificador externo do agendamento informado pela regulação (opcional, livre). */
  @Column(name = "id_agendamento", columnDefinition = "TEXT")
  private String idAgendamento;

  /** Local da consulta informado pela regulação no agendamento (opcional, livre). */
  @Column(name = "local_agendamento", columnDefinition = "TEXT")
  private String localAgendamento;

  /** Observações do agendamento anotadas pela regulação (opcional, livre). */
  @Column(name = "observacoes_agendamento", columnDefinition = "TEXT")
  private String observacoesAgendamento;

  public String getPaciente() { return paciente; }
  public void setPaciente(String paciente) { this.paciente = paciente; }
  public String getPacienteId() { return pacienteId; }
  public void setPacienteId(String pacienteId) { this.pacienteId = pacienteId; }
  public String getCpf() { return cpf; }
  public void setCpf(String cpf) { this.cpf = cpf; }
  public String getCpfHmac() { return cpfHmac; }
  public void setCpfHmac(String cpfHmac) { this.cpfHmac = cpfHmac; }
  public String getSexo() { return sexo; }
  public void setSexo(String sexo) { this.sexo = sexo; }
  public LocalDate getDataNascimento() { return dataNascimento; }
  public void setDataNascimento(LocalDate dataNascimento) { this.dataNascimento = dataNascimento; }
  public String getTelefone() { return telefone; }
  public void setTelefone(String telefone) { this.telefone = telefone; }
  public String getNomeMae() { return nomeMae; }
  public void setNomeMae(String nomeMae) { this.nomeMae = nomeMae; }
  public String getMunicipioNascimento() { return municipioNascimento; }
  public void setMunicipioNascimento(String municipioNascimento) { this.municipioNascimento = municipioNascimento; }
  public String getEnderecoPaciente() { return enderecoPaciente; }
  public void setEnderecoPaciente(String enderecoPaciente) { this.enderecoPaciente = enderecoPaciente; }
  public String getAgenteSaude() { return agenteSaude; }
  public void setAgenteSaude(String agenteSaude) { this.agenteSaude = agenteSaude; }
  public String getEspecialidadeId() { return especialidadeId; }
  public void setEspecialidadeId(String especialidadeId) { this.especialidadeId = especialidadeId; }
  public String getEspecialidadeNome() { return especialidadeNome; }
  public void setEspecialidadeNome(String especialidadeNome) { this.especialidadeNome = especialidadeNome; }
  public String getEspecialidadeDescricao() { return especialidadeDescricao; }
  public void setEspecialidadeDescricao(String especialidadeDescricao) { this.especialidadeDescricao = especialidadeDescricao; }
  public String getMotivo() { return motivo; }
  public void setMotivo(String motivo) { this.motivo = motivo; }
  public String getHipoteseDiagnostico() { return hipoteseDiagnostico; }
  public void setHipoteseDiagnostico(String hipoteseDiagnostico) { this.hipoteseDiagnostico = hipoteseDiagnostico; }
  public String getObservacoes() { return observacoes; }
  public void setObservacoes(String observacoes) { this.observacoes = observacoes; }
  public List<RespostaTriagem> getTriagem() { return triagem; }
  public void setTriagem(List<RespostaTriagem> triagem) { this.triagem = triagem; }
  public int getPontuacaoTriagem() { return pontuacaoTriagem; }
  public void setPontuacaoTriagem(int pontuacaoTriagem) { this.pontuacaoTriagem = pontuacaoTriagem; }
  public String getDentista() { return dentista; }
  public void setDentista(String dentista) { this.dentista = dentista; }
  public String getUnidadeSaude() { return unidadeSaude; }
  public void setUnidadeSaude(String unidadeSaude) { this.unidadeSaude = unidadeSaude; }
  public String getDentistaId() { return dentistaId; }
  public void setDentistaId(String dentistaId) { this.dentistaId = dentistaId; }
  public String getCpfDentista() { return cpfDentista; }
  public void setCpfDentista(String cpfDentista) { this.cpfDentista = cpfDentista; }
  public String getCroDentista() { return croDentista; }
  public void setCroDentista(String croDentista) { this.croDentista = croDentista; }
  public String getFuncaoDentista() { return funcaoDentista; }
  public void setFuncaoDentista(String funcaoDentista) { this.funcaoDentista = funcaoDentista; }
  public String getUnidadeNome() { return unidadeNome; }
  public void setUnidadeNome(String unidadeNome) { this.unidadeNome = unidadeNome; }
  public String getUnidadeCnes() { return unidadeCnes; }
  public void setUnidadeCnes(String unidadeCnes) { this.unidadeCnes = unidadeCnes; }
  public String getUnidadeEndereco() { return unidadeEndereco; }
  public void setUnidadeEndereco(String unidadeEndereco) { this.unidadeEndereco = unidadeEndereco; }
  public String getCodigoVerificador() { return codigoVerificador; }
  public void setCodigoVerificador(String codigoVerificador) { this.codigoVerificador = codigoVerificador; }
  public String getStatus() { return status; }
  public void setStatus(String status) { this.status = status; }
  public LocalDateTime getDataAgendamento() { return dataAgendamento; }
  public void setDataAgendamento(LocalDateTime dataAgendamento) { this.dataAgendamento = dataAgendamento; }
  public String getIdAgendamento() { return idAgendamento; }
  public void setIdAgendamento(String idAgendamento) { this.idAgendamento = idAgendamento; }
  public String getLocalAgendamento() { return localAgendamento; }
  public void setLocalAgendamento(String localAgendamento) { this.localAgendamento = localAgendamento; }
  public String getObservacoesAgendamento() { return observacoesAgendamento; }
  public void setObservacoesAgendamento(String observacoesAgendamento) { this.observacoesAgendamento = observacoesAgendamento; }
}
