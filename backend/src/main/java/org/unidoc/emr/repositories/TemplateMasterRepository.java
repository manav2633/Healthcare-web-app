package org.unidoc.emr.repositories;

import java.util.List;
import java.util.Map;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.unidoc.emr.models.TemplateMaster;

public interface TemplateMasterRepository extends JpaRepository<TemplateMaster, Long> {

    @Query(nativeQuery = true, value = """
            SELECT
            	*
            FROM
            	TEMPLATE_MASTER TM
            WHERE
            	(:type IS NULL OR TYPE =:type) AND
                (:userId IS NULL OR user_id = :userId) AND
                (:search IS NULL OR CONCAT(TM) ILIKE :search)
            ORDER BY
            	ID DESC
                                    """)
    Page<Map<String, Object>> getTemplatesReport(String search, String type, Long userId, Pageable pageable);

    @Query(nativeQuery = true, value = """
            SELECT
            	*
            FROM
            	TEMPLATE_MASTER TM
            WHERE
                (:userId IS NULL OR user_id = :userId)
            ORDER BY
            	ID DESC
                                    """)
    List<Map<String, Object>> getUsersTemplates(Long userId);

    List<TemplateMaster> findByType(String type);

    List<TemplateMaster> findByTypeAndUserId(String type, Long userId);

    List<TemplateMaster> findByUserId(Long userId);

    @Query(value = """
            SELECT id, name, code
            FROM investigations
            WHERE lower(name) LIKE lower(concat('%', :search, '%'))
               OR lower(code) LIKE lower(concat('%', :search, '%'))
            ORDER BY
              -- 1. Highest Priority: Exact match
              CASE WHEN lower(name) = lower(:search) THEN 0
              -- 2. Second Priority: Starts with the search term
                   WHEN lower(name) LIKE lower(concat(:search, '%')) THEN 1
              -- 3. Lowest Priority: Contains the search term anywhere else
                   ELSE 2
              END,
              -- Secondary sort by name length (shorter names often feel more relevant)
              length(name) ASC,
              -- Final alphabetical sort
              name ASC
            LIMIT :limit
            """, nativeQuery = true)
    List<Map<String, Object>> searchInvestigationsWithRanking(
            @Param("search") String search,
            @Param("limit") Integer limit);
}
