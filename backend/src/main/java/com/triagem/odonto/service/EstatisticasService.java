package com.triagem.odonto.service;

import com.triagem.odonto.repository.EncaminhamentoRepository;
import com.triagem.odonto.repository.SlideRepository;
import com.triagem.odonto.repository.UsuarioRepository;
import java.util.Map;
import org.springframework.stereotype.Service;

/** Números exibidos no dashboard do gestor. */
@Service
public class EstatisticasService {

  private final UsuarioRepository usuarios;
  private final SlideRepository slides;
  private final EncaminhamentoRepository encaminhamentos;

  public EstatisticasService(UsuarioRepository usuarios, SlideRepository slides,
      EncaminhamentoRepository encaminhamentos) {
    this.usuarios = usuarios;
    this.slides = slides;
    this.encaminhamentos = encaminhamentos;
  }

  public Map<String, Long> estatisticas() {
    return Map.of(
        "usuarios", usuarios.countByRoleNot("admin"),
        "gestoresAtivos", usuarios.countByRoleAndAtivo("gestor", true),
        "dentistas", usuarios.countByRoleAndAtivo("dentista", true),
        "slides", slides.count(),
        "encaminhamentos", encaminhamentos.count());
  }
}
