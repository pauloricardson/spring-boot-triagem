package com.triagem.odonto.controller;

import com.triagem.odonto.dto.AlterarSenhaRequest;
import com.triagem.odonto.dto.LoginRequest;
import com.triagem.odonto.dto.UsuarioPublico;
import com.triagem.odonto.entity.Usuario;
import com.triagem.odonto.service.AuthService;
import jakarta.validation.Valid;
import java.util.Map;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

  private final AuthService authService;

  public AuthController(AuthService authService) {
    this.authService = authService;
  }

  @PostMapping("/login")
  public AuthService.Sessao login(@RequestBody LoginRequest dados, jakarta.servlet.http.HttpServletRequest request) {
    return authService.login(dados.cpf(), dados.senha(), request.getRemoteAddr());
  }

  @PostMapping("/logout")
  public ResponseEntity<Void> logout(@org.springframework.web.bind.annotation.RequestHeader("Authorization") String authorization) {
    String token = authorization != null && authorization.startsWith("Bearer ")
        ? authorization.substring(7) : null;
    if (token != null) authService.logout(token);
    return ResponseEntity.noContent().build();
  }

  @GetMapping("/me")
  public UsuarioPublico me(@AuthenticationPrincipal Usuario usuario) {
    return UsuarioPublico.de(usuario);
  }

  @PostMapping({"/alterar-senha", "/alterar-senha/"})
  @PatchMapping("/alterar-senha")
  public ResponseEntity<Map<String, String>> alterarSenha(
      @AuthenticationPrincipal Usuario usuario, @Valid @RequestBody AlterarSenhaRequest dados) {
    authService.alterarSenha(usuario, dados.senhaAtual(), dados.novaSenha());
    // A troca invalida o token atual; devolve um novo para a sessão continuar
    String token = authService.renovarToken(usuario);
    return ResponseEntity.ok(Map.of("mensagem", "Senha alterada com sucesso.", "token", token));
  }
}
