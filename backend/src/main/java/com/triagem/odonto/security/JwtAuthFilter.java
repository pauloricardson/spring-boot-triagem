package com.triagem.odonto.security;

import com.fasterxml.jackson.databind.json.JsonMapper;
import com.triagem.odonto.entity.Usuario;
import com.triagem.odonto.repository.UsuarioRepository;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.time.ZoneId;
import java.util.List;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

/**
 * Equivalente ao middleware "autenticar" do backend original: valida o Bearer
 * token, revoga tokens que passaram por logout (denylist) ou por troca de
 * senha, carrega o usuário do banco e bloqueia usuários inativados.
 */
@Component
public class JwtAuthFilter extends OncePerRequestFilter {
  private final JwtService jwtService;
  private final UsuarioRepository usuarioRepository;
  private final TokenDenylist denylist;

  public JwtAuthFilter(JwtService jwtService, UsuarioRepository usuarioRepository, TokenDenylist denylist) {
    this.jwtService = jwtService;
    this.usuarioRepository = usuarioRepository;
    this.denylist = denylist;
  }

  @Override
  protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
      throws ServletException, IOException {
    String header = request.getHeader("Authorization");
    String token = header != null && header.startsWith("Bearer ") ? header.substring(7) : null;

    if (token != null && SecurityContextHolder.getContext().getAuthentication() == null) {
      JwtService.TokenValido dados = jwtService.verificarToken(token);
      if (dados == null) {
        responderErro(response, HttpServletResponse.SC_UNAUTHORIZED,
            "Sessão inválida ou expirada. Faça login novamente.");
        return;
      }
      if (denylist.estaInvalidado(dados.jti())) {
        responderErro(response, HttpServletResponse.SC_UNAUTHORIZED,
            "Sessão encerrada. Faça login novamente.");
        return;
      }
      Usuario usuario = usuarioRepository.findById(dados.subject()).orElse(null);
      if (usuario == null) {
        responderErro(response, HttpServletResponse.SC_UNAUTHORIZED, "Usuário não encontrado.");
        return;
      }
      // Token emitido antes da última troca de senha é inválido
      if (usuario.getCredenciaisAtualizadasEm() != null
          && dados.cred() < usuario.getCredenciaisAtualizadasEm()
              .atZone(ZoneId.systemDefault()).toInstant().getEpochSecond()) {
        responderErro(response, HttpServletResponse.SC_UNAUTHORIZED,
            "Sessão invalidada. Faça login novamente.");
        return;
      }
      if (!usuario.isAtivo()) {
        responderErro(response, HttpServletResponse.SC_FORBIDDEN,
            "Usuário inativado. Procure o administrador do sistema.");
        return;
      }
      var authorities = List.of(new SimpleGrantedAuthority("ROLE_" + usuario.getRole()));
      var authentication = new UsernamePasswordAuthenticationToken(usuario, null, authorities);
      SecurityContextHolder.getContext().setAuthentication(authentication);
    }

    chain.doFilter(request, response);
  }

  private void responderErro(HttpServletResponse response, int status, String mensagem) throws IOException {
    response.setStatus(status);
    response.setContentType("application/json");
    response.setCharacterEncoding("UTF-8");
    response.getWriter().write(JsonMapper.builder().build().writeValueAsString(new Erro(mensagem)));
  }

  record Erro(String erro) {}
}
