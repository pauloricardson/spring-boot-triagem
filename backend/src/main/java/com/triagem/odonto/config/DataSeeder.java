package com.triagem.odonto.config;

import com.triagem.odonto.entity.Usuario;
import com.triagem.odonto.repository.UsuarioRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.crypto.password.PasswordEncoder;

/** Cria o administrador padrão na primeira execução (banco vazio). */
@Configuration
public class DataSeeder {

  private static final Logger log = LoggerFactory.getLogger(DataSeeder.class);

  @Bean
  CommandLineRunner criarAdminPadrao(UsuarioRepository usuarios, PasswordEncoder passwordEncoder) {
    return args -> {
      if (usuarios.count() > 0) return;

      Usuario admin = new Usuario();
      admin.setNome("Administrador do Sistema");
      admin.setCpf("12345678909");
      admin.setCpfHmac(com.triagem.odonto.security.CryptoService.hmac("12345678909"));
      admin.setSenha(passwordEncoder.encode("admin123"));
      admin.setRole("admin");
      admin.setPrimeiroAcesso(false);
      usuarios.save(admin);

      log.info("Administrador padrão criado — CPF 123.456.789-09 / senha: admin123");
    };
  }
}
