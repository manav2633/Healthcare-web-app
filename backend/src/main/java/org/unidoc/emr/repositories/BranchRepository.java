package org.unidoc.emr.repositories;

import java.util.List;
import java.util.Map;

import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import org.unidoc.emr.models.Branch;

@Repository
public interface BranchRepository extends JpaRepository<Branch, Long> {

       // With tenant
       @Query(nativeQuery = true, value = """
                     SELECT b.id, b.name, b.code, b.tenant_id AS "tenantId",
                            t.name AS "tenantName"
                     FROM branches b
                     LEFT JOIN tenants t ON b.tenant_id = t.id
                     WHERE (:id IS NULL OR b.id = :id)
                       AND b.tenant_id = :tenantId
                       AND (:search IS NULL OR
                            LOWER(b.name) LIKE LOWER(CONCAT('%', :search, '%')) OR
                            LOWER(b.code) LIKE LOWER(CONCAT('%', :search, '%')))
                     ORDER BY b.name
                     LIMIT 50
                     """)
       List<Map<String, Object>> findByKeywordsOrIdAndTenant(
                     @Param("search") String search,
                     @Param("id") Long id,
                     @Param("tenantId") Long tenantId);

       // Without tenant (global)
       @Query(nativeQuery = true, value = """
                     SELECT b.id, b.name, b.code, b.tenant_id AS "tenantId",
                            t.name AS "tenantName"
                     FROM branches b
                     LEFT JOIN tenants t ON b.tenant_id = t.id
                     WHERE (:id IS NULL OR b.id = :id)
                       AND (:search IS NULL OR
                            LOWER(b.name) LIKE LOWER(CONCAT('%', :search, '%')) OR
                            LOWER(b.code) LIKE LOWER(CONCAT('%', :search, '%')))
                     ORDER BY b.name
                     LIMIT 50
                     """)
       List<Map<String, Object>> findByKeywordsOrIdAll(
                     @Param("search") String search,
                     @Param("id") Long id);

       @Query(nativeQuery = true, value = """
                     SELECT b.id, b.name, b.code, b.tenant_id as tenantId,
                            t.name as tenantName
                     FROM branches b
                     LEFT JOIN tenants t ON b.tenant_id = t.id
                     WHERE (:keywords IS NULL OR
                            LOWER(b.name) LIKE LOWER(CONCAT('%', :keywords, '%')) OR
                            LOWER(b.code) LIKE LOWER(CONCAT('%', :keywords, '%')))
                     ORDER BY b.name
                     """)
       List<Map<String, Object>> findByKeywords(String keywords);

       @Query(nativeQuery = true, value = """
                     SELECT
                         b.id,
                         b.name,
                         b.code,
                         b.tenant_id as "tenantId",
                         t.name as "tenantName"
                     FROM branches b
                     LEFT JOIN tenants t ON b.tenant_id = t.id
                     WHERE (:search IS NULL OR
                            LOWER(CONCAT(b.name, ' ', COALESCE(b.code, ''), ' ', COALESCE(t.name, '')))
                            LIKE LOWER(CONCAT('%', :search, '%')))
                     AND (:tenantId IS NULL OR b.tenant_id = :tenantId)
                     ORDER BY b.name
                     """)
       List<Map<String, Object>> getBranchReportData(String search, Long tenantId, Pageable pageable);

       @Query(nativeQuery = true, value = """
                     SELECT COUNT(*)
                     FROM branches b
                     LEFT JOIN tenants t ON b.tenant_id = t.id
                     WHERE (:search IS NULL OR
                            LOWER(CONCAT(b.name, ' ', COALESCE(b.code, ''), ' ', COALESCE(t.name, '')))
                            LIKE LOWER(CONCAT('%', :search, '%')))
                     AND (:tenantId IS NULL OR b.tenant_id = :tenantId)
                     """)
       Long getBranchReportCount(String search, Long tenantId);
}
