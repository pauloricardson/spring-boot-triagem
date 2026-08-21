package com.triagem.odonto.common;

import org.springframework.http.HttpStatus;

/** Exceção de regra de negócio: carrega a mensagem e o status HTTP de resposta. */
public class RegraNegocioException extends RuntimeException {
  private final HttpStatus status;

  public RegraNegocioException(HttpStatus status, String mensagem) {
    super(mensagem);
    this.status = status;
  }

  public static RegraNegocioException badRequest(String mensagem) {
    return new RegraNegocioException(HttpStatus.BAD_REQUEST, mensagem);
  }

  public static RegraNegocioException naoEncontrado(String mensagem) {
    return new RegraNegocioException(HttpStatus.NOT_FOUND, mensagem);
  }

  public static RegraNegocioException conflito(String mensagem) {
    return new RegraNegocioException(HttpStatus.CONFLICT, mensagem);
  }

  public static RegraNegocioException naoAutorizado(String mensagem) {
    return new RegraNegocioException(HttpStatus.UNAUTHORIZED, mensagem);
  }

  public static RegraNegocioException proibido(String mensagem) {
    return new RegraNegocioException(HttpStatus.FORBIDDEN, mensagem);
  }

  public HttpStatus getStatus() {
    return status;
  }
}
