package com.triagem.odonto.repository;

import com.triagem.odonto.entity.ClassificacaoRisco;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ClassificacaoRepository extends JpaRepository<ClassificacaoRisco, String> {
  // Metodologia única: sempre a primeira (e única) linha da tabela
}
