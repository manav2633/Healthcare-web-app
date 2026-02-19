package org.unidoc.emr.repositories;

import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.unidoc.emr.models.PatientVaccinationSummary;

public interface PatientVaccinationSummaryRepository extends JpaRepository<PatientVaccinationSummary, Long> {

    @Query("SELECT pvs FROM PatientVaccinationSummary pvs WHERE pvs.patientId = :patientId")
    Optional<PatientVaccinationSummary> findByPatientId(@Param("patientId") Long patientId);
}