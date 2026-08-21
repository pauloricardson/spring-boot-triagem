package com.triagem.odonto.repository;

import com.triagem.odonto.entity.ConfiguracaoSistema;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ConfiguracaoRepository extends JpaRepository<ConfiguracaoSistema, String> {
  // Configuração única: sempre a primeira (e única) linha da tabela
}
