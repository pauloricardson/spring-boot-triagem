package com.triagem.odonto.controller;

import com.triagem.odonto.service.EstatisticasService;
import java.util.Map;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/estatisticas")
public class EstatisticasController {

  private final EstatisticasService estatisticasService;

  public EstatisticasController(EstatisticasService estatisticasService) {
    this.estatisticasService = estatisticasService;
  }

  @GetMapping
  public Map<String, Long> estatisticas() {
    return estatisticasService.estatisticas();
  }
}
