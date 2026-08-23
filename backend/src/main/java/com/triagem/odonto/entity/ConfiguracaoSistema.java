package com.triagem.odonto.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;

/**
 * Configurações gerais do sistema (singleton: uma única linha).
 * Tema de cores para a identidade visual do cliente — os valores sobrescrevem
 * as variáveis CSS (--gov-*) no frontend. Nulos = paleta padrão do governo.
 */
@Entity
@Table(name = "configuracao_sistema")
public class ConfiguracaoSistema extends BaseEntity {

  /** Cor primária escura (--gov-blue-dark): cabeçalhos e rodapé. */
  @Column(name = "cor_primaria_escura", length = 7)
  private String corPrimariaEscura;

  /** Cor primária média (--gov-blue-primary): botões e barras. */
  @Column(name = "cor_primaria_media", length = 7)
  private String corPrimariaMedia;

  /** Cor primária viva (--gov-blue-vivid): links, realces e elementos ativos. */
  @Column(name = "cor_primaria_viva", length = 7)
  private String corPrimariaViva;

  /** Fundo suave da cor primária (--gov-blue-light): cartazes e destaques leves. */
  @Column(name = "cor_primaria_clara", length = 7)
  private String corPrimariaClara;

  /** Cor de destaque (--gov-accent-yellow): detalhes sobre a cor primária. */
  @Column(name = "cor_destaque", length = 7)
  private String corDestaque;

  /** Logo do cliente (caminho público da imagem enviada, ex.: /uploads/x.png). */
  @Column(name = "logo_url", length = 255)
  private String logoUrl;

  /**
   * Timbre da organização/instituição (caminho público da imagem enviada).
   * É a imagem usada no cabeçalho dos documentos impressos (guias, relatórios).
   */
  @Column(name = "timbre_url", length = 255)
  private String timbreUrl;

  /** Favicon do cliente (caminho público, ex.: /uploads/x.ico); null = padrão do sistema. */
  @Column(name = "favicon_url", length = 255)
  private String faviconUrl;

  /** Nome do sistema exibido no cabeçalho (null = "Triagem Odontológica"). */
  @Column(name = "nome_sistema", length = 120)
  private String nomeSistema;

  /** Subtítulo do cabeçalho (null = "Secretaria Municipal de Saúde de Iguatu"). */
  @Column(name = "subtitulo_sistema", length = 160)
  private String subtituloSistema;

  /** Nome do município do cliente — padroniza a documentação gerada. */
  @Column(name = "municipio", length = 120)
  private String municipio;

  /** Unidade da Federação (sigla, ex.: CE). */
  @Column(name = "uf", length = 2)
  private String uf;

  /** Título da aba do navegador (null = "Triagem Odontológica | ..."). */
  @Column(name = "titulo_navegador", length = 160)
  private String tituloNavegador;

  /**
   * Texto do canto direito do cabeçalho dos documentos impressos, uma linha por
   * quebra de linha (null/vazio = "MINISTÉRIO DA SAÚDE / ESTADO DO CEARÁ /
   * MUNICÍPIO DE IGUATU").
   */
  @Column(name = "cabecalho_documento", columnDefinition = "TEXT")
  private String cabecalhoDocumento;

  /**
   * URL principal do portal (ex.: https://triagem-odonto.sytes.net, sem a
   * última barra). Usada na validação de documentos e em URLs impressas.
   */
  @Column(name = "url_principal", length = 255)
  private String urlPrincipal;

  public String getCorPrimariaEscura() { return corPrimariaEscura; }
  public void setCorPrimariaEscura(String corPrimariaEscura) { this.corPrimariaEscura = corPrimariaEscura; }
  public String getCorPrimariaMedia() { return corPrimariaMedia; }
  public void setCorPrimariaMedia(String corPrimariaMedia) { this.corPrimariaMedia = corPrimariaMedia; }
  public String getCorPrimariaViva() { return corPrimariaViva; }
  public void setCorPrimariaViva(String corPrimariaViva) { this.corPrimariaViva = corPrimariaViva; }
  public String getCorPrimariaClara() { return corPrimariaClara; }
  public void setCorPrimariaClara(String corPrimariaClara) { this.corPrimariaClara = corPrimariaClara; }
  public String getCorDestaque() { return corDestaque; }
  public void setCorDestaque(String corDestaque) { this.corDestaque = corDestaque; }
  public String getLogoUrl() { return logoUrl; }
  public void setLogoUrl(String logoUrl) { this.logoUrl = logoUrl; }
  public String getTimbreUrl() { return timbreUrl; }
  public void setTimbreUrl(String timbreUrl) { this.timbreUrl = timbreUrl; }
  public String getFaviconUrl() { return faviconUrl; }
  public void setFaviconUrl(String faviconUrl) { this.faviconUrl = faviconUrl; }
  public String getNomeSistema() { return nomeSistema; }
  public void setNomeSistema(String nomeSistema) { this.nomeSistema = nomeSistema; }
  public String getSubtituloSistema() { return subtituloSistema; }
  public void setSubtituloSistema(String subtituloSistema) { this.subtituloSistema = subtituloSistema; }
  public String getMunicipio() { return municipio; }
  public void setMunicipio(String municipio) { this.municipio = municipio; }
  public String getUf() { return uf; }
  public void setUf(String uf) { this.uf = uf; }
  public String getTituloNavegador() { return tituloNavegador; }
  public void setTituloNavegador(String tituloNavegador) { this.tituloNavegador = tituloNavegador; }
  public String getCabecalhoDocumento() { return cabecalhoDocumento; }
  public void setCabecalhoDocumento(String cabecalhoDocumento) { this.cabecalhoDocumento = cabecalhoDocumento; }
  public String getUrlPrincipal() { return urlPrincipal; }
  public void setUrlPrincipal(String urlPrincipal) { this.urlPrincipal = urlPrincipal; }
}
