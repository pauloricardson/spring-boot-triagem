package com.triagem.odonto.api;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.MethodOrderer;
import org.junit.jupiter.api.Order;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.TestMethodOrder;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

/**
 * Teste de integração do fluxo completo da API sobre H2 em memória:
 * seed do admin, cadastros do gestor, emissão de guia pelo dentista,
 * validação pública, reimpressão, regulação, estatísticas, slides,
 * criptografia em repouso e trilha de auditoria.
 */
@SpringBootTest
@AutoConfigureMockMvc
@TestMethodOrder(MethodOrderer.OrderAnnotation.class)
class FluxoApiTest {

  @Autowired private MockMvc mvc;
  @Autowired private ObjectMapper json;
  @Autowired private JdbcTemplate jdbc;

  private static String tokenAdmin;
  private static String tokenGestor;
  private static String tokenDentista;
  private static String pacienteId;
  private static String perguntaId;
  private static String especialidadeId;
  private static String encaminhamentoId;
  private static String codigoVerificador;

  private String login(String cpf, String senha) throws Exception {
    MvcResult resultado = mvc.perform(post("/api/auth/login")
            .contentType(MediaType.APPLICATION_JSON)
            .content(json.createObjectNode().put("cpf", cpf).put("senha", senha).toString()))
        .andExpect(status().isOk())
        .andReturn();
    return json.readTree(resultado.getResponse().getContentAsString()).get("token").asText();
  }

  @Test
  @Order(1)
  void adminPadraoExistEFazLogin() throws Exception {
    tokenAdmin = login("12345678909", "admin123");
    mvc.perform(get("/api/auth/me").header("Authorization", "Bearer " + tokenAdmin))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.role").value("admin"))
        .andExpect(jsonPath("$.senha").doesNotExist());
  }

  @Test
  @Order(2)
  void adminCriaGestorQueFazLoginComSenhaPadrao() throws Exception {
    mvc.perform(post("/api/usuarios")
            .header("Authorization", "Bearer " + tokenAdmin)
            .contentType(MediaType.APPLICATION_JSON)
            .content(json.createObjectNode().put("nome", "Gestor Teste").put("cpf", "52998224725").toString()))
        .andExpect(status().isCreated())
        .andExpect(jsonPath("$.role").value("gestor"));

    tokenGestor = login("52998224725", "12345");
  }

  @Test
  @Order(3)
  void gestorCriaUnidadeEspecialidadePergentaEDentista() throws Exception {
    mvc.perform(post("/api/unidades").header("Authorization", "Bearer " + tokenGestor)
            .contentType(MediaType.APPLICATION_JSON)
            .content("{\"cnes\":\"1234567\",\"apelido\":\"UBS Central\",\"nome\":\"UBS Centro\",\"endereco\":\"Rua A, 1\"}"))
        .andExpect(status().isCreated());

    MvcResult esp = mvc.perform(post("/api/especialidades").header("Authorization", "Bearer " + tokenGestor)
            .contentType(MediaType.APPLICATION_JSON)
            .content("{\"nome\":\"Bucomaxilo\",\"descricao\":\"Cirurgias\"}"))
        .andExpect(status().isCreated()).andReturn();
    especialidadeId = json.readTree(esp.getResponse().getContentAsString()).get("_id").asText();

    MvcResult perg = mvc.perform(post("/api/perguntas").header("Authorization", "Bearer " + tokenGestor)
            .contentType(MediaType.APPLICATION_JSON)
            .content("{\"texto\":\"Tem dor forte?\",\"pontos\":10}"))
        .andExpect(status().isCreated()).andReturn();
    perguntaId = json.readTree(perg.getResponse().getContentAsString()).get("_id").asText();

    mvc.perform(post("/api/dentistas").header("Authorization", "Bearer " + tokenGestor)
            .contentType(MediaType.APPLICATION_JSON)
            .content(json.createObjectNode()
                .put("nome", "Dra Ana").put("cpf", "11144477735")
                .put("cro", "1234").put("unidadeSaude", "UBS Central").toString()))
        .andExpect(status().isCreated());

    tokenDentista = login("11144477735", "12345");

    mvc.perform(get("/api/unidades/minha").header("Authorization", "Bearer " + tokenDentista))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.apelido").value("UBS Central"));
  }

  @Test
  @Order(4)
  void dentistaCadastraPacientePorCpfUnico() throws Exception {
    String corpo = json.createObjectNode()
        .put("nome", "Joao Silva").put("cpf", "98765432100")
        .put("sexo", "masculino").put("dataNascimento", "1990-05-10")
        .put("telefone", "11999999999").put("nomeMae", "Maria Souza")
        .put("municipioNascimento", "Recife").toString();

    MvcResult criado = mvc.perform(post("/api/pacientes").header("Authorization", "Bearer " + tokenDentista)
            .contentType(MediaType.APPLICATION_JSON).content(corpo))
        .andExpect(status().isCreated()).andReturn();
    pacienteId = json.readTree(criado.getResponse().getContentAsString()).get("_id").asText();

    // CPF duplicado é rejeitado
    mvc.perform(post("/api/pacientes").header("Authorization", "Bearer " + tokenDentista)
            .contentType(MediaType.APPLICATION_JSON).content(corpo))
        .andExpect(status().isConflict());

    // Busca por CPF (via HMAC) encontra o paciente
    mvc.perform(get("/api/pacientes/cpf/98765432100").header("Authorization", "Bearer " + tokenDentista))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.encontrado").value(true))
        .andExpect(jsonPath("$.paciente.nome").value("Joao Silva"));
  }

  @Test
  @Order(5)
  void dentistaEmiteGuiaComTriagemEPontuacao() throws Exception {
    JsonNode triagem = json.createArrayNode().add(json.createObjectNode()
        .put("perguntaId", perguntaId).put("resposta", "sim"));

    String corpo = json.createObjectNode()
        .put("pacienteId", pacienteId)
        .put("especialidade", especialidadeId)
        .put("motivo", "Dor intensa")
        .set("triagem", triagem).toString();

    MvcResult criado = mvc.perform(post("/api/encaminhamentos").header("Authorization", "Bearer " + tokenDentista)
            .contentType(MediaType.APPLICATION_JSON).content(corpo))
        .andExpect(status().isCreated()).andReturn();
    JsonNode guia = json.readTree(criado.getResponse().getContentAsString());
    encaminhamentoId = guia.get("_id").asText();
    codigoVerificador = guia.get("codigoVerificador").asText();

    org.junit.jupiter.api.Assertions.assertEquals(10, guia.get("pontuacaoTriagem").asInt());
    org.junit.jupiter.api.Assertions.assertEquals("encaminhado", guia.get("status").asText());
    org.junit.jupiter.api.Assertions.assertTrue(codigoVerificador.matches("[0-9A-F]{4}(-[0-9A-F]{4}){3}"));
  }

  @Test
  @Order(6)
  void validacaoPublicaRetornaDadosMinimosComCpfMascarado() throws Exception {
    // Sem autenticação
    mvc.perform(get("/api/validacao/" + codigoVerificador))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.valido").value(true))
        .andExpect(jsonPath("$.guia.paciente").value("Joao Silva"))
        .andExpect(jsonPath("$.guia.cpf").value("98*.***.***-00"))
        .andExpect(jsonPath("$.guia.local").value("UBS Centro"));

    // Código inexistente
    mvc.perform(get("/api/validacao/0000-0000-0000-0000"))
        .andExpect(status().isNotFound());
  }

  @Test
  @Order(7)
  void reimpressaoBuscaPorCpfENascimento() throws Exception {
    mvc.perform(get("/api/encaminhamentos/reimpressao")
            .param("cpf", "98765432100").param("dataNascimento", "1990-05-10")
            .header("Authorization", "Bearer " + tokenDentista))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.length()").value(1));

    mvc.perform(get("/api/encaminhamentos/reimpressao")
            .param("cpf", "98765432100").param("dataNascimento", "1991-01-01")
            .header("Authorization", "Bearer " + tokenDentista))
        .andExpect(status().isNotFound());
  }

  @Test
  @Order(8)
  void consultaPublicaDeAndamentoPorCpfENascimento() throws Exception {
    // Sem autenticação: lista as guias do cidadão ordenadas por data/hora
    mvc.perform(get("/api/validacao/andamento")
            .param("cpf", "987.654.321-00").param("dataNascimento", "1990-05-10"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.length()").value(1))
        .andExpect(jsonPath("$[0].paciente").value("Joao Silva"))
        .andExpect(jsonPath("$[0].status").value("encaminhado"))
        .andExpect(jsonPath("$[0].cpf").value("98*.***.***-00"));

    // Agendada: a data e a hora da consulta vêm explicitamente
    mvc.perform(patch("/api/encaminhamentos/{id}/status", encaminhamentoId)
            .header("Authorization", "Bearer " + tokenGestor)
            .contentType(MediaType.APPLICATION_JSON)
            .content("{\"status\":\"agendado\",\"dataAgendamento\":\"2026-09-01T10:30:00\"}"))
        .andExpect(status().isOk());
    mvc.perform(get("/api/validacao/andamento")
            .param("cpf", "98765432100").param("dataNascimento", "1990-05-10"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$[0].status").value("agendado"))
        .andExpect(jsonPath("$[0].dataAgendamento").value("2026-09-01T10:30:00"));

    // Nascimento divergente não encontra nada
    mvc.perform(get("/api/validacao/andamento")
            .param("cpf", "98765432100").param("dataNascimento", "1991-01-01"))
        .andExpect(status().isNotFound());

    // Devolve a guia à lista de espera para o teste de agendamento seguinte
    mvc.perform(patch("/api/encaminhamentos/{id}/status", encaminhamentoId)
            .header("Authorization", "Bearer " + tokenGestor)
            .contentType(MediaType.APPLICATION_JSON)
            .content("{\"status\":\"encaminhado\"}"))
        .andExpect(status().isOk());
  }

  @Test
  @Order(9)
  void gestorAgendaGuiaEstatisticasAtualizam() throws Exception {
    mvc.perform(patch("/api/encaminhamentos/{id}/status", encaminhamentoId)
            .header("Authorization", "Bearer " + tokenGestor)
            .contentType(MediaType.APPLICATION_JSON)
            .content("{\"status\":\"agendado\",\"dataAgendamento\":\"2026-09-01T10:30:00\"}"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.status").value("agendado"));

    // Cancelar guia já agendada é permitido; cancelar de novo não é
    mvc.perform(patch("/api/encaminhamentos/{id}/status", encaminhamentoId)
            .header("Authorization", "Bearer " + tokenGestor)
            .contentType(MediaType.APPLICATION_JSON)
            .content("{\"status\":\"cancelado\"}"))
        .andExpect(status().isOk());
    mvc.perform(patch("/api/encaminhamentos/{id}/status", encaminhamentoId)
            .header("Authorization", "Bearer " + tokenGestor)
            .contentType(MediaType.APPLICATION_JSON)
            .content("{\"status\":\"cancelado\"}"))
        .andExpect(status().isBadRequest());

    mvc.perform(get("/api/estatisticas").header("Authorization", "Bearer " + tokenGestor))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.encaminhamentos").value(1))
        .andExpect(jsonPath("$.dentistas").value(1));
  }

  @Test
  @Order(10)
  void slidesComUploadDeImagem() throws Exception {
    MockMultipartFile imagem = new MockMultipartFile(
        "imagem", "slide.png", MediaType.IMAGE_PNG_VALUE, new byte[] {(byte) 0x89, 'P', 'N', 'G', 1, 2, 3, 4});

    MvcResult criado = mvc.perform(multipart("/api/slides")
            .file(imagem)
            .header("Authorization", "Bearer " + tokenGestor)
            .param("titulo", "Campanha de Saúde"))
        .andExpect(status().isCreated())
        .andExpect(jsonPath("$.imagem").value(org.hamcrest.Matchers.startsWith("/uploads/")))
        .andReturn();
    String slideId = json.readTree(criado.getResponse().getContentAsString()).get("_id").asText();

    // Atualiza trocando a imagem (PATCH multipart)
    mvc.perform(multipart(HttpMethod.PATCH, "/api/slides/{id}", slideId)
            .file(imagem)
            .header("Authorization", "Bearer " + tokenGestor)
            .param("titulo", "Campanha Atualizada"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.titulo").value("Campanha Atualizada"));

    // Listagem pública (sem autenticação)
    mvc.perform(get("/api/slides"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$[0].titulo").value("Campanha Atualizada"));

    mvc.perform(delete("/api/slides/{id}", slideId).header("Authorization", "Bearer " + tokenGestor))
        .andExpect(status().isOk());
  }

  @Test
  @Order(11)
  void rbacBloqueiaAcessoIndevido() throws Exception {
    // Dentista não acessa estatísticas nem gestão de usuários
    mvc.perform(get("/api/estatisticas").header("Authorization", "Bearer " + tokenDentista))
        .andExpect(status().isForbidden());
    mvc.perform(get("/api/usuarios").header("Authorization", "Bearer " + tokenDentista))
        .andExpect(status().isForbidden());
    // Gestor não acessa administração de usuários (só o admin)
    mvc.perform(get("/api/usuarios").header("Authorization", "Bearer " + tokenGestor))
        .andExpect(status().isForbidden());
    // Dentista não move guias (só a regulação)
    mvc.perform(patch("/api/encaminhamentos/{id}/status", encaminhamentoId)
            .header("Authorization", "Bearer " + tokenDentista)
            .contentType(MediaType.APPLICATION_JSON).content("{\"status\":\"agendado\"}"))
        .andExpect(status().isForbidden());
    // Sem token é 401/403
    mvc.perform(get("/api/encaminhamentos")).andExpect(status().is4xxClientError());
  }

  @Test
  @Order(12)
  void logoutInvalidaOToken() throws Exception {
    String token = login("12345678909", "admin123");
    mvc.perform(get("/api/usuarios").header("Authorization", "Bearer " + token))
        .andExpect(status().isOk());
    mvc.perform(post("/api/auth/logout").header("Authorization", "Bearer " + token))
        .andExpect(status().isNoContent());
    mvc.perform(get("/api/usuarios").header("Authorization", "Bearer " + token))
        .andExpect(status().isUnauthorized());
  }

  @Test
  @Order(13)
  void trocaDeSenhaInvalidaTokenAntigo() throws Exception {
    // Primeiro acesso permite trocar sem informar a senha atual (POST, como o frontend envia)
    MvcResult troca = mvc.perform(post("/api/auth/alterar-senha").header("Authorization", "Bearer " + tokenGestor)
            .contentType(MediaType.APPLICATION_JSON)
            .content("{\"novaSenha\":\"senha-gestor-nova-x\"}"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.token").isNotEmpty())
        .andReturn();
    String tokenRenovado = json.readTree(troca.getResponse().getContentAsString()).get("token").asText();

    // Token emitido antes da troca deixa de funcionar
    mvc.perform(get("/api/estatisticas").header("Authorization", "Bearer " + tokenGestor))
        .andExpect(status().isUnauthorized());

    // O token renovado devolvido pela troca já funciona
    mvc.perform(get("/api/estatisticas").header("Authorization", "Bearer " + tokenRenovado))
        .andExpect(status().isOk());
    // Novo login com a senha trocada funciona
    tokenGestor = login("52998224725", "senha-gestor-nova-x");
    mvc.perform(get("/api/estatisticas").header("Authorization", "Bearer " + tokenGestor))
        .andExpect(status().isOk());
  }

  @Test
  @Order(14)
  void cpfETelefoneFicamCriptografadosNoBanco() {
    String cpfNoBanco = jdbc.queryForObject(
        "SELECT cpf FROM pacientes WHERE id = ?", String.class, pacienteId);
    org.junit.jupiter.api.Assertions.assertNotNull(cpfNoBanco);
    org.junit.jupiter.api.Assertions.assertFalse(cpfNoBanco.contains("98765432100"),
        "CPF não pode estar em claro no banco");
    org.junit.jupiter.api.Assertions.assertTrue(cpfNoBanco.length() > 20,
        "coluna do CPF deve conter ciphertext Base64");

    Integer emClaro = jdbc.queryForObject(
        "SELECT COUNT(*) FROM pacientes WHERE nome_mae LIKE '%Maria%'", Integer.class);
    org.junit.jupiter.api.Assertions.assertEquals(0, emClaro, "nome da mãe não pode estar em claro");
  }

  @Test
  @Order(15)
  void auditoriaRegistrouAsOperacoesPrincipais() {
    for (String acao : new String[] {"LOGIN", "CRIOU_USUARIO", "CRIOU_DENTISTA", "CRIOU_PACIENTE",
        "CRIOU_ENCAMINHAMENTO", "VALIDOU_GUIA", "ALTEROU_STATUS_ENCAMINHAMENTO", "VISUALIZOU_PACIENTE"}) {
      Integer total = jdbc.queryForObject(
          "SELECT COUNT(*) FROM auditoria WHERE acao = ?", Integer.class, acao);
      org.junit.jupiter.api.Assertions.assertTrue(total != null && total > 0,
          "ação de auditoria esperada mas não registrada: " + acao);
    }
    // Nenhum dado sensível vazou para a trilha
    Integer comCpf = jdbc.queryForObject(
        "SELECT COUNT(*) FROM auditoria WHERE entidade_id LIKE '%98765432100%'", Integer.class);
    org.junit.jupiter.api.Assertions.assertEquals(0, comCpf);
  }

  @Test
  @Order(16)
  void senhaInvalidaERejeitadaEAuditoriaRegistraFalha() throws Exception {
    mvc.perform(post("/api/auth/login")
            .contentType(MediaType.APPLICATION_JSON)
            .content(json.createObjectNode().put("cpf", "11144477735").put("senha", "errada").toString()))
        .andExpect(status().isUnauthorized());

    Integer falhas = jdbc.queryForObject(
        "SELECT COUNT(*) FROM auditoria WHERE acao = 'LOGIN_FALHO'", Integer.class);
    org.junit.jupiter.api.Assertions.assertTrue(falhas != null && falhas > 0);
  }

  @Test
  @Order(17)
  void perguntasReordenamEClassificacaoPadraoExistem() throws Exception {
    mvc.perform(put("/api/perguntas/ordem").header("Authorization", "Bearer " + tokenGestor)
            .contentType(MediaType.APPLICATION_JSON)
            .content(json.createObjectNode().set("ordem", json.createArrayNode().add(perguntaId)).toString()))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$[0].ordem").value(1));

    mvc.perform(get("/api/classificacao-risco").header("Authorization", "Bearer " + tokenDentista))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.regras.length()").value(5));
  }
}
