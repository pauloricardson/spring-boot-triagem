package com.triagem.odonto.repository;

import com.triagem.odonto.entity.Encaminhamento;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface EncaminhamentoRepository extends JpaRepository<Encaminhamento, String> {
  List<Encaminhamento> findAllByOrderByCreatedAtDesc();

  List<Encaminhamento> findByStatus(String status);

  List<Encaminhamento> findByEspecialidadeIdAndStatusOrderByCreatedAtAsc(String especialidadeId, String status);

  List<Encaminhamento> findByStatusAndDataAgendamentoBefore(String status, LocalDateTime momento);

  List<Encaminhamento> findByDentistaIdOrderByCreatedAtDesc(String dentistaId);

  List<Encaminhamento> findByCpfHmacAndDataNascimentoOrderByCreatedAtDesc(String cpfHmac, LocalDate dataNascimento);

  List<Encaminhamento> findByCpfHmacAndDataNascimentoAndDentistaIdOrderByCreatedAtDesc(
      String cpfHmac, LocalDate dataNascimento, String dentistaId);

  Optional<Encaminhamento> findByCodigoVerificador(String codigoVerificador);
}
