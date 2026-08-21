package com.triagem.odonto.repository;

import com.triagem.odonto.entity.Especialidade;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface EspecialidadeRepository extends JpaRepository<Especialidade, String> {
  List<Especialidade> findAllByOrderByNomeAsc();

  Optional<Especialidade> findByNomeIgnoreCase(String nome);
}
