package org.unidoc.emr.repositories;

import java.util.List;
import java.util.Map;

import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import org.unidoc.emr.models.Tenant;

@Repository
public interface TenantRepository extends JpaRepository<Tenant, Long> {

       @Query(nativeQuery = true, value = """
                     SELECT t.id,
                            t.name,
                            t.registration_number AS "registrationNumber"
                     FROM tenants t
                     WHERE (:id IS NULL OR t.id = :id)
                       AND (:search IS NULL OR
                            LOWER(t.name) LIKE LOWER(CONCAT('%', :search, '%')) OR
                            LOWER(t.registration_number) LIKE LOWER(CONCAT('%', :search, '%')))
                     ORDER BY t.name
                     LIMIT 50
                     """)
       List<Map<String, Object>> findByKeywordsOrId(
                     @Param("search") String search,
                     @Param("id") Long id);

       @Query(nativeQuery = true, value = """
                     SELECT
                         t.id,
                         t.name,
                         t.registration_number as "registrationNumber"
                     FROM tenants t
                     WHERE (:search IS NULL OR
                            LOWER(CONCAT(t.name, ' ', COALESCE(t.registration_number, '')))
                            LIKE LOWER(CONCAT('%', :search, '%')))
                     ORDER BY t.name
                     """)
       List<Map<String, Object>> getTenantReportData(String search, Pageable pageable);

       @Query(nativeQuery = true, value = """
                     SELECT COUNT(*)
                     FROM tenants t
                     WHERE (:search IS NULL OR
                            LOWER(CONCAT(t.name, ' ', COALESCE(t.registration_number, '')))
                            LIKE LOWER(CONCAT('%', :search, '%')))
                     """)
       Long getTenantReportCount(String search);
}