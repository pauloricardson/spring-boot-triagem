package com.triagem.odonto.api;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

/**
 * Configurações gerais do sistema (tema de cores): leitura pública e
 * alteração restrita ao administrador, com validação de cor hexadecimal.
 */
@SpringBootTest
@AutoConfigureMockMvc
class ConfiguracaoTemaTest {

  @Autowired private MockMvc mvc;
  @Autowired private ObjectMapper json;

  @Test
  void leituraDoTemaEPublica() throws Exception {
    mvc.perform(get("/api/configuracoes/tema"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.corPrimariaEscura").doesNotExist());
  }

  @Test
  void escritaExigeAdministrador() throws Exception {
    mvc.perform(put("/api/configuracoes/tema")
            .contentType(MediaType.APPLICATION_JSON)
            .content("{\"corPrimariaViva\":\"#1351b4\"}"))
        .andExpect(status().is4xxClientError());
  }

  @Test
  void adminEnviaERemoveLogo() throws Exception {
    MvcResult login = mvc.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders
            .post("/api/auth/login")
            .contentType(MediaType.APPLICATION_JSON)
            .content("{\"cpf\":\"12345678909\",\"senha\":\"admin123\"}"))
        .andExpect(status().isOk()).andReturn();
    String token = json.readTree(login.getResponse().getContentAsString()).get("token").asText();
    String auth = "Bearer " + token;

    // Envio da logo (multipart)
    mvc.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders
            .multipart("/api/configuracoes/logo")
            .file(new org.springframework.mock.web.MockMultipartFile(
                "logo", "logo.png", MediaType.IMAGE_PNG_VALUE, new byte[] {(byte) 0x89, 'P', 'N', 'G'}))
            .header("Authorization", auth))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.logoUrl").value(org.hamcrest.Matchers.startsWith("/uploads/")));

    // Leitura pública devolve a logo e o nome configurável
    mvc.perform(get("/api/configuracoes/tema"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.logoUrl").isNotEmpty());

    // Remoção volta a null
    mvc.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders
            .delete("/api/configuracoes/logo").header("Authorization", auth))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.logoUrl").value((String) null));
  }

  @Test
  void adminAlteraTemaEValidaFormato() throws Exception {
    // Login do admin padrão
    MvcResult login = mvc.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders
            .post("/api/auth/login")
            .contentType(MediaType.APPLICATION_JSON)
            .content("{\"cpf\":\"12345678909\",\"senha\":\"admin123\"}"))
        .andExpect(status().isOk()).andReturn();
    String token = json.readTree(login.getResponse().getContentAsString()).get("token").asText();
    String auth = "Bearer " + token;

    // Cor inválida é rejeitada
    mvc.perform(put("/api/configuracoes/tema").header("Authorization", auth)
            .contentType(MediaType.APPLICATION_JSON)
            .content("{\"corPrimariaViva\":\"azul\"}"))
        .andExpect(status().isBadRequest());

    // Cor válida é salva e a leitura pública devolve o valor
    mvc.perform(put("/api/configuracoes/tema").header("Authorization", auth)
            .contentType(MediaType.APPLICATION_JSON)
            .content("{\"corPrimariaEscura\":\"#14532d\",\"corPrimariaViva\":\"#16a34a\"}"))
        .andExpect(status().isOk());

    mvc.perform(get("/api/configuracoes/tema"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.corPrimariaEscura").value("#14532d"))
        .andExpect(jsonPath("$.corPrimariaViva").value("#16a34a"));
  }
}
