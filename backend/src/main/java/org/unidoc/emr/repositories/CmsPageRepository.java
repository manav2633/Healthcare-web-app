package org.unidoc.emr.repositories;

import java.util.Map;
import java.util.Optional;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.unidoc.emr.models.CmsPage;

public interface CmsPageRepository extends JpaRepository<CmsPage, Long> {

  @Query(value = """
      SELECT
        p.id,
        p.name,
        p.code,
        p.description,
        p.is_active as isActive,
        p.platform_type as platformType,
        CASE WHEN p.platform_type = 1 THEN 'Web'
             WHEN p.platform_type = 2 THEN 'Mobile'
             WHEN p.platform_type = 3 THEN 'Both'
             ELSE 'Unknown'
        END as platformTypeView,
        p.created_at as createdAt,
        p.updated_at as updatedAt
      FROM cms_pages p
      WHERE (:search IS NULL OR
        LOWER(p.name) LIKE LOWER(CONCAT('%', :search, '%')) OR
        LOWER(p.code) LIKE LOWER(CONCAT('%', :search, '%')) OR
        LOWER(p.description) LIKE LOWER(CONCAT('%', :search, '%')))
      AND (:code IS NULL OR LOWER(p.code) LIKE LOWER(CONCAT('%', :code, '%')))
      AND (:platformType IS NULL OR p.platform_type = CAST(:platformType AS INTEGER))
      AND (:isActive IS NULL OR p.is_active = :isActive)
      ORDER BY p.updated_at DESC
      """, countQuery = """
      SELECT COUNT(*)
      FROM cms_pages p
      WHERE (:search IS NULL OR
        LOWER(p.name) LIKE LOWER(CONCAT('%', :search, '%')) OR
        LOWER(p.code) LIKE LOWER(CONCAT('%', :search, '%')) OR
        LOWER(p.description) LIKE LOWER(CONCAT('%', :search, '%')))
      AND (:code IS NULL OR LOWER(p.code) LIKE LOWER(CONCAT('%', :code, '%')))
      AND (:platformType IS NULL OR p.platform_type = CAST(:platformType AS INTEGER))
      AND (:isActive IS NULL OR p.is_active = :isActive)
      """, nativeQuery = true)
  Page<Map<String, Object>> getCmsPagesReport(
      @Param("search") String search,
      @Param("code") String code,
      @Param("platformType") String platformType,
      @Param("isActive") Boolean isActive,
      Pageable pageable);

  Optional<CmsPage> findByCodeIgnoreCase(String code);

}
