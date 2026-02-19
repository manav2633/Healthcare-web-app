package org.unidoc.emr.repositories;

import org.springframework.data.jpa.repository.JpaRepository;
import org.unidoc.emr.models.PatientsDocument;
import java.util.List;
import java.util.UUID;

public interface PatientsDocumentRepository extends JpaRepository<PatientsDocument, Long> {
    List<PatientsDocument> findByPatientIdAndIsDeletedFalse(Long patientId);
    List<PatientsDocument> findByDocumentGroupId(UUID documentGroupId);
}