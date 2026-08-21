package com.triagem.odonto.service;

import com.triagem.odonto.common.RegraNegocioException;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.security.SecureRandom;
import java.time.Duration;
import java.time.Instant;
import java.util.List;
import java.util.Locale;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

/**
 * Armazenamento das imagens dos slides no sistema de arquivos (diretório
 * /app/uploads, montado como volume no Docker), com validação de tipo e tamanho.
 */
@Service
public class StorageService {
  private static final List<String> TIPOS_ACEITOS = List.of("image/jpeg", "image/png", "image/webp", "image/gif");
  private static final long TAMANHO_MAXIMO = 5 * 1024 * 1024;

  private final Path diretorio;
  private final SecureRandom random = new SecureRandom();

  public StorageService(@Value("${app.upload-dir}") String uploadDir) {
    this.diretorio = Paths.get(uploadDir).toAbsolutePath();
    try {
      Files.createDirectories(diretorio);
    } catch (IOException e) {
      throw new IllegalStateException("Não foi possível criar o diretório de uploads: " + diretorio, e);
    }
  }

  /** Salva a imagem e devolve o caminho público (/uploads/&lt;arquivo&gt;). */
  public String salvar(MultipartFile arquivo) {
    return salvar(arquivo, TIPOS_ACEITOS, TAMANHO_MAXIMO,
        "Formato de imagem não suportado. Use JPG, PNG, WEBP ou GIF.", "Imagem muito grande. O limite é de 5 MB.");
  }

  /**
   * Salva o favicon e devolve o caminho público (/uploads/&lt;arquivo&gt;).
   * Aceita apenas ICO e PNG — formatos com suporte universal como favicon.
   */
  public String salvarFavicon(MultipartFile arquivo) {
    return salvar(arquivo, List.of("image/x-icon", "image/vnd.microsoft.icon", "image/png"),
        1024 * 1024, "Favicon inválido. Envie um arquivo ICO ou PNG.", "Favicon muito grande. O limite é de 1 MB.");
  }

  private String salvar(MultipartFile arquivo, List<String> tiposAceitos, long tamanhoMaximo,
      String msgTipo, String msgTamanho) {
    if (arquivo == null || arquivo.isEmpty()) {
      throw RegraNegocioException.badRequest("Envie uma imagem para o slide.");
    }
    String tipo = arquivo.getContentType() == null ? "" : arquivo.getContentType().toLowerCase(Locale.ROOT);
    if (!tiposAceitos.contains(tipo)) {
      throw RegraNegocioException.badRequest(msgTipo);
    }
    if (arquivo.getSize() > tamanhoMaximo) {
      throw RegraNegocioException.badRequest(msgTamanho);
    }

    String extensao = "";
    String original = arquivo.getOriginalFilename();
    if (original != null && original.lastIndexOf('.') >= 0) {
      extensao = original.substring(original.lastIndexOf('.')).toLowerCase(Locale.ROOT);
    }
    String nome = Instant.now().toEpochMilli() + "-" + random.nextInt(1_000_000_000) + extensao;

    try {
      arquivo.transferTo(diretorio.resolve(nome).toFile());
    } catch (IOException e) {
      throw new IllegalStateException("Falha ao salvar a imagem enviada.", e);
    }
    return "/uploads/" + nome;
  }

  /** Remove o arquivo de imagem apontado pelo caminho público (ignora falhas). */
  public void remover(String caminhoPublico) {
    if (caminhoPublico == null) return;
    String nome = Paths.get(caminhoPublico).getFileName().toString();
    try {
      Files.deleteIfExists(diretorio.resolve(nome));
    } catch (IOException ignored) {
      // Falha ao remover o arquivo antigo não deve quebrar a operação
    }
  }
}
