/*M!999999\- enable the sandbox mode */ 
-- MariaDB dump 10.19-11.8.8-MariaDB, for debian-linux-gnu (x86_64)
--
-- Host: localhost    Database: triagem_odonto
-- ------------------------------------------------------
-- Server version	11.8.8-MariaDB-ubu2404

/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;
/*!40103 SET @OLD_TIME_ZONE=@@TIME_ZONE */;
/*!40103 SET TIME_ZONE='+00:00' */;
/*!40014 SET @OLD_UNIQUE_CHECKS=@@UNIQUE_CHECKS, UNIQUE_CHECKS=0 */;
/*!40014 SET @OLD_FOREIGN_KEY_CHECKS=@@FOREIGN_KEY_CHECKS, FOREIGN_KEY_CHECKS=0 */;
/*!40101 SET @OLD_SQL_MODE=@@SQL_MODE, SQL_MODE='NO_AUTO_VALUE_ON_ZERO' */;
/*M!100616 SET @OLD_NOTE_VERBOSITY=@@NOTE_VERBOSITY, NOTE_VERBOSITY=0 */;

--
-- Table structure for table `auditoria`
--

DROP TABLE IF EXISTS `auditoria`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `auditoria` (
  `id` varchar(32) NOT NULL,
  `created_at` datetime(6) NOT NULL,
  `updated_at` datetime(6) DEFAULT NULL,
  `acao` varchar(50) NOT NULL,
  `entidade` varchar(50) NOT NULL,
  `entidade_id` varchar(255) DEFAULT NULL,
  `ip` varchar(45) DEFAULT NULL,
  `resultado` varchar(20) NOT NULL,
  `usuario_id` varchar(255) DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_aud_usuario` (`usuario_id`),
  KEY `idx_aud_criado` (`created_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `classificacao_regras`
--

DROP TABLE IF EXISTS `classificacao_regras`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `classificacao_regras` (
  `classificacao_id` varchar(32) NOT NULL,
  `fila` varchar(255) NOT NULL,
  `minimo` int(11) NOT NULL,
  `nivel` varchar(255) NOT NULL,
  `tempo` varchar(255) NOT NULL,
  `titulo` varchar(255) NOT NULL,
  `posicao` int(11) NOT NULL,
  PRIMARY KEY (`classificacao_id`,`posicao`),
  CONSTRAINT `FKhjkcfweut1g8ufnifv8qv81sv` FOREIGN KEY (`classificacao_id`) REFERENCES `classificacao_risco` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `classificacao_risco`
--

DROP TABLE IF EXISTS `classificacao_risco`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `classificacao_risco` (
  `id` varchar(32) NOT NULL,
  `created_at` datetime(6) NOT NULL,
  `updated_at` datetime(6) DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `configuracao_sistema`
--

DROP TABLE IF EXISTS `configuracao_sistema`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `configuracao_sistema` (
  `id` varchar(32) NOT NULL,
  `created_at` datetime(6) NOT NULL,
  `updated_at` datetime(6) DEFAULT NULL,
  `cor_destaque` varchar(7) DEFAULT NULL,
  `cor_primaria_clara` varchar(7) DEFAULT NULL,
  `cor_primaria_escura` varchar(7) DEFAULT NULL,
  `cor_primaria_media` varchar(7) DEFAULT NULL,
  `cor_primaria_viva` varchar(7) DEFAULT NULL,
  `favicon_url` varchar(255) DEFAULT NULL,
  `logo_url` varchar(255) DEFAULT NULL,
  `municipio` varchar(120) DEFAULT NULL,
  `nome_sistema` varchar(120) DEFAULT NULL,
  `subtitulo_sistema` varchar(160) DEFAULT NULL,
  `titulo_navegador` varchar(160) DEFAULT NULL,
  `uf` varchar(2) DEFAULT NULL,
  `timbre_url` varchar(255) DEFAULT NULL,
  `cabecalho_documento` text DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `encaminhamento_triagem`
--

DROP TABLE IF EXISTS `encaminhamento_triagem`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `encaminhamento_triagem` (
  `encaminhamento_id` varchar(32) NOT NULL,
  `pergunta_id` varchar(255) DEFAULT NULL,
  `pontos` int(11) DEFAULT NULL,
  `resposta` varchar(255) DEFAULT NULL,
  `texto` text DEFAULT NULL,
  `posicao` int(11) NOT NULL,
  PRIMARY KEY (`encaminhamento_id`,`posicao`),
  CONSTRAINT `FKjqgk6b1p2tn3h0iqtjoavoew6` FOREIGN KEY (`encaminhamento_id`) REFERENCES `encaminhamentos` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `encaminhamentos`
--

DROP TABLE IF EXISTS `encaminhamentos`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `encaminhamentos` (
  `id` varchar(32) NOT NULL,
  `created_at` datetime(6) NOT NULL,
  `updated_at` datetime(6) DEFAULT NULL,
  `codigo_verificador` varchar(19) DEFAULT NULL,
  `cpf` text NOT NULL,
  `cpf_hmac` varchar(64) NOT NULL,
  `data_agendamento` datetime(6) DEFAULT NULL,
  `data_nascimento` date NOT NULL,
  `dentista` varchar(255) NOT NULL,
  `dentista_id` varchar(255) DEFAULT NULL,
  `especialidade_id` varchar(255) NOT NULL,
  `especialidade_nome` varchar(255) DEFAULT NULL,
  `hipotese_diagnostico` text DEFAULT NULL,
  `motivo` text NOT NULL,
  `municipio_nascimento` varchar(255) NOT NULL,
  `nome_mae` text NOT NULL,
  `observacoes` text DEFAULT NULL,
  `paciente` varchar(255) NOT NULL,
  `paciente_id` varchar(255) DEFAULT NULL,
  `pontuacao_triagem` int(11) NOT NULL,
  `sexo` varchar(255) NOT NULL,
  `status` varchar(255) NOT NULL,
  `telefone` text NOT NULL,
  `unidade_saude` varchar(255) DEFAULT NULL,
  `cpf_dentista` text DEFAULT NULL,
  `cro_dentista` varchar(255) DEFAULT NULL,
  `funcao_dentista` varchar(255) DEFAULT NULL,
  `unidade_cnes` varchar(255) DEFAULT NULL,
  `unidade_endereco` text DEFAULT NULL,
  `unidade_nome` varchar(255) DEFAULT NULL,
  `especialidade_descricao` text DEFAULT NULL,
  `agente_saude` text DEFAULT NULL,
  `endereco_paciente` text DEFAULT NULL,
  `id_agendamento` text DEFAULT NULL,
  `observacoes_agendamento` text DEFAULT NULL,
  `local_agendamento` text DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_enc_codigo` (`codigo_verificador`),
  KEY `idx_enc_paciente` (`paciente_id`),
  KEY `idx_enc_dentista` (`dentista_id`),
  KEY `idx_enc_cpf_hmac` (`cpf_hmac`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `especialidades`
--

DROP TABLE IF EXISTS `especialidades`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `especialidades` (
  `id` varchar(32) NOT NULL,
  `created_at` datetime(6) NOT NULL,
  `updated_at` datetime(6) DEFAULT NULL,
  `descricao` text NOT NULL,
  `nome` varchar(255) NOT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `pacientes`
--

DROP TABLE IF EXISTS `pacientes`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `pacientes` (
  `id` varchar(32) NOT NULL,
  `created_at` datetime(6) NOT NULL,
  `updated_at` datetime(6) DEFAULT NULL,
  `cpf` text NOT NULL,
  `cpf_hmac` varchar(64) NOT NULL,
  `data_nascimento` date NOT NULL,
  `municipio_nascimento` varchar(255) NOT NULL,
  `nome` varchar(255) NOT NULL,
  `nome_mae` text NOT NULL,
  `sexo` varchar(255) NOT NULL,
  `telefone` text NOT NULL,
  `endereco` text DEFAULT NULL,
  `email` text DEFAULT NULL,
  `agente_saude` text DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `UK5yblsgs6o8n4i28ximxjbdgjo` (`cpf_hmac`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `perguntas`
--

DROP TABLE IF EXISTS `perguntas`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `perguntas` (
  `id` varchar(32) NOT NULL,
  `created_at` datetime(6) NOT NULL,
  `updated_at` datetime(6) DEFAULT NULL,
  `ativo` bit(1) NOT NULL,
  `ordem` int(11) NOT NULL,
  `pontos` int(11) NOT NULL,
  `texto` text NOT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `slides`
--

DROP TABLE IF EXISTS `slides`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `slides` (
  `id` varchar(32) NOT NULL,
  `created_at` datetime(6) NOT NULL,
  `updated_at` datetime(6) DEFAULT NULL,
  `descricao` text DEFAULT NULL,
  `imagem` varchar(255) NOT NULL,
  `ordem` int(11) NOT NULL,
  `tag` varchar(255) DEFAULT NULL,
  `texto_completo` text DEFAULT NULL,
  `titulo` varchar(255) NOT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `unidades`
--

DROP TABLE IF EXISTS `unidades`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `unidades` (
  `id` varchar(32) NOT NULL,
  `created_at` datetime(6) NOT NULL,
  `updated_at` datetime(6) DEFAULT NULL,
  `apelido` varchar(255) NOT NULL,
  `ativo` bit(1) NOT NULL,
  `cnes` varchar(20) NOT NULL,
  `endereco` varchar(255) NOT NULL,
  `motivo_inativo` varchar(255) DEFAULT NULL,
  `nome` varchar(255) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `UK5k082mkj5qycxoxvymoejfxld` (`cnes`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `usuarios`
--

DROP TABLE IF EXISTS `usuarios`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `usuarios` (
  `id` varchar(32) NOT NULL,
  `created_at` datetime(6) NOT NULL,
  `updated_at` datetime(6) DEFAULT NULL,
  `ativo` bit(1) NOT NULL,
  `cpf` text NOT NULL,
  `cpf_hmac` varchar(64) NOT NULL,
  `credenciais_atualizadas_em` datetime(6) DEFAULT NULL,
  `cro` varchar(255) DEFAULT NULL,
  `data_nascimento` date DEFAULT NULL,
  `email` varchar(255) DEFAULT NULL,
  `endereco` text DEFAULT NULL,
  `especialidade` varchar(255) DEFAULT NULL,
  `funcao` varchar(255) DEFAULT NULL,
  `instituicao` varchar(255) DEFAULT NULL,
  `nome` varchar(255) NOT NULL,
  `primeiro_acesso` bit(1) NOT NULL,
  `role` varchar(255) NOT NULL,
  `senha` varchar(255) NOT NULL,
  `unidade_saude` varchar(255) DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `UK4g3a8fmcf98mfar7y76e5j79y` (`cpf_hmac`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40103 SET TIME_ZONE=@OLD_TIME_ZONE */;

/*!40101 SET SQL_MODE=@OLD_SQL_MODE */;
/*!40014 SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS */;
/*!40014 SET UNIQUE_CHECKS=@OLD_UNIQUE_CHECKS */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
/*M!100616 SET NOTE_VERBOSITY=@OLD_NOTE_VERBOSITY */;

-- Dump completed on 2026-08-24  8:08:35
