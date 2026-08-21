package com.triagem.odonto.api;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;

/**
 * Proteção contra força bruta: após 5 falhas com o mesmo CPF (mesmo IP de
 * teste), a combinação é bloqueada por 15 minutos — inclusive para a senha
 * correta. Usa um CPF exclusivo para não interferir nos outros testes.
 */
@SpringBootTest
@AutoConfigureMockMvc
class ForcaBrutaTest {

  private static final String CPF = "71428793860"; // CPF válido, usado só aqui

  @Autowired private MockMvc mvc;
  @Autowired private ObjectMapper json;

  private void tentativa(String senha) throws Exception {
    mvc.perform(post("/api/auth/login")
            .contentType(MediaType.APPLICATION_JSON)
            .content(json.createObjectNode().put("cpf", CPF).put("senha", senha).toString()))
        .andExpect(status().isUnauthorized());
  }

  @Test
  void bloqueiaAposCincoFalhasInclusiveComASenhaCorreta() throws Exception {
    // Cadastra um usuário de prova pelo seed alternativo: usa admin padrão
    String tokenAdmin = loginAdmin();
    mvc.perform(post("/api/usuarios")
            .header("Authorization", "Bearer " + tokenAdmin)
            .contentType(MediaType.APPLICATION_JSON)
            .content(json.createObjectNode().put("nome", "Alvo Força Bruta").put("cpf", CPF).toString()))
        .andExpect(status().isCreated());

    for (int i = 0; i < 4; i++) {
      tentativa("senha-errada");
    }
    // Quinta falha dispara o bloqueio
    tentativa("senha-errada");
    // A senha correta também é bloqueada enquanto durar o lockout
    mvc.perform(post("/api/auth/login")
            .contentType(MediaType.APPLICATION_JSON)
            .content(json.createObjectNode().put("cpf", CPF).put("senha", "12345").toString()))
        .andExpect(status().isForbidden());
  }

  private String loginAdmin() throws Exception {
    var resultado = mvc.perform(post("/api/auth/login")
            .contentType(MediaType.APPLICATION_JSON)
            .content(json.createObjectNode().put("cpf", "12345678909").put("senha", "admin123").toString()))
        .andExpect(status().isOk()).andReturn();
    return json.readTree(resultado.getResponse().getContentAsString()).get("token").asText();
  }
}
