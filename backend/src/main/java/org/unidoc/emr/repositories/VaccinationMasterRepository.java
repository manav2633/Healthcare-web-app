package org.unidoc.emr.repositories;

import java.util.Map;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.unidoc.emr.models.VaccinationMaster;

public interface VaccinationMasterRepository extends JpaRepository<VaccinationMaster, Long> {

    @Query(value = """
        SELECT
            vm.id,
            vm.category_id as categoryId,
            vc.category_name as categoryName,
            vm.vaccine_name as vaccineName,
            vm.gender,
            vm.default_total_doses as defaultTotalDoses,
            vm.dose_gap_days as doseGapDays,
            vm.schedule_year as scheduleYear,
            vm.is_mandatory as isMandatory,
            vm.is_active as isActive,
            vm.notes,
            vm.created_at as createdAt,
            vm.updated_at as updatedAt
        FROM vaccination_master vm
        LEFT JOIN vaccination_category vc ON vm.category_id = vc.id
        WHERE (:search IS NULL OR
            LOWER(vm.vaccine_name) LIKE LOWER(CONCAT('%', :search, '%')) OR
            LOWER(vc.category_name) LIKE LOWER(CONCAT('%', :search, '%')))
        AND (:categoryId IS NULL OR vm.category_id = CAST(:categoryId AS BIGINT))
        AND (:gender IS NULL OR vm.gender = :gender)
        AND (:patientAgeMonths IS NULL OR 
            (vc.min_age_months <= :patientAgeMonths AND vc.max_age_months >= :patientAgeMonths))
        AND (:isMandatory IS NULL OR vm.is_mandatory = :isMandatory)
        AND (:isActive IS NULL OR vm.is_active = :isActive)
        ORDER BY vc.sort_order ASC, vm.vaccine_name ASC, vm.updated_at DESC
        """, countQuery = """
        SELECT COUNT(*)
        FROM vaccination_master vm
        LEFT JOIN vaccination_category vc ON vm.category_id = vc.id
        WHERE (:search IS NULL OR
            LOWER(vm.vaccine_name) LIKE LOWER(CONCAT('%', :search, '%')) OR
            LOWER(vc.category_name) LIKE LOWER(CONCAT('%', :search, '%')))
        AND (:categoryId IS NULL OR vm.category_id = CAST(:categoryId AS BIGINT))
        AND (:gender IS NULL OR vm.gender = :gender)
        AND (:patientAgeMonths IS NULL OR 
            (vc.min_age_months <= :patientAgeMonths AND vc.max_age_months >= :patientAgeMonths))
        AND (:isMandatory IS NULL OR vm.is_mandatory = :isMandatory)
        AND (:isActive IS NULL OR vm.is_active = :isActive)
        """, nativeQuery = true)
    Page<Map<String, Object>> getVaccinationMasterReport(
        @Param("search") String search,
        @Param("categoryId") String categoryId,
        @Param("gender") String gender,
        @Param("patientAgeMonths") Integer patientAgeMonths,
        @Param("isMandatory") Boolean isMandatory,
        @Param("isActive") Boolean isActive,
        Pageable pageable
    );
}