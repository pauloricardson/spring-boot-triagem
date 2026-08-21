package com.triagem.odonto.repository;

import com.triagem.odonto.entity.Unidade;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface UnidadeRepository extends JpaRepository<Unidade, String> {
  List<Unidade> findAllByOrderByCreatedAtDesc();

  Optional<Unidade> findByCnes(String cnes);

  Optional<Unidade> findByApelido(String apelido);

  Optional<Unidade> findByApelidoAndAtivoTrue(String apelido);
}
