package com.triagem.odonto.repository;

import com.triagem.odonto.entity.Paciente;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface PacienteRepository extends JpaRepository<Paciente, String> {
  Optional<Paciente> findByCpfHmac(String cpfHmac);
}
