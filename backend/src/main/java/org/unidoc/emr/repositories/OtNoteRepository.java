package org.unidoc.emr.repositories;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.unidoc.emr.models.OtNote;

public interface OtNoteRepository extends JpaRepository<OtNote, Long> {
    List<OtNote> findByPatientIdOrderByCreatedAtDesc(Long patientId);

    List<OtNote> findByAdmissionIdOrderByCreatedAtDesc(Long admissionId);

    Optional<OtNote> findByIdAndPatientId(Long id, Long patientId);
}
