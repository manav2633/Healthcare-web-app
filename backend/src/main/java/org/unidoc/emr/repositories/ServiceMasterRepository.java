package org.unidoc.emr.repositories;

import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import java.util.List;
import java.util.Map;
import org.springframework.data.jpa.repository.JpaRepository;
import org.unidoc.emr.models.ServiceMaster;

@Repository
public interface ServiceMasterRepository extends JpaRepository<ServiceMaster, Long> {

    @Query(nativeQuery = true, value = """
        SELECT 
            id,
            name,
            mrp,
            code,
            service_type_id AS "serviceTypeId",
            tenant_id AS "tenantId",
            branch_id AS "branchId"
        FROM service_master
        WHERE (:id IS NULL OR id = :id)
          AND (:tenantId IS NULL OR tenant_id = :tenantId)
          AND (:serviceTypeId IS NULL OR service_type_id = :serviceTypeId)
          AND (:search IS NULL OR LOWER(name) LIKE LOWER(CONCAT('%', :search, '%')))
        ORDER BY name
        LIMIT 50
        """)
    List<Map<String, Object>> findByKeywordsOrId(
        @Param("search") String search,
        @Param("id") Long id,
        @Param("tenantId") Long tenantId,
        @Param("serviceTypeId") Long serviceTypeId
    );
}