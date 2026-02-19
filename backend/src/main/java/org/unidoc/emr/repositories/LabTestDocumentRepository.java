package org.unidoc.emr.repositories;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import org.unidoc.emr.models.LabTestDocument;

import java.util.List;

@Repository
public interface LabTestDocumentRepository extends JpaRepository<LabTestDocument, Integer> {

    List<LabTestDocument> findByPatientIdAndIsDeletedFalse(Long patientId);

    List<LabTestDocument> findByIdInAndIsDeletedFalse(List<Integer> ids);

    List<LabTestDocument> findByIdIn(List<Integer> ids);
    List<LabTestDocument> findByLabTestIdAndIsDeletedFalse(Long labTestId);

}