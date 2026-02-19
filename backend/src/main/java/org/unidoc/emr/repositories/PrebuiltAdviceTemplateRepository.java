package org.unidoc.emr.repositories;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import org.unidoc.emr.models.PrebuiltAdviceTemplate;

@Repository
public interface PrebuiltAdviceTemplateRepository extends JpaRepository<PrebuiltAdviceTemplate, Long> {
    
    List<PrebuiltAdviceTemplate> findByIsActiveTrue();
    
    @Query(value = """
        SELECT 
            t.id,
            t.template_name as "templateName",
            t.description,
            t.category,
            COUNT(i.id) as "itemCount",
            t.created_at as "createdAt"
        FROM prebuilt_advice_templates t
        LEFT JOIN prebuilt_advice_template_items i ON t.id = i.template_id
        WHERE (:search IS NULL OR :search = '' OR 
             LOWER(t.template_name) LIKE LOWER(CONCAT('%', :search, '%')) OR
             LOWER(t.description) LIKE LOWER(CONCAT('%', :search, '%')) OR
             LOWER(t.category) LIKE LOWER(CONCAT('%', :search, '%')))
        AND (:category IS NULL OR :category = '' OR t.category = :category)
        GROUP BY t.id, t.template_name, t.description, t.category, t.created_at
        ORDER BY t.category, t.template_name
        LIMIT :limit OFFSET :offset
        """, nativeQuery = true)
    List<java.util.Map<String, Object>> getPrebuiltAdviceReport(
        @Param("search") String search,
        @Param("category") String category,
        @Param("limit") int limit,
        @Param("offset") int offset
    );
    
    @Query(value = """
        SELECT COUNT(DISTINCT t.id)
        FROM prebuilt_advice_templates t
        WHERE (:search IS NULL OR :search = '' OR 
             LOWER(t.template_name) LIKE LOWER(CONCAT('%', :search, '%')) OR
             LOWER(t.description) LIKE LOWER(CONCAT('%', :search, '%')) OR
             LOWER(t.category) LIKE LOWER(CONCAT('%', :search, '%')))
        AND (:category IS NULL OR :category = '' OR t.category = :category)
        """, nativeQuery = true)
    Long getPrebuiltAdviceReportCount(
        @Param("search") String search,
        @Param("category") String category
    );

    @Query("SELECT t FROM PrebuiltAdviceTemplate t LEFT JOIN FETCH t.items WHERE t.id = :id")
    PrebuiltAdviceTemplate findByIdWithItems(@Param("id") Long id);
}
