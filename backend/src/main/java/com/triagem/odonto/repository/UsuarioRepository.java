package com.triagem.odonto.repository;

import com.triagem.odonto.entity.Usuario;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface UsuarioRepository extends JpaRepository<Usuario, String> {
  Optional<Usuario> findByCpfHmac(String cpfHmac);

  List<Usuario> findAllByOrderByCreatedAtDesc();

  List<Usuario> findByRoleOrderByCreatedAtDesc(String role);

  long countByRoleNot(String role);

  long countByRoleAndAtivo(String role, boolean ativo);
}
