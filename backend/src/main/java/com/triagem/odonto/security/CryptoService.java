package com.triagem.odonto.security;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.util.Base64;
import javax.crypto.Cipher;
import javax.crypto.Mac;
import javax.crypto.spec.GCMParameterSpec;
import javax.crypto.spec.SecretKeySpec;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

/**
 * Criptografia aplicada a dados sensíveis em repouso:
 *
 * - AES-256-GCM para campos recuperáveis (CPF, telefone, nome da mãe, campos clínicos).
 *   Cada escrita usa um vetor de inicialização aleatório, prefixado ao ciphertext.
 * - HMAC-SHA-256 para CPF (e outros identificadores pesquisáveis), armazenado em
 *   coluna própria e usado nas buscas por índice — nunca SHA-256 puro.
 *
 * As chaves vêm exclusivamente de variáveis de ambiente (nunca no código) e são
 * derivadas via SHA-256 para garantir o tamanho exigido por cada algoritmo.
 */
@Service
public class CryptoService {

  private static final int IV_LENGTH = 12;
  private static final int TAG_LENGTH_BITS = 128;
  private static final SecureRandom RANDOM = new SecureRandom();

  // Converters JPA não são gerenciados pelo Spring: mantemos as chaves em campos
  // estáticos preenchidos na inicialização por este @Service.
  private static byte[] chaveAes;
  private static byte[] chaveHmac;

  public CryptoService(
      @Value("${app.crypto-key}") String chaveAes,
      @Value("${app.hmac-key}") String chaveHmac) {
    CryptoService.chaveAes = derivar(chaveAes);
    CryptoService.chaveHmac = derivar(chaveHmac);
  }

  private static byte[] derivar(String segredo) {
    if (segredo == null || segredo.isBlank()) {
      throw new IllegalStateException(
          "Defina as chaves de criptografia (APP_CRYPTO_KEY / APP_HMAC_KEY) nas variáveis de ambiente.");
    }
    try {
      return MessageDigest.getInstance("SHA-256").digest(segredo.getBytes(StandardCharsets.UTF_8));
    } catch (NoSuchAlgorithmException e) {
      throw new IllegalStateException("SHA-256 indisponível", e);
    }
  }

  /** Criptografa com AES-256-GCM; saída em Base64(IV + ciphertext+tag). */
  public static String criptografar(String texto) {
    if (texto == null) return null;
    try {
      byte[] iv = new byte[IV_LENGTH];
      RANDOM.nextBytes(iv);
      Cipher cipher = Cipher.getInstance("AES/GCM/NoPadding");
      cipher.init(Cipher.ENCRYPT_MODE, new SecretKeySpec(chaveAes, "AES"), new GCMParameterSpec(TAG_LENGTH_BITS, iv));
      byte[] cifrado = cipher.doFinal(texto.getBytes(StandardCharsets.UTF_8));
      byte[] saida = new byte[iv.length + cifrado.length];
      System.arraycopy(iv, 0, saida, 0, iv.length);
      System.arraycopy(cifrado, 0, saida, iv.length, cifrado.length);
      return Base64.getEncoder().encodeToString(saida);
    } catch (Exception e) {
      throw new IllegalStateException("Falha ao criptografar dado sensível", e);
    }
  }

  /** Descriptografa o produzido por {@link #criptografar}. */
  public static String descriptografar(String valor) {
    if (valor == null) return null;
    try {
      byte[] dados = Base64.getDecoder().decode(valor);
      Cipher cipher = Cipher.getInstance("AES/GCM/NoPadding");
      cipher.init(Cipher.DECRYPT_MODE, new SecretKeySpec(chaveAes, "AES"),
          new GCMParameterSpec(TAG_LENGTH_BITS, dados, 0, IV_LENGTH));
      byte[] texto = cipher.doFinal(dados, IV_LENGTH, dados.length - IV_LENGTH);
      return new String(texto, StandardCharsets.UTF_8);
    } catch (Exception e) {
      throw new IllegalStateException("Falha ao descriptografar dado sensível", e);
    }
  }

  /** HMAC-SHA-256 determinístico para permitir busca indexada por CPF. */
  public static String hmac(String valor) {
    if (valor == null) return null;
    try {
      Mac mac = Mac.getInstance("HmacSHA256");
      mac.init(new SecretKeySpec(chaveHmac, "HmacSHA256"));
      return Base64.getUrlEncoder().withoutPadding().encodeToString(mac.doFinal(valor.getBytes(StandardCharsets.UTF_8)));
    } catch (Exception e) {
      throw new IllegalStateException("Falha ao calcular HMAC", e);
    }
  }
}
