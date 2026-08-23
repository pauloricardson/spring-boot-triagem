package com.triagem.odonto.service;

import com.triagem.odonto.common.RegraNegocioException;
import com.triagem.odonto.entity.Encaminhamento;
import com.triagem.odonto.entity.Especialidade;
import com.triagem.odonto.entity.Paciente;
import com.triagem.odonto.entity.RegraClassificacao;
import com.triagem.odonto.entity.Pergunta;
import com.triagem.odonto.entity.RespostaTriagem;
import com.triagem.odonto.entity.Unidade;
import com.triagem.odonto.entity.Usuario;
import com.triagem.odonto.repository.EncaminhamentoRepository;
import com.triagem.odonto.repository.EspecialidadeRepository;
import com.triagem.odonto.repository.PacienteRepository;
import com.triagem.odonto.repository.PerguntaRepository;
import com.triagem.odonto.repository.UnidadeRepository;
import com.triagem.odonto.repository.UsuarioRepository;
import com.triagem.odonto.security.CryptoService;
import com.triagem.odonto.security.LoginRateLimiter;
import java.security.SecureRandom;
import java.time.LocalDate;
import java.time.LocalDateTime;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.scheduling.annotation.Scheduled;
import java.time.format.DateTimeParseException;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.stereotype.Service;
import org.springframework.web.context.request.RequestContextHolder;
import org.springframework.web.context.request.ServletRequestAttributes;

/** Emissão, movimentação, reimpressão e validação pública das guias de encaminhamento. */
@Service
public class EncaminhamentoService {

  private static final Map<String, List<String>> TRANSICOES = Map.of(
      "agendado", List.of("encaminhado"),
      "encaminhado", List.of("agendado"),
      "cancelado", List.of("encaminhado", "agendado"));

  private final EncaminhamentoRepository encaminhamentos;
  private final PacienteRepository pacientes;
  private final EspecialidadeRepository especialidades;
  private final PerguntaRepository perguntas;
  private final UsuarioRepository usuarios;
  private final UnidadeRepository unidades;
  private final AuditService auditoria;
  private final LoginRateLimiter rateLimiter;
  private final ClassificacaoService classificacao;
  private final SecureRandom random = new SecureRandom();

  public EncaminhamentoService(EncaminhamentoRepository encaminhamentos, PacienteRepository pacientes,
      EspecialidadeRepository especialidades, PerguntaRepository perguntas, UsuarioRepository usuarios,
      UnidadeRepository unidades, AuditService auditoria, LoginRateLimiter rateLimiter,
      ClassificacaoService classificacao) {
    this.encaminhamentos = encaminhamentos;
    this.pacientes = pacientes;
    this.especialidades = especialidades;
    this.perguntas = perguntas;
    this.usuarios = usuarios;
    this.unidades = unidades;
    this.auditoria = auditoria;
    this.rateLimiter = rateLimiter;
    this.classificacao = classificacao;
  }

  /** Dentista vê apenas as próprias guias; gestor/admin veem todas. */
  public List<Encaminhamento> listar(Usuario usuario) {
    return "dentista".equals(usuario.getRole())
        ? encaminhamentos.findByDentistaIdOrderByCreatedAtDesc(usuario.getId())
        : encaminhamentos.findAllByOrderByCreatedAtDesc();
  }

  /**
   * Migra automaticamente para "concluido" as guias agendadas cujo horário da
   * consulta já passou. Executa a cada minuto.
   */
  @Scheduled(fixedDelay = 60_000)
  public void concluirAgendamentosPassados() {
    for (Encaminhamento enc : encaminhamentos.findByStatusAndDataAgendamentoBefore("agendado", LocalDateTime.now())) {
      enc.setStatus("concluido");
      encaminhamentos.save(enc);
    }
  }

  /**
   * Migração de dados: guias criadas antes da remoção do status "pendente"
   * passam a constar como "encaminhado" (lista de espera) na inicialização.
   */
  @EventListener(ApplicationReadyEvent.class)
  public void migrarStatusPendente() {
    for (Encaminhamento enc : encaminhamentos.findByStatus("pendente")) {
      enc.setStatus("encaminhado");
      encaminhamentos.save(enc);
    }
  }

  public Encaminhamento obter(String id, Usuario usuario) {
    Encaminhamento enc = encaminhamentos.findById(id)
        .orElseThrow(() -> RegraNegocioException.naoEncontrado("Encaminhamento não encontrado."));
    if ("dentista".equals(usuario.getRole()) && !usuario.getId().equals(enc.getDentistaId())) {
      throw RegraNegocioException.proibido("Acesso negado.");
    }
    return garantirCodigoVerificador(enc);
  }

  /** Reimpressão: busca as guias do cidadão por CPF + data de nascimento. */
  public List<Encaminhamento> buscarParaReimpressao(String cpf, String dataNascimento, Usuario usuario) {
    String cpfDigitos = cpf == null ? "" : cpf.replaceAll("\\D", "");
    if (cpfDigitos.length() != 11) {
      throw RegraNegocioException.badRequest("CPF inválido.");
    }
    LocalDate nascimento;
    try {
      nascimento = LocalDate.parse(dataNascimento == null ? "" : dataNascimento);
    } catch (DateTimeParseException e) {
      throw RegraNegocioException.badRequest("Informe a data de nascimento.");
    }

    String cpfHmac = CryptoService.hmac(cpfDigitos);
    List<Encaminhamento> lista = "dentista".equals(usuario.getRole())
        ? encaminhamentos.findByCpfHmacAndDataNascimentoAndDentistaIdOrderByCreatedAtDesc(cpfHmac, nascimento, usuario.getId())
        : encaminhamentos.findByCpfHmacAndDataNascimentoOrderByCreatedAtDesc(cpfHmac, nascimento);

    if (lista.isEmpty()) {
      throw RegraNegocioException.naoEncontrado(
          "Nenhuma guia encontrada para o CPF e a data de nascimento informados.");
    }

    lista.forEach(this::garantirCodigoVerificador);
    return lista;
  }

  public record RespostaTriagemDados(String perguntaId, String resposta) {}

  public record CriarEncaminhamentoDados(
      String pacienteId,
      String especialidade,
      String motivo,
      String hipoteseDiagnostico,
      String observacoes,
      List<RespostaTriagemDados> triagem) {}

  public Encaminhamento criar(CriarEncaminhamentoDados dados, Usuario dentista) {
    if (dados.pacienteId() == null || dados.pacienteId().isBlank()) {
      throw RegraNegocioException.badRequest("Identifique o paciente antes de emitir a guia.");
    }
    Paciente paciente = pacientes.findById(dados.pacienteId()).orElse(null);
    if (paciente == null) {
      throw RegraNegocioException.badRequest("Paciente não encontrado. Refaça a identificação.");
    }
    if (dados.motivo() == null || dados.motivo().isBlank()) {
      throw RegraNegocioException.badRequest("Informe o motivo do encaminhamento.");
    }
    Especialidade esp = dados.especialidade() == null ? null : especialidades.findById(dados.especialidade()).orElse(null);
    if (esp == null) {
      throw RegraNegocioException.badRequest("Especialidade não encontrada. Selecione uma da lista.");
    }

    // Respostas da triagem: só as respostas "sim" pontuam
    List<RespostaTriagem> respostas = new ArrayList<>();
    int pontuacao = 0;
    if (dados.triagem() != null && !dados.triagem().isEmpty()) {
      Map<String, Pergunta> mapa = new HashMap<>();
      perguntas.findAllById(dados.triagem().stream().map(RespostaTriagemDados::perguntaId).toList())
          .forEach(p -> mapa.put(p.getId(), p));
      for (RespostaTriagemDados t : dados.triagem()) {
        Pergunta pergunta = mapa.get(t.perguntaId());
        if (pergunta == null) continue;
        String resposta = "sim".equals(t.resposta()) ? "sim" : "nao";
        if ("sim".equals(resposta)) pontuacao += pergunta.getPontos();
        RespostaTriagem r = new RespostaTriagem();
        r.setPerguntaId(pergunta.getId());
        r.setTexto(pergunta.getTexto());
        r.setPontos(pergunta.getPontos());
        r.setResposta(resposta);
        respostas.add(r);
      }
    }

    Encaminhamento enc = new Encaminhamento();
    // Cópia dos dados do paciente no momento da emissão da guia
    enc.setPaciente(paciente.getNome());
    enc.setCpf(paciente.getCpf());
    enc.setCpfHmac(CryptoService.hmac(paciente.getCpf()));
    enc.setSexo(paciente.getSexo());
    enc.setDataNascimento(paciente.getDataNascimento());
    enc.setTelefone(paciente.getTelefone());
    enc.setNomeMae(paciente.getNomeMae());
    enc.setMunicipioNascimento(paciente.getMunicipioNascimento());
    enc.setEnderecoPaciente(paciente.getEndereco());
    enc.setAgenteSaude(paciente.getAgenteSaude());
    enc.setPacienteId(paciente.getId());
    enc.setEspecialidadeId(esp.getId());
    enc.setEspecialidadeNome(esp.getNome());
    enc.setEspecialidadeDescricao(esp.getDescricao());
    enc.setMotivo(dados.motivo().trim());
    enc.setHipoteseDiagnostico(trimOuNulo(dados.hipoteseDiagnostico()));
    enc.setObservacoes(trimOuNulo(dados.observacoes()));
    enc.setTriagem(respostas);
    enc.setPontuacaoTriagem(pontuacao);
    enc.setDentista(dentista.getNome());
    enc.setDentistaId(dentista.getId());
    enc.setCpfDentista(dentista.getCpf());
    enc.setCroDentista(dentista.getCro());
    enc.setFuncaoDentista(dentista.getFuncao() == null || dentista.getFuncao().isBlank()
        ? "Cirurgião-dentista" : dentista.getFuncao());
    enc.setUnidadeSaude(dentista.getUnidadeSaude());
    // Congela nome, CNES e endereço da unidade: a guia é um documento emitido e
    // não pode depender de dados atuais do profissional ou da unidade
    Unidade unidade = dentista.getUnidadeSaude() == null ? null
        : unidades.findByApelido(dentista.getUnidadeSaude().trim()).orElse(null);
    if (unidade != null) {
      enc.setUnidadeNome(unidade.getNome());
      enc.setUnidadeCnes(unidade.getCnes());
      enc.setUnidadeEndereco(unidade.getEndereco());
    } else if (dentista.getUnidadeSaude() != null) {
      enc.setUnidadeNome(dentista.getUnidadeSaude());
    }
    enc.setCodigoVerificador(gerarCodigoVerificador());
    Encaminhamento salvo = encaminhamentos.save(enc);
    auditoria.sucesso(dentista, "CRIOU_ENCAMINHAMENTO", "ENCAMINHAMENTO", salvo.getId());
    return salvo;
  }

  /** Movimentação pela regulação: agendar (com data/hora) ou cancelar. */
  public Encaminhamento atualizarStatus(String id, String status, String dataAgendamento,
      String idAgendamento, String localAgendamento, String observacoesAgendamento, Usuario gestor) {
    if (status == null || !TRANSICOES.containsKey(status)) {
      throw RegraNegocioException.badRequest("Status inválido.");
    }

    Encaminhamento enc = encaminhamentos.findById(id)
        .orElseThrow(() -> RegraNegocioException.naoEncontrado("Encaminhamento não encontrado."));
    if (!TRANSICOES.get(status).contains(enc.getStatus())) {
      String acao = switch (status) {
        case "agendado" -> "agendar";
        case "encaminhado" -> "retornar para a lista de espera";
        default -> "cancelar";
      };
      throw RegraNegocioException.badRequest(
          "Não é possível " + acao + " uma guia com status \"" + enc.getStatus() + "\".");
    }

    if ("agendado".equals(status)) {
      if (dataAgendamento == null || dataAgendamento.isBlank()) {
        throw RegraNegocioException.badRequest("Informe a data e a hora do agendamento.");
      }
      try {
        enc.setDataAgendamento(LocalDateTime.parse(dataAgendamento));
      } catch (DateTimeParseException e) {
        throw RegraNegocioException.badRequest("Data e hora do agendamento inválidas.");
      }
      // ID, local e observações do agendamento são opcionais e de preenchimento livre
      enc.setIdAgendamento(trimOuNulo(idAgendamento));
      enc.setLocalAgendamento(trimOuNulo(localAgendamento));
      enc.setObservacoesAgendamento(trimOuNulo(observacoesAgendamento));
    } else if ("encaminhado".equals(status)) {
      // Cancelamento do agendamento: volta para a lista de espera sem data marcada
      enc.setDataAgendamento(null);
      enc.setIdAgendamento(null);
      enc.setLocalAgendamento(null);
      enc.setObservacoesAgendamento(null);
    }

    enc.setStatus(status);
    Encaminhamento salvo = encaminhamentos.save(enc);
    auditoria.sucesso(gestor, "ALTEROU_STATUS_ENCAMINHAMENTO", "ENCAMINHAMENTO", id);
    return salvo;
  }

  /**
   * Validação pública (sem autenticação) da autenticidade da guia pela chave
   * impressa na lateral do documento. Devolve apenas dados de conferência.
   */
  public Map<String, Object> validarCodigo(String codigo) {
    String limpo = codigo == null ? "" : codigo.trim().toUpperCase().replaceAll("[\\s-]", "");
    if (!limpo.matches("[0-9A-F]{16}")) {
      throw RegraNegocioException.badRequest("Código verificador inválido.");
    }
    String canonico = limpo.replaceAll("(.{4})(?=.)", "$1-");

    Encaminhamento enc = encaminhamentos.findByCodigoVerificador(canonico).orElse(null);
    if (enc == null) {
      throw RegraNegocioException.naoEncontrado("Guia não encontrada. Verifique o código digitado.");
    }

    // Local de emissão: nome da unidade congelado na emissão da guia;
    // guias antigas sem esse dado caem na unidade atual do profissional
    String local = enc.getUnidadeNome();
    if (local == null || local.isBlank()) {
      local = "";
      if (enc.getDentistaId() != null) {
        Usuario dentista = usuarios.findById(enc.getDentistaId()).orElse(null);
        if (dentista != null && dentista.getUnidadeSaude() != null) {
          Unidade unidade = unidades.findByApelido(dentista.getUnidadeSaude().trim()).orElse(null);
          local = unidade != null ? unidade.getNome() : dentista.getUnidadeSaude();
        }
      }
    }

    auditoria.sucesso(null, "VALIDOU_GUIA", "ENCAMINHAMENTO", canonico);
    Map<String, Object> guia = new HashMap<>();
    guia.put("paciente", enc.getPaciente());
    // CPF parcialmente mascarado: suficiente para conferência do documento
    guia.put("cpf", enc.getCpf() != null ? enc.getCpf().replaceFirst("^(\\d{2})\\d{7}(\\d{2})$", "$1*.***.***-$2") : "");
    guia.put("dataEmissao", enc.getCreatedAt());
    guia.put("local", local);
    guia.put("status", enc.getStatus());

    return Map.of("valido", true, "guia", guia);
  }

  /**
   * Consulta pública do andamento dos encaminhamentos do cidadão por CPF +
   * data de nascimento. Devolve a lista ordenada por data/hora (mais recente
   * primeiro), sem dados sensíveis; guias agendadas trazem a data e a hora
   * da consulta explicitamente. Protegida contra enumeração pelo mesmo rate
   * limiter do login (chave por IP).
   */
  public List<Map<String, Object>> consultarAndamento(String cpf, String dataNascimento) {
    String cpfDigitos = cpf == null ? "" : cpf.replaceAll("\\D", "");
    if (cpfDigitos.length() != 11) {
      throw RegraNegocioException.badRequest("CPF inválido.");
    }
    LocalDate nascimento;
    try {
      nascimento = LocalDate.parse(dataNascimento == null ? "" : dataNascimento);
    } catch (DateTimeParseException e) {
      throw RegraNegocioException.badRequest("Informe a data de nascimento.");
    }

    String chave = "andamento:" + ipCliente();
    if (rateLimiter.estaBloqueado(chave)) {
      throw RegraNegocioException.proibido(
          "Muitas tentativas. Aguarde alguns minutos antes de consultar novamente.");
    }

    List<Encaminhamento> lista =
        encaminhamentos.findByCpfHmacAndDataNascimentoOrderByCreatedAtDesc(CryptoService.hmac(cpfDigitos), nascimento);
    if (lista.isEmpty()) {
      rateLimiter.registrarFalha(chave);
      throw RegraNegocioException.naoEncontrado(
          "Nenhum encaminhamento encontrado para o CPF e a data de nascimento informados.");
    }
    rateLimiter.limpar(chave);
    auditoria.sucesso(null, "CONSULTOU_ANDAMENTO", "PACIENTE", cpfDigitos.substring(0, 3) + "********");

    List<Map<String, Object>> guias = new ArrayList<>();
    for (Encaminhamento enc : lista) {
      Map<String, Object> guia = new HashMap<>();
      guia.put("paciente", enc.getPaciente());
      guia.put("cpf", enc.getCpf() != null ? enc.getCpf().replaceFirst("^(\\d{2})\\d{7}(\\d{2})$", "$1*.***.***-$2") : "");
      guia.put("especialidade", enc.getEspecialidadeNome());
      guia.put("dataEmissao", enc.getCreatedAt());
      guia.put("local", localEmissao(enc));
      guia.put("status", enc.getStatus());
      if (enc.getDataAgendamento() != null) {
        guia.put("dataAgendamento", enc.getDataAgendamento());
      }
      // Guias na lista de espera trazem a fila de classificação de risco
      // (dentro da especialidade) e a posição do cidadão nessa fila
      if ("encaminhado".equals(enc.getStatus())) {
        RegraClassificacao regra = regraRisco(enc.getPontuacaoTriagem());
        guia.put("riscoTitulo", regra.getTitulo());
        guia.put("riscoNivel", regra.getNivel());
        guia.put("riscoFila", regra.getFila());
        guia.put("riscoTempo", regra.getTempo());
        int[] posicao = posicaoNaFila(enc, regra);
        guia.put("posicaoFila", posicao[0]);
        guia.put("totalFila", posicao[1]);
      }
      guias.add(guia);
    }
    return guias;
  }

  /** Regra da matriz de risco aplicável à pontuação: maior mínimo que caiba. */
  private RegraClassificacao regraRisco(int pontuacao) {
    return classificacao.obter().getRegras().stream()
        .sorted(java.util.Comparator.comparingInt(RegraClassificacao::getMinimo).reversed())
        .filter(r -> r.getMinimo() <= pontuacao)
        .findFirst()
        .orElse(classificacao.obter().getRegras().stream()
            .min(java.util.Comparator.comparingInt(RegraClassificacao::getMinimo))
            .orElseThrow());
  }

  /**
   * Posição na fila: candidatos da mesma especialidade, no aguardo de
   * agendamento, classificados na mesma fila de risco, ordenados por data e
   * hora da emissão. Cada fila opera de forma independente das demais.
   */
  private int[] posicaoNaFila(Encaminhamento enc, RegraClassificacao regra) {
    if (enc.getEspecialidadeId() == null) return new int[] {1, 1};
    List<Encaminhamento> mesmaFila = encaminhamentos
        .findByEspecialidadeIdAndStatusOrderByCreatedAtAsc(enc.getEspecialidadeId(), "encaminhado")
        .stream()
        .filter(e -> regraRisco(e.getPontuacaoTriagem()).getFila().equals(regra.getFila()))
        .toList();
    int posicao = 1;
    for (Encaminhamento e : mesmaFila) {
      if (e.getId().equals(enc.getId())) break;
      posicao++;
    }
    return new int[] {Math.min(posicao, mesmaFila.size()), mesmaFila.size()};
  }

  /** Nome da unidade de emissão congelado na guia; fallback para guias antigas. */
  private String localEmissao(Encaminhamento enc) {
    if (enc.getUnidadeNome() != null && !enc.getUnidadeNome().isBlank()) {
      return enc.getUnidadeNome();
    }
    if (enc.getDentistaId() == null) return "";
    Usuario dentista = usuarios.findById(enc.getDentistaId()).orElse(null);
    if (dentista == null || dentista.getUnidadeSaude() == null) return "";
    Unidade unidade = unidades.findByApelido(dentista.getUnidadeSaude().trim()).orElse(null);
    return unidade != null ? unidade.getNome() : dentista.getUnidadeSaude();
  }

  /** IP do cliente, respeitando o X-Forwarded-For do proxy (Nginx) na frente. */
  private String ipCliente() {
    var attrs = (ServletRequestAttributes) RequestContextHolder.getRequestAttributes();
    if (attrs == null) return "desconhecido";
    HttpServletRequest request = attrs.getRequest();
    String forwarded = request.getHeader("X-Forwarded-For");
    if (forwarded != null && !forwarded.isBlank()) {
      return forwarded.split(",")[0].trim();
    }
    return request.getRemoteAddr();
  }

  /** Guias antigas sem chave recebem uma na primeira consulta e a persistem. */
  private Encaminhamento garantirCodigoVerificador(Encaminhamento enc) {
    if (enc.getCodigoVerificador() == null || enc.getCodigoVerificador().isBlank()) {
      enc.setCodigoVerificador(gerarCodigoVerificador());
      return encaminhamentos.save(enc);
    }
    return enc;
  }

  /** Chave pública da guia: 16 caracteres hex (80 bits) como XXXX-XXXX-XXXX-XXXX. */
  private String gerarCodigoVerificador() {
    byte[] bytes = new byte[8];
    random.nextBytes(bytes);
    StringBuilder hex = new StringBuilder();
    for (byte b : bytes) hex.append(String.format("%02X", b));
    return hex.toString().replaceAll("(.{4})(?=.)", "$1-");
  }

  private static String trimOuNulo(String valor) {
    return valor == null || valor.isBlank() ? null : valor.trim();
  }
}
