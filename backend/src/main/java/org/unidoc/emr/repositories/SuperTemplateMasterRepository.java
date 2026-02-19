package org.unidoc.emr.repositories;

import java.util.Map;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.unidoc.emr.models.SuperTemplateMaster;
import java.util.List;
import java.util.Optional;

public interface SuperTemplateMasterRepository extends JpaRepository<SuperTemplateMaster, Long> {
    @Query(nativeQuery = true, value = """
            SELECT
            	stm.id,
            	stm.name,
            	stm.description,
            	COUNT(stmapping.id) as template_count
            FROM
            	super_template_master stm
            LEFT JOIN
            	super_template_mapping stmapping ON stm.id = stmapping.super_template_id
            WHERE
                (:search IS NULL OR :search = '' OR
                 stm.name ILIKE CONCAT('%', :search, '%') OR
                 stm.description ILIKE CONCAT('%', :search, '%'))
                AND (:userId IS NULL OR stm.user_id = :userId)
            GROUP BY
            	stm.id, stm.name, stm.description
            ORDER BY
            	stm.id DESC
                                    """)
    Page<Map<String, Object>> getSuperTemplatesReport(String search, Long userId, Pageable pageable);

    List<SuperTemplateMaster> findByUserId(Long userId);

    @Query("SELECT s FROM SuperTemplateMaster s WHERE s.id = :id AND (s.userId = :userId OR s.userId IS NULL)")
    Optional<SuperTemplateMaster> findByIdForUser(Long id, Long userId);

    Optional<SuperTemplateMaster> findByIdAndUserId(Long id, Long userId);
}
