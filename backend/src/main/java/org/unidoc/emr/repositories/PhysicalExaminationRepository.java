package org.unidoc.emr.repositories;

import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.unidoc.emr.models.PhysicalExamination;

public interface PhysicalExaminationRepository extends JpaRepository<PhysicalExamination, Long> {
    Optional<PhysicalExamination> findByUserIdAndActiveTrue(Long userId);
}
