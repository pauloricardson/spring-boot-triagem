package com.triagem.odonto.common;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.multipart.MaxUploadSizeExceededException;

/** Traduz exceções para o formato { "erro": "..." } usado pelo frontend. */
@RestControllerAdvice
public class ApiExceptionHandler {
  private static final Logger log = LoggerFactory.getLogger(ApiExceptionHandler.class);

  @ExceptionHandler(RegraNegocioException.class)
  public ResponseEntity<Object> regraNegocio(RegraNegocioException ex) {
    return ResponseEntity.status(ex.getStatus()).body(new Erro(ex.getMessage()));
  }

  @ExceptionHandler(MaxUploadSizeExceededException.class)
  public ResponseEntity<Object> uploadGrande(MaxUploadSizeExceededException ex) {
    return ResponseEntity.status(HttpStatus.BAD_REQUEST)
        .body(new Erro("Imagem muito grande. O limite é de 5 MB."));
  }

  @ExceptionHandler(MethodArgumentNotValidException.class)
  public ResponseEntity<Object> validacao(MethodArgumentNotValidException ex) {
    String mensagem = ex.getBindingResult().getFieldErrors().stream()
        .findFirst()
        .map(e -> e.getDefaultMessage())
        .orElse("Dados inválidos.");
    return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(new Erro(mensagem));
  }

  @ExceptionHandler(Exception.class)
  public ResponseEntity<Object> inesperado(Exception ex) {
    // Detalhe técnico fica só no log do servidor; a resposta não vaza internals
    log.error("Erro inesperado", ex);
    return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
        .body(new Erro("Erro interno do servidor. Tente novamente mais tarde."));
  }

  record Erro(String erro) {}
}
