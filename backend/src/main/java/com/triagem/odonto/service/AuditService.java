package com.triagem.odonto.service;

import com.triagem.odonto.entity.Auditoria;
import com.triagem.odonto.entity.Usuario;
import com.triagem.odonto.repository.AuditoriaRepository;
import jakarta.servlet.http.HttpServletRequest;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.web.context.request.RequestContextHolder;
import org.springframework.web.context.request.ServletRequestAttributes;

/**
 * Registro da trilha de auditoria. Falhas de auditoria nunca derrubam a
 * operação de negócio, mas são logadas para investigação.
 *
 * Ações previstas: LOGIN, LOGIN_FALHO, LOGIN_BLOQUEADO, LOGOUT, VISUALIZOU_PACIENTE,
 * CRIOU_PACIENTE, ALTEROU_PACIENTE, CRIOU_ENCAMINHAMENTO, ALTEROU_STATUS_ENCAMINHAMENTO,
 * CRIOU_USUARIO, EXCLUIU_USUARIO, CRIOU_DENTISTA, ALTEROU_DENTISTA, EXCLUIU_DENTISTA,
 * CRIOU_UNIDADE, EXCLUIU_UNIDADE, CRIOU_SLIDE, EXCLUIU_SLIDE, VALIDOU_GUIA.
 */
@Service
public class AuditService {

  private static final Logger log = LoggerFactory.getLogger(AuditService.class);

  private final AuditoriaRepository auditoria;

  public AuditService(AuditoriaRepository auditoria) {
    this.auditoria = auditoria;
  }

  public void sucesso(Usuario usuario, String acao, String entidade, String entidadeId) {
    registrar(usuario, acao, entidade, entidadeId, "SUCESSO");
  }

  public void falha(Usuario usuario, String acao, String entidade, String entidadeId) {
    registrar(usuario, acao, entidade, entidadeId, "FALHA");
  }

  private void registrar(Usuario usuario, String acao, String entidade, String entidadeId, String resultado) {
    try {
      Auditoria registro = new Auditoria();
      registro.setUsuarioId(usuario == null ? null : usuario.getId());
      registro.setAcao(acao);
      registro.setEntidade(entidade);
      registro.setEntidadeId(entidadeId);
      registro.setResultado(resultado);
      registro.setIp(ipAtual());
      auditoria.save(registro);
    } catch (Exception e) {
      // Auditoria é best-effort: falha aqui não pode interromper a operação
      log.error("Falha ao registrar auditoria da ação {}", acao, e);
    }
  }

  /** IP do cliente, respeitando o X-Forwarded-For do proxy (Nginx) na frente. */
  private String ipAtual() {
    try {
      var attrs = (ServletRequestAttributes) RequestContextHolder.getRequestAttributes();
      if (attrs == null) return null;
      HttpServletRequest request = attrs.getRequest();
      String forwarded = request.getHeader("X-Forwarded-For");
      if (forwarded != null && !forwarded.isBlank()) {
        return forwarded.split(",")[0].trim();
      }
      return request.getRemoteAddr();
    } catch (Exception e) {
      return null;
    }
  }
}
