package com.triagem.odonto.service;

import com.triagem.odonto.common.Cpf;
import com.triagem.odonto.common.RegraNegocioException;
import com.triagem.odonto.dto.UsuarioPublico;
import com.triagem.odonto.dto.UsuarioRequest;
import com.triagem.odonto.entity.Usuario;
import com.triagem.odonto.repository.UnidadeRepository;
import com.triagem.odonto.repository.UsuarioRepository;
import com.triagem.odonto.security.CryptoService;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

/** Gestão de dentistas/profissionais pelo gestor (o admin também pode, no modo gestor). */
@Service
public class DentistaService {

  private final UsuarioRepository usuarios;
  private final UnidadeRepository unidades;
  private final PasswordEncoder passwordEncoder;
  private final AuthService authService;
  private final AuditService auditoria;

  public DentistaService(UsuarioRepository usuarios, UnidadeRepository unidades,
      PasswordEncoder passwordEncoder, AuthService authService, AuditService auditoria) {
    this.usuarios = usuarios;
    this.unidades = unidades;
    this.passwordEncoder = passwordEncoder;
    this.authService = authService;
    this.auditoria = auditoria;
  }

  public java.util.List<UsuarioPublico> listar() {
    return usuarios.findByRoleOrderByCreatedAtDesc("dentista").stream().map(UsuarioPublico::de).toList();
  }

  public UsuarioPublico criar(UsuarioRequest dados, Usuario gestor) {
    String cpf = Cpf.apenasDigitos(dados.cpf());
    if (dados.nome() == null || dados.nome().isBlank() || cpf.isBlank()) {
      throw RegraNegocioException.badRequest("Nome e CPF são obrigatórios.");
    }
    if (!Cpf.valido(cpf)) {
      throw RegraNegocioException.badRequest("CPF inválido.");
    }
    if (dados.cro() == null || dados.cro().isBlank() || dados.unidadeSaude() == null || dados.unidadeSaude().isBlank()) {
      throw RegraNegocioException.badRequest("Informe o CRO e a unidade de saúde do profissional.");
    }
    if (unidades.findByApelidoAndAtivoTrue(dados.unidadeSaude().trim()).isEmpty()) {
      throw RegraNegocioException.badRequest("Vincule o profissional a uma unidade de saúde ativa.");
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
    user.setEmail(dados.email() == null ? null : dados.email().trim().toLowerCase());
    user.setCro(dados.cro());
    user.setEspecialidade(dados.especialidade());
    user.setUnidadeSaude(dados.unidadeSaude());
    user.setRole("dentista");
    user.setSenha(passwordEncoder.encode(AuthService.SENHA_PADRAO));
    user.setPrimeiroAcesso(true);
    Usuario salvo = usuarios.save(user);
    auditoria.sucesso(gestor, "CRIOU_DENTISTA", "USUARIO", salvo.getId());
    return UsuarioPublico.de(salvo);
  }

  /** Garante que o alvo é um dentista (gestores não gerenciam outros perfis por aqui). */
  private Usuario buscarDentista(String id) {
    Usuario user = usuarios.findById(id).orElse(null);
    if (user == null) {
      throw RegraNegocioException.naoEncontrado("Profissional não encontrado.");
    }
    if (!"dentista".equals(user.getRole())) {
      throw RegraNegocioException.badRequest("Este usuário não é um dentista/profissional.");
    }
    return user;
  }

  public UsuarioPublico atualizar(String id, UsuarioRequest dados, Usuario gestor) {
    Usuario dentista = buscarDentista(id);
    if (dados.nome() == null || dados.nome().isBlank()) {
      throw RegraNegocioException.badRequest("Informe o nome completo.");
    }
    if (dados.unidadeSaude() == null || dados.unidadeSaude().isBlank()) {
      throw RegraNegocioException.badRequest("Informe a unidade de saúde do profissional.");
    }
    if (unidades.findByApelidoAndAtivoTrue(dados.unidadeSaude().trim()).isEmpty()) {
      throw RegraNegocioException.badRequest("Vincule o profissional a uma unidade de saúde ativa.");
    }

    dentista.setNome(dados.nome().trim());
    if (dados.dataNascimento() != null) dentista.setDataNascimento(dados.dataNascimento());
    dentista.setEndereco(dados.endereco());
    dentista.setFuncao(dados.funcao());
    dentista.setInstituicao(dados.instituicao());
    dentista.setEmail(dados.email() == null ? null : dados.email().trim().toLowerCase());
    dentista.setCro(dados.cro());
    dentista.setEspecialidade(dados.especialidade());
    dentista.setUnidadeSaude(dados.unidadeSaude());
    Usuario salvo = usuarios.save(dentista);
    auditoria.sucesso(gestor, "ALTEROU_DENTISTA", "USUARIO", id);
    return UsuarioPublico.de(salvo);
  }

  public UsuarioPublico alternarAtivo(String id, Usuario gestor) {
    Usuario dentista = buscarDentista(id);

    // Só é possível ativar um profissional vinculado a uma unidade ativa
    if (!dentista.isAtivo()) {
      var unidade = dentista.getUnidadeSaude() == null
          ? java.util.Optional.<com.triagem.odonto.entity.Unidade>empty()
          : unidades.findByApelido(dentista.getUnidadeSaude().trim());
      if (unidade.isEmpty() || !unidade.get().isAtivo()) {
        throw RegraNegocioException.badRequest(
            "Não é possível ativar: a unidade de saúde \"" + (dentista.getUnidadeSaude() == null ? "—" : dentista.getUnidadeSaude())
                + "\" está inativa ou não existe. Edite o vínculo do profissional para uma unidade ativa antes de ativá-lo.");
      }
    }

    dentista.setAtivo(!dentista.isAtivo());
    Usuario salvo = usuarios.save(dentista);
    auditoria.sucesso(gestor, "ALTEROU_DENTISTA", "USUARIO", id);
    return UsuarioPublico.de(salvo);
  }

  public String redefinirSenha(String id, Usuario gestor) {
    Usuario dentista = buscarDentista(id);
    authService.redefinirCredenciais(dentista);
    auditoria.sucesso(gestor, "REDEFINIU_SENHA", "USUARIO", id);
    return "Senha de " + dentista.getNome() + " redefinida para o padrão " + AuthService.SENHA_PADRAO + ".";
  }

  public String excluir(String id, Usuario gestor) {
    Usuario dentista = buscarDentista(id);
    usuarios.delete(dentista);
    auditoria.sucesso(gestor, "EXCLUIU_DENTISTA", "USUARIO", id);
    return "Profissional " + dentista.getNome() + " excluído com sucesso.";
  }
}
