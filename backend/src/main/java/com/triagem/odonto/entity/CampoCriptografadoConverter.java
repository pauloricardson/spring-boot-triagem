package com.triagem.odonto.entity;

import com.triagem.odonto.security.CryptoService;
import jakarta.persistence.AttributeConverter;
import jakarta.persistence.Converter;

/**
 * Converte automaticamente campos sensíveis de texto para AES-256-GCM no banco
 * (e de volta na leitura). A aplicação manipula sempre o valor aberto; a
 * criptografia em repouso é transparente para services e controllers.
 */
@Converter
public class CampoCriptografadoConverter implements AttributeConverter<String, String> {

  @Override
  public String convertToDatabaseColumn(String atributo) {
    return CryptoService.criptografar(atributo);
  }

  @Override
  public String convertToEntityAttribute(String coluna) {
    return CryptoService.descriptografar(coluna);
  }
}
