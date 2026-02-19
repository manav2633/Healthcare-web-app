package org.unidoc.emr.repositories;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import org.unidoc.emr.models.VitalsMaster;

import java.util.List;
import java.util.Map;

@Repository
public interface VitalsMasterRepository extends JpaRepository<VitalsMaster, Long> {

    @Query("SELECT v FROM VitalsMaster v WHERE v.isActive = true ORDER BY v.displayOrder ASC")
    List<VitalsMaster> findAllActive();

    @Query("SELECT v FROM VitalsMaster v WHERE v.isDefaultEnabled = true AND v.isActive = true ORDER BY v.displayOrder ASC")
    List<VitalsMaster> findDefaultEnabled();

    @Query(value = """
        SELECT 
            v.id as id,
            v.name as name,
            v.display_name as "displayName",
            v.is_default_enabled as "isDefaultEnabled",
            v.display_order as "displayOrder",
            v.is_active as "isActive"
        FROM vitals_master v
        WHERE v.is_active = true
        AND (:search IS NULL OR v.name ILIKE :search OR v.display_name ILIKE :search)
        ORDER BY v.display_order ASC
    """, nativeQuery = true)
    Page<Map<String, Object>> getVitalsMasterReport(@Param("search") String search, Pageable pageable);
}
