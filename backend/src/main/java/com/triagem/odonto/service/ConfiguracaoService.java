package com.triagem.odonto.service;

import com.triagem.odonto.common.RegraNegocioException;
import com.triagem.odonto.entity.ConfiguracaoSistema;
import com.triagem.odonto.entity.Usuario;
import com.triagem.odonto.repository.ConfiguracaoRepository;
import java.util.regex.Pattern;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

/** Configurações gerais do sistema (identidade visual: cores, logo e nomes). */
@Service
public class ConfiguracaoService {

  private static final Pattern HEX = Pattern.compile("^#[0-9a-fA-F]{6}$");

  private final ConfiguracaoRepository configuracoes;
  private final AuditService auditoria;
  private final StorageService storage;

  public ConfiguracaoService(ConfiguracaoRepository configuracoes, AuditService auditoria,
      StorageService storage) {
    this.configuracoes = configuracoes;
    this.auditoria = auditoria;
    this.storage = storage;
  }

  /** Configuração vigente (cria com valores padrão — null — na primeira consulta). */
  public ConfiguracaoSistema obter() {
    return configuracoes.findAll().stream().findFirst().orElseGet(() -> configuracoes.save(new ConfiguracaoSistema()));
  }

  public ConfiguracaoSistema salvar(ConfiguracaoSistema novas, Usuario admin) {
    validar(novas.getCorPrimariaEscura(), "cor primária escura");
    validar(novas.getCorPrimariaMedia(), "cor primária média");
    validar(novas.getCorPrimariaViva(), "cor primária viva");
    validar(novas.getCorPrimariaClara(), "cor primária clara");
    validar(novas.getCorDestaque(), "cor de destaque");

    ConfiguracaoSistema config = obter();
    config.setCorPrimariaEscura(novas.getCorPrimariaEscura());
    config.setCorPrimariaMedia(novas.getCorPrimariaMedia());
    config.setCorPrimariaViva(novas.getCorPrimariaViva());
    config.setCorPrimariaClara(novas.getCorPrimariaClara());
    config.setCorDestaque(novas.getCorDestaque());
    // Nomes do cabeçalho; vazios voltam ao padrão
    config.setNomeSistema(trimOuNulo(novas.getNomeSistema()));
    config.setSubtituloSistema(trimOuNulo(novas.getSubtituloSistema()));
    // Município e UF — padronizam a documentação gerada
    config.setMunicipio(trimOuNulo(novas.getMunicipio()));
    String uf = trimOuNulo(novas.getUf());
    if (uf != null && !uf.matches("^[A-Za-z]{2}$")) {
      throw RegraNegocioException.badRequest("UF inválida: informe a sigla com 2 letras (ex.: CE).");
    }
    config.setUf(uf == null ? null : uf.toUpperCase(java.util.Locale.ROOT));
    // Título da aba do navegador; vazio volta ao padrão
    config.setTituloNavegador(trimOuNulo(novas.getTituloNavegador()));
    // Cabeçalho dos documentos impressos: cada linha (enter) vira uma linha
    // no canto direito da guia; vazio volta ao padrão
    config.setCabecalhoDocumento(trimOuNulo(novas.getCabecalhoDocumento()));
    // URL principal do portal: normalizada sem a barra final (vazio = null,
    // o frontend usa a origem atual como fallback)
    String url = trimOuNulo(novas.getUrlPrincipal());
    if (url != null) {
      url = url.replaceAll("/+$", "");
      if (!url.matches("^https?://[\\w.-]+(:\\d+)?(/\\S*)?$")) {
        throw RegraNegocioException.badRequest(
            "URL principal inválida: informe no formato https://dominio.com.br (sem a última barra).");
      }
    }
    config.setUrlPrincipal(url);
    ConfiguracaoSistema salvo = configuracoes.save(config);

    auditoria.sucesso(admin, "ALTEROU_CONFIGURACAO", "CONFIGURACAO", salvo.getId());
    return salvo;
  }

  /** Salva a logo enviada (sistema de arquivos) e registra o caminho público. */
  public ConfiguracaoSistema salvarLogo(MultipartFile arquivo, Usuario admin) {
    ConfiguracaoSistema config = obter();
    String antiga = config.getLogoUrl();
    config.setLogoUrl(storage.salvar(arquivo));
    ConfiguracaoSistema salvo = configuracoes.save(config);
    if (antiga != null) storage.remover(antiga);
    auditoria.sucesso(admin, "ALTEROU_LOGO", "CONFIGURACAO", salvo.getId());
    return salvo;
  }

  /** Salva o timbre da organização/instituição (usado nos documentos impressos). */
  public ConfiguracaoSistema salvarTimbre(MultipartFile arquivo, Usuario admin) {
    ConfiguracaoSistema config = obter();
    String antigo = config.getTimbreUrl();
    config.setTimbreUrl(storage.salvar(arquivo));
    ConfiguracaoSistema salvo = configuracoes.save(config);
    if (antigo != null) storage.remover(antigo);
    auditoria.sucesso(admin, "ALTEROU_TIMBRE", "CONFIGURACAO", salvo.getId());
    return salvo;
  }

  /** Remove o timbre; documentos impressos voltam ao cabeçalho padrão. */
  public ConfiguracaoSistema removerTimbre(Usuario admin) {
    ConfiguracaoSistema config = obter();
    if (config.getTimbreUrl() != null) {
      storage.remover(config.getTimbreUrl());
      config.setTimbreUrl(null);
      config = configuracoes.save(config);
    }
    auditoria.sucesso(admin, "REMOVEU_TIMBRE", "CONFIGURACAO", config.getId());
    return config;
  }

  /** Salva o favicon enviado (ICO/PNG) e registra o caminho público. */
  public ConfiguracaoSistema salvarFavicon(MultipartFile arquivo, Usuario admin) {
    ConfiguracaoSistema config = obter();
    String antigo = config.getFaviconUrl();
    config.setFaviconUrl(storage.salvarFavicon(arquivo));
    ConfiguracaoSistema salvo = configuracoes.save(config);
    if (antigo != null) storage.remover(antigo);
    auditoria.sucesso(admin, "ALTEROU_FAVICON", "CONFIGURACAO", salvo.getId());
    return salvo;
  }

  /** Remove o favicon e volta ao padrão do sistema. */
  public ConfiguracaoSistema removerFavicon(Usuario admin) {
    ConfiguracaoSistema config = obter();
    if (config.getFaviconUrl() != null) {
      storage.remover(config.getFaviconUrl());
      config.setFaviconUrl(null);
      config = configuracoes.save(config);
    }
    auditoria.sucesso(admin, "REMOVEU_FAVICON", "CONFIGURACAO", config.getId());
    return config;
  }

  /** Remove a logo e volta ao ícone padrão. */
  public ConfiguracaoSistema removerLogo(Usuario admin) {
    ConfiguracaoSistema config = obter();
    if (config.getLogoUrl() != null) {
      storage.remover(config.getLogoUrl());
      config.setLogoUrl(null);
      config = configuracoes.save(config);
    }
    auditoria.sucesso(admin, "REMOVEU_LOGO", "CONFIGURACAO", config.getId());
    return config;
  }

  private void validar(String cor, String rotulo) {
    if (cor != null && !cor.isBlank() && !HEX.matcher(cor).matches()) {
      throw RegraNegocioException.badRequest("Informe a " + rotulo + " em formato hexadecimal (#RRGGBB).");
    }
  }

  private String trimOuNulo(String valor) {
    if (valor == null) return null;
    String limpo = valor.trim();
    return limpo.isEmpty() ? null : limpo;
  }
}
