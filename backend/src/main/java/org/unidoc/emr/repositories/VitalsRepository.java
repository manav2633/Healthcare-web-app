package org.unidoc.emr.repositories;

import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.unidoc.emr.models.Vitals;

public interface VitalsRepository extends JpaRepository<Vitals, Long> {
    Optional<Vitals> findByUserId(Long userId);
}
