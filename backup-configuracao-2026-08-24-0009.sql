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
-- Dumping data for table `configuracao_sistema`
--

SET @OLD_AUTOCOMMIT=@@AUTOCOMMIT, @@AUTOCOMMIT=0;
LOCK TABLES `configuracao_sistema` WRITE;
/*!40000 ALTER TABLE `configuracao_sistema` DISABLE KEYS */;
INSERT INTO `configuracao_sistema` VALUES
('197442adf304484899770e857adc4ba0','2026-08-22 20:10:40.172576','2026-08-23 14:57:51.626215','#AFF24B','#eef4fc','#1335F2','#1335F2','#1335F2',NULL,'/uploads/1787439702925-432756060.png',NULL,NULL,NULL,NULL,NULL,'/uploads/1787495723147-653716404.png','MINISTÉRIO DA SAÚDEE\nGOVERNO DO ESTADO DO CEARÁ\nMUNICÍPIO DE IGUATU');
/*!40000 ALTER TABLE `configuracao_sistema` ENABLE KEYS */;
UNLOCK TABLES;
COMMIT;
SET AUTOCOMMIT=@OLD_AUTOCOMMIT;
/*!40103 SET TIME_ZONE=@OLD_TIME_ZONE */;

/*!40101 SET SQL_MODE=@OLD_SQL_MODE */;
/*!40014 SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS */;
/*!40014 SET UNIQUE_CHECKS=@OLD_UNIQUE_CHECKS */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
/*M!100616 SET NOTE_VERBOSITY=@OLD_NOTE_VERBOSITY */;

-- Dump completed on 2026-08-24  0:09:03
