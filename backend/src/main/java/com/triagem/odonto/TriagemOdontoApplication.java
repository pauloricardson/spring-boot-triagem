package com.triagem.odonto;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.scheduling.annotation.EnableScheduling;

@SpringBootApplication
@EnableScheduling
public class TriagemOdontoApplication {
  public static void main(String[] args) {
    SpringApplication.run(TriagemOdontoApplication.class, args);
  }
}
