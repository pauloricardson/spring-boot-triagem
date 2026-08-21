package com.triagem.odonto.security;

import com.nimbusds.jose.JWSAlgorithm;
import com.nimbusds.jose.JWSHeader;
import com.nimbusds.jose.JWSSigner;
import com.nimbusds.jose.crypto.MACSigner;
import com.nimbusds.jose.crypto.MACVerifier;
import com.nimbusds.jwt.JWTClaimsSet;
import com.nimbusds.jwt.SignedJWT;
import java.time.Instant;
import java.util.Date;
import java.util.UUID;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

/**
 * Emissão e verificação de tokens JWT assinados com HMAC (HS256).
 *
 * Cada token carrega: subject (id do usuário), jti (identificador único, usado
 * para invalidá-lo no logout), emissão, expiração (8h) e o "cred" — instante da
 * última troca de senha no momento da emissão. Tokens emitidos antes de uma
 * troca de senha são rejeitados, o que invalida sessões antigas.
 */
@Service
public class JwtService {
  private static final long VALIDADE_HORAS = 8;

  private final byte[] secret;

  public JwtService(@Value("${app.jwt-secret}") String secret) {
    // HMAC-SHA256 exige chave com ao menos 32 bytes; derivamos via SHA-256
    // para aceitar segredos de qualquer tamanho
    try {
      this.secret = java.security.MessageDigest.getInstance("SHA-256")
          .digest(secret.getBytes(java.nio.charset.StandardCharsets.UTF_8));
    } catch (java.security.NoSuchAlgorithmException e) {
      throw new IllegalStateException("SHA-256 indisponível", e);
    }
  }

  public String gerarToken(String usuarioId, java.time.LocalDateTime credenciaisAtualizadasEm) {
    try {
      JWSSigner signer = new MACSigner(secret);
      long cred = credenciaisAtualizadasEm == null
          ? 0
          : credenciaisAtualizadasEm.atZone(java.time.ZoneId.systemDefault()).toInstant().getEpochSecond();
      SignedJWT jwt = new SignedJWT(
          new JWSHeader(JWSAlgorithm.HS256),
          new JWTClaimsSet.Builder()
              .jwtID(UUID.randomUUID().toString())
              .subject(usuarioId)
              .issueTime(Date.from(Instant.now()))
              .expirationTime(Date.from(Instant.now().plusSeconds(VALIDADE_HORAS * 3600)))
              .claim("cred", cred)
              .build());
      jwt.sign(signer);
      return jwt.serialize();
    } catch (Exception e) {
      throw new IllegalStateException("Falha ao gerar token JWT", e);
    }
  }

  public record TokenValido(String jti, String subject, long cred, Instant expiraEm) {}

  /** Dados do token se válido e não expirado; null caso contrário. */
  public TokenValido verificarToken(String token) {
    try {
      SignedJWT jwt = SignedJWT.parse(token);
      if (!jwt.verify(new MACVerifier(secret))) return null;
      JWTClaimsSet claims = jwt.getJWTClaimsSet();
      Date expiracao = claims.getExpirationTime();
      if (expiracao == null || expiracao.before(Date.from(Instant.now()))) return null;
      Object cred = claims.getClaim("cred");
      return new TokenValido(
          claims.getJWTID(),
          claims.getSubject(),
          cred instanceof Number n ? n.longValue() : 0,
          expiracao.toInstant());
    } catch (Exception e) {
      return null;
    }
  }
}
