package com.triagem.odonto.service;

import com.triagem.odonto.common.Cpf;
import com.triagem.odonto.common.RegraNegocioException;
import com.triagem.odonto.dto.UsuarioPublico;
import com.triagem.odonto.dto.UsuarioRequest;
import com.triagem.odonto.entity.Usuario;
import com.triagem.odonto.repository.UsuarioRepository;
import com.triagem.odonto.security.CryptoService;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

/** Gestão de usuários pelo administrador (cadastro de gestores) e perfil próprio. */
@Service
public class UsuarioService {

  private final UsuarioRepository usuarios;
  private final PasswordEncoder passwordEncoder;
  private final AuthService authService;
  private final AuditService auditoria;

  public UsuarioService(UsuarioRepository usuarios, PasswordEncoder passwordEncoder,
      AuthService authService, AuditService auditoria) {
    this.usuarios = usuarios;
    this.passwordEncoder = passwordEncoder;
    this.authService = authService;
    this.auditoria = auditoria;
  }

  public java.util.List<UsuarioPublico> listar() {
    return usuarios.findAllByOrderByCreatedAtDesc().stream().map(UsuarioPublico::de).toList();
  }

  public UsuarioPublico criarGestor(UsuarioRequest dados, Usuario admin) {
    String cpf = Cpf.apenasDigitos(dados.cpf());
    if (dados.nome() == null || dados.nome().isBlank() || cpf.isBlank()) {
      throw RegraNegocioException.badRequest("Nome e CPF são obrigatórios.");
    }
    if (!Cpf.valido(cpf)) {
      throw RegraNegocioException.badRequest("CPF inválido.");
    }
    if (usuarios.findByCpfHmac(CryptoService.hmac(cpf)).isPresent()) {
      throw RegraNegocioException.conflito("Já existe um usuário cadastrado com este CPF.");
    }

    Usuario user = new Usuario();
    user.setNome(dados.nome().trim());
    user.setCpf(cpf);
    user.setCpfHmac(CryptoService.hmac(cpf));
    user.setDataNascimento(dados.dataNascimento());
    user.setEndereco(dados.endereco());
    user.setFuncao(dados.funcao());
    user.setInstituicao(dados.instituicao());
    user.setEmail(normalizarEmail(dados.email()));
    user.setRole("gestor");
    user.setSenha(passwordEncoder.encode(AuthService.SENHA_PADRAO));
    user.setPrimeiroAcesso(true);
    Usuario salvo = usuarios.save(user);
    auditoria.sucesso(admin, "CRIOU_USUARIO", "USUARIO", salvo.getId());
    return UsuarioPublico.de(salvo);
  }

  /** O administrador não pode excluir/inativar outros administradores nem a si mesmo. */
  private Usuario alvoProtegido(String id, Usuario admin) {
    if (id.equals(admin.getId())) {
      throw RegraNegocioException.badRequest("O administrador não pode modificar a própria conta por aqui.");
    }
    Usuario user = usuarios.findById(id).orElse(null);
    if (user == null) {
      throw RegraNegocioException.naoEncontrado("Usuário não encontrado.");
    }
    if ("admin".equals(user.getRole())) {
      throw RegraNegocioException.badRequest("Não é possível excluir, inativar ou redefinir a senha de um administrador.");
    }
    return user;
  }

  public String excluir(String id, Usuario admin) {
    Usuario user = alvoProtegido(id, admin);
    usuarios.delete(user);
    auditoria.sucesso(admin, "EXCLUIU_USUARIO", "USUARIO", id);
    return "Usuário " + user.getNome() + " excluído com sucesso.";
  }

  public UsuarioPublico alternarAtivo(String id, Usuario admin) {
    Usuario user = alvoProtegido(id, admin);
    user.setAtivo(!user.isAtivo());
    Usuario salvo = usuarios.save(user);
    auditoria.sucesso(admin, "ALTEROU_USUARIO", "USUARIO", id);
    return UsuarioPublico.de(salvo);
  }

  public String redefinirSenha(String id, Usuario admin) {
    Usuario user = alvoProtegido(id, admin);
    authService.redefinirCredenciais(user);
    auditoria.sucesso(admin, "REDEFINIU_SENHA", "USUARIO", id);
    return "Senha de " + user.getNome() + " redefinida para o padrão " + AuthService.SENHA_PADRAO + ".";
  }

  /** O gestor/admin só altera o próprio e-mail (a senha tem rota dedicada). */
  public UsuarioPublico atualizarPerfil(Usuario usuario, String email) {
    if (email == null) {
      throw RegraNegocioException.badRequest("Informe o e-mail.");
    }
    usuario.setEmail(normalizarEmail(email));
    return UsuarioPublico.de(usuarios.save(usuario));
  }

  private String normalizarEmail(String email) {
    return email == null ? null : email.trim().toLowerCase();
  }
}
