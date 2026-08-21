package com.triagem.odonto.service;

import com.triagem.odonto.common.Cpf;
import com.triagem.odonto.common.RegraNegocioException;
import com.triagem.odonto.dto.UsuarioPublico;
import com.triagem.odonto.entity.Usuario;
import com.triagem.odonto.repository.UsuarioRepository;
import com.triagem.odonto.security.CryptoService;
import com.triagem.odonto.security.JwtService;
import com.triagem.odonto.security.LoginRateLimiter;
import com.triagem.odonto.security.TokenDenylist;
import java.time.LocalDateTime;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

@Service
public class AuthService {
  public static final String SENHA_PADRAO = "12345";

  private final UsuarioRepository usuarios;
  private final PasswordEncoder passwordEncoder;
  private final JwtService jwtService;
  private final LoginRateLimiter rateLimiter;
  private final TokenDenylist denylist;
  private final AuditService auditoria;

  public AuthService(UsuarioRepository usuarios, PasswordEncoder passwordEncoder, JwtService jwtService,
      LoginRateLimiter rateLimiter, TokenDenylist denylist, AuditService auditoria) {
    this.usuarios = usuarios;
    this.passwordEncoder = passwordEncoder;
    this.jwtService = jwtService;
    this.rateLimiter = rateLimiter;
    this.denylist = denylist;
    this.auditoria = auditoria;
  }

  public record Sessao(String token, UsuarioPublico user) {}

  public Sessao login(String cpf, String senha, String ip) {
    String cpfDigitos = Cpf.apenasDigitos(cpf);
    String chave = cpfDigitos + "|" + (ip == null ? "" : ip);

    if (cpfDigitos.isBlank() || senha == null || senha.isBlank()) {
      throw RegraNegocioException.badRequest("Informe CPF e senha.");
    }
    if (rateLimiter.estaBloqueado(chave)) {
      auditoria.falha(null, "LOGIN_BLOQUEADO", "SESSAO", null);
      throw RegraNegocioException.proibido(
          "Muitas tentativas de login. Aguarde alguns minutos e tente novamente.");
    }

    // Busca pelo HMAC do CPF: o CPF fica criptografado no banco
    Usuario usuario = usuarios.findByCpfHmac(CryptoService.hmac(cpfDigitos)).orElse(null);
    if (usuario == null || !passwordEncoder.matches(senha, usuario.getSenha())) {
      boolean bloqueado = rateLimiter.registrarFalha(chave);
      auditoria.falha(usuario, "LOGIN_FALHO", "SESSAO", null);
      throw RegraNegocioException.naoAutorizado(
          bloqueado ? "Muitas tentativas de login. Aguarde alguns minutos e tente novamente."
                    : "CPF ou senha inválidos.");
    }
    if (!usuario.isAtivo()) {
      auditoria.falha(usuario, "LOGIN_FALHO", "SESSAO", null);
      throw RegraNegocioException.proibido("Usuário inativado. Procure o administrador do sistema.");
    }

    rateLimiter.limpar(chave);
    auditoria.sucesso(usuario, "LOGIN", "SESSAO", null);
    return new Sessao(jwtService.gerarToken(usuario.getId(), usuario.getCredenciaisAtualizadasEm()),
        UsuarioPublico.de(usuario));
  }

  /** Logout: invalida o token atual até sua expiração original. */
  public void logout(String token) {
    JwtService.TokenValido dados = jwtService.verificarToken(token);
    if (dados != null) {
      denylist.invalidar(dados.jti(), dados.expiraEm());
    }
  }

  public void alterarSenha(Usuario usuario, String senhaAtual, String novaSenha) {
    if (novaSenha == null || novaSenha.length() < 6) {
      throw RegraNegocioException.badRequest("A nova senha deve ter pelo menos 6 caracteres.");
    }
    if (SENHA_PADRAO.equals(novaSenha)) {
      throw RegraNegocioException.badRequest("A nova senha não pode ser igual à senha padrão.");
    }
    // Fora do primeiro acesso, exige a senha atual para trocar
    if (!usuario.isPrimeiroAcesso()) {
      if (senhaAtual == null || senhaAtual.isBlank()) {
        throw RegraNegocioException.badRequest("Informe a senha atual.");
      }
      if (!passwordEncoder.matches(senhaAtual, usuario.getSenha())) {
        throw RegraNegocioException.naoAutorizado("Senha atual incorreta.");
      }
    }

    usuario.setSenha(passwordEncoder.encode(novaSenha));
    usuario.setPrimeiroAcesso(false);
    // Invalida todos os tokens emitidos antes desta troca
    usuario.setCredenciaisAtualizadasEm(LocalDateTime.now());
    usuarios.save(usuario);
    auditoria.sucesso(usuario, "ALTEROU_SENHA", "USUARIO", usuario.getId());
  }

  /** Emite um token novo para o usuário (após troca de senha, por exemplo). */
  public String renovarToken(Usuario usuario) {
    return jwtService.gerarToken(usuario.getId(), usuario.getCredenciaisAtualizadasEm());
  }

  /** Redefinição pela administração: volta à senha padrão e invalida sessões. */
  public void redefinirCredenciais(Usuario usuario) {
    usuario.setSenha(passwordEncoder.encode(SENHA_PADRAO));
    usuario.setPrimeiroAcesso(true);
    usuario.setCredenciaisAtualizadasEm(LocalDateTime.now());
    usuarios.save(usuario);
  }
}
