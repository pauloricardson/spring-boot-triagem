package com.triagem.odonto.repository;

import com.triagem.odonto.entity.Pergunta;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface PerguntaRepository extends JpaRepository<Pergunta, String> {
  List<Pergunta> findAllByOrderByOrdemAscCreatedAtAsc();

  Optional<Pergunta> findFirstByOrderByOrdemDesc();
}
