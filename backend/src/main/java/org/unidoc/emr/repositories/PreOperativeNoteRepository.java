package org.unidoc.emr.repositories;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.unidoc.emr.models.PreOperativeNote;

public interface PreOperativeNoteRepository extends JpaRepository<PreOperativeNote, Long> {
    List<PreOperativeNote> findByPatientIdOrderByCreatedAtDesc(Long patientId);

    List<PreOperativeNote> findByAdmissionIdOrderByCreatedAtDesc(Long admissionId);

    Optional<PreOperativeNote> findByIdAndPatientId(Long id, Long patientId);
}
