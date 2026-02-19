package org.unidoc.emr.repositories;

import java.util.List;
import java.util.Map;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.unidoc.emr.models.Ward;

public interface WardRepository extends JpaRepository<Ward, Long> {
    @Query("SELECT w FROM Ward w WHERE w.isActive = true AND " +
            "(LOWER(w.name) LIKE LOWER(CONCAT('%', :keyword, '%')) OR " +
            "LOWER(w.wardType) LIKE LOWER(CONCAT('%', :keyword, '%')))")
    List<Ward> findActiveByKeyword(String keyword);

    @Query(value = """
            SELECT w.id, w.name, w.ward_type as wardType, w.floor, w.department, w.is_active as isActive
            FROM wards w
            WHERE (:search IS NULL OR
                LOWER(w.name) LIKE LOWER(CONCAT('%', :search, '%')) OR
                LOWER(w.ward_type) LIKE LOWER(CONCAT('%', :search, '%')) OR
                LOWER(w.floor) LIKE LOWER(CONCAT('%', :search, '%')) OR
                LOWER(w.department) LIKE LOWER(CONCAT('%', :search, '%')))
            AND (:branchId IS NULL OR w.branch_id = :branchId)
            """, countQuery = """
            SELECT COUNT(*)
            FROM wards w
            WHERE (:search IS NULL OR
                LOWER(w.name) LIKE LOWER(CONCAT('%', :search, '%')) OR
                LOWER(w.ward_type) LIKE LOWER(CONCAT('%', :search, '%')) OR
                LOWER(w.floor) LIKE LOWER(CONCAT('%', :search, '%')) OR
                LOWER(w.department) LIKE LOWER(CONCAT('%', :search, '%')))
            AND (:branchId IS NULL OR w.branch_id = :branchId)
            """, nativeQuery = true)
    Page<Map<String, Object>> getWardsReport(@Param("search") String search, @Param("branchId") Long branchId,
            Pageable pageable);
}