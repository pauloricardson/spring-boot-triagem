package com.triagem.odonto.repository;

import com.triagem.odonto.entity.Slide;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface SlideRepository extends JpaRepository<Slide, String> {
  List<Slide> findAllByOrderByOrdemAscCreatedAtAsc();
}
