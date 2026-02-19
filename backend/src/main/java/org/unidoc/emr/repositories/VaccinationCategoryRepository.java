package org.unidoc.emr.repositories;

import java.util.Map;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.unidoc.emr.models.VaccinationCategory;

public interface VaccinationCategoryRepository extends JpaRepository<VaccinationCategory, Long> {

    @Query(value = """
        SELECT
            vc.id,
            vc.category_code as categoryCode,
            vc.category_name as categoryName,
            vc.min_age_months as minAgeMonths,
            vc.max_age_months as maxAgeMonths,
            vc.sort_order as sortOrder,
            vc.is_active as isActive,
            vc.created_at as createdAt,
            vc.updated_at as updatedAt
        FROM vaccination_category vc
        WHERE (:search IS NULL OR
            LOWER(vc.category_code) LIKE LOWER(CONCAT('%', :search, '%')) OR
            LOWER(vc.category_name) LIKE LOWER(CONCAT('%', :search, '%')))
        AND (:isActive IS NULL OR vc.is_active = :isActive)
        ORDER BY vc.sort_order ASC, vc.updated_at DESC
        """, countQuery = """
        SELECT COUNT(*)
        FROM vaccination_category vc
        WHERE (:search IS NULL OR
            LOWER(vc.category_code) LIKE LOWER(CONCAT('%', :search, '%')) OR
            LOWER(vc.category_name) LIKE LOWER(CONCAT('%', :search, '%')))
        AND (:isActive IS NULL OR vc.is_active = :isActive)
        """, nativeQuery = true)
    Page<Map<String, Object>> getVaccinationCategoryReport(
        @Param("search") String search,
        @Param("isActive") Boolean isActive,
        Pageable pageable
    );
}