package org.unidoc.emr.repositories;

import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.unidoc.emr.models.PatientAiSummary;

public interface PatientAiSummaryRepository extends JpaRepository<PatientAiSummary, Long> {
    Optional<PatientAiSummary> findFirstByPatientUserIdOrderByCreatedAtDesc(Long patientUserId);
}
