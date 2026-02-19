package org.unidoc.emr.repositories;

import org.springframework.data.jpa.repository.JpaRepository;
import org.unidoc.emr.models.PatientInsuranceDetails;
import java.util.List;

public interface PatientInsuranceDetailsRepository extends JpaRepository<PatientInsuranceDetails, Long> {
    List<PatientInsuranceDetails> findByPatientIdAndIsActiveTrue(Long patientId);
    List<PatientInsuranceDetails> findByPatientId(Long patientId);
}