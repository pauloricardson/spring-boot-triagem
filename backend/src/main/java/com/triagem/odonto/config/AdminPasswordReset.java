package com.triagem.odonto.config;

import com.triagem.odonto.entity.Usuario;
import com.triagem.odonto.repository.UsuarioRepository;
import com.triagem.odonto.service.AuthService;
import java.time.LocalDateTime;
import java.util.List;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.crypto.password.PasswordEncoder;

/**
 * Reset de emergência da senha do administrador via argumento de inicialização:
 * java -jar app.jar --reset-admin-senha=novaSenha [--reset-admin-cpf=12345678909]
 *
 * Não expõe nenhuma rota HTTP: só executa quando o argumento é passado na linha
 * de comando, e apenas para usuários com papel "admin".
 */
@Configuration
public class AdminPasswordReset {

  private static final Logger log = LoggerFactory.getLogger(AdminPasswordReset.class);

  @Bean
  CommandLineRunner resetAdminSenha(UsuarioRepository usuarios, PasswordEncoder passwordEncoder) {
    return args -> {
      String novaSenha = valorArg(args, "--reset-admin-senha=");
      if (novaSenha == null) return;

      if (novaSenha.length() < 6 || AuthService.SENHA_PADRAO.equals(novaSenha)) {
        log.error("Reset de senha do admin abortado: a senha deve ter ao menos 6 caracteres "
            + "e não pode ser a senha padrão.");
        return;
      }

      List<Usuario> admins = usuarios.findByRoleOrderByCreatedAtDesc("admin");
      if (admins.isEmpty()) {
        log.error("Reset de senha do admin abortado: nenhum usuário administrador encontrado.");
        return;
      }

      String cpfArg = valorArg(args, "--reset-admin-cpf=");
      Usuario admin = cpfArg != null
          ? admins.stream()
              .filter(a -> cpfArg.equals(a.getCpf()))
              .findFirst()
              .orElseThrow(() -> new IllegalStateException(
                  "Admin com CPF informado em --reset-admin-cpf não encontrado."))
          : admins.get(0);

      admin.setSenha(passwordEncoder.encode(novaSenha));
      admin.setPrimeiroAcesso(false);
      // Invalida tokens emitidos antes do reset
      admin.setCredenciaisAtualizadasEm(LocalDateTime.now());
      usuarios.save(admin);

      log.info("Senha do administrador '{}' redefinida com sucesso via reset de emergência.",
          admin.getNome());
    };
  }

  private static String valorArg(String[] args, String prefixo) {
    for (String arg : args) {
      if (arg.startsWith(prefixo)) {
        return arg.substring(prefixo.length()).trim();
      }
    }
    return null;
  }
}
