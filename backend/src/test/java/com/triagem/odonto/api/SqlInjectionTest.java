package com.triagem.odonto.api;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.web.servlet.MockMvc;

/**
 * Proteção contra SQL injection: payloads clássicos em parâmetros de
 * consulta são bloqueados com 400 antes de chegar a qualquer camada de
 * acesso a dados. Requisições legítimas seguem normalmente.
 */
@SpringBootTest
@AutoConfigureMockMvc
class SqlInjectionTest {

  @Autowired private MockMvc mvc;

  @ParameterizedTest
  @ValueSource(strings = {
      "' UNION SELECT cpf, senha FROM usuario --",
      "1 OR 1=1",
      "1; DROP TABLE paciente",
      "1 AND SLEEP(5)",
      "' OR 'a'='a",
  })
  void bloqueiaPayloadsClassicos(String payload) throws Exception {
    mvc.perform(get("/api/slides").param("tag", payload))
        .andExpect(status().isBadRequest());
  }

  @org.junit.jupiter.api.Test
  void permiteParametrosLegitimos() throws Exception {
    mvc.perform(get("/api/slides").param("tag", "saude-bucal"))
        .andExpect(status().isOk());
  }
}
