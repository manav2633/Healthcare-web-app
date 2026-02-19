package org.unidoc.emr.repositories;

import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.stream.Collectors;

import javax.swing.Spring;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import org.unidoc.emr.models.Medicine;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

@Repository
public interface MedicineRepository extends JpaRepository<Medicine, Long> {

    // Existing methods...
    @Query(nativeQuery = true, value = "SELECT m.* FROM medicines m WHERE (m.is_discontinued IS NULL OR m.is_discontinued = false) AND LOWER(m.medicine_name) LIKE LOWER(CONCAT('%', :keyword, '%')) limit 10")
    List<Medicine> findByKeyword(String keyword);

    @Query(value = """
            SELECT
                m.medicine_id AS medicineId,
                m.medicine_name AS medicineName,
                m.form,
                m.is_discontinued AS isDiscontinued,
                m.manufacturer_name AS manufacturerName,
                m.type,
                m.pack_size_label AS packSizeLabel,
                m.short_composition1 AS shortComposition1,
                m.short_composition2 AS shortComposition2,
                m.comparison_medicine_name AS comparisonMedicineName
            FROM medicines m
            WHERE (:search IS NULL OR :search = '' OR
                LOWER(m.medicine_name) LIKE LOWER(CONCAT('%', :search, '%')) OR
                LOWER(m.form) LIKE LOWER(CONCAT('%', :search, '%')) OR
                LOWER(m.manufacturer_name) LIKE LOWER(CONCAT('%', :search, '%')) OR
                LOWER(m.type) LIKE LOWER(CONCAT('%', :search, '%')) OR
                LOWER(m.short_composition1) LIKE LOWER(CONCAT('%', :search, '%')) OR
                LOWER(m.short_composition2) LIKE LOWER(CONCAT('%', :search, '%')))
            """, countQuery = """
            SELECT COUNT(*)
            FROM medicines m
            WHERE (:search IS NULL OR :search = '' OR
                LOWER(m.medicine_name) LIKE LOWER(CONCAT('%', :search, '%')) OR
                LOWER(m.form) LIKE LOWER(CONCAT('%', :search, '%')) OR
                LOWER(m.manufacturer_name) LIKE LOWER(CONCAT('%', :search, '%')) OR
                LOWER(m.type) LIKE LOWER(CONCAT('%', :search, '%')) OR
                LOWER(m.short_composition1) LIKE LOWER(CONCAT('%', :search, '%')) OR
                LOWER(m.short_composition2) LIKE LOWER(CONCAT('%', :search, '%')))
            """, nativeQuery = true)
    Page<Map<String, Object>> getMedicinesReport(@Param("search") String search, Pageable pageable);

    // 180ms
    // @Query(value = """
    // WITH q AS (
    // SELECT
    // lower(trim(:search)) AS term,
    // length(trim(:search)) AS term_len,
    // CASE WHEN :search LIKE '% ' THEN true ELSE false END AS has_trailing_space
    // )
    // SELECT
    // mv.id AS variant_id,
    // mv.medicine_id,
    // mv.variant_search_key,
    // mv.form_id,
    // mv.strength_id,
    // mv.group_composition_name
    // FROM medicine_variant mv
    // CROSS JOIN q
    // WHERE mv.is_delete = 0
    // AND (
    // -- Exact match (highest priority)
    // lower(mv.variant_search_key) = q.term
    // OR
    // -- "dolo " with space - matches "dolo 650", "dolo plus", etc.
    // (q.has_trailing_space = true
    // AND lower(mv.variant_search_key) LIKE q.term || ' %')
    // OR
    // -- "dolo" without space - matches "dolo", "dolo650", "dolopar"
    // (q.has_trailing_space = false
    // AND lower(mv.variant_search_key) LIKE q.term || '%')
    // OR
    // -- Contains match (only if no trailing space and term >= 3 chars)
    // (q.has_trailing_space = false
    // AND q.term_len >= 3
    // AND lower(mv.variant_search_key) LIKE '%' || q.term || '%')
    // OR
    // -- Composition search (only for longer terms)
    // (q.term_len >= 5
    // AND mv.group_composition_name IS NOT NULL
    // AND lower(mv.group_composition_name) LIKE '%' || q.term || '%')
    // )
    // ORDER BY
    // CASE
    // -- Exact match
    // WHEN lower(mv.variant_search_key) = q.term THEN 0
    // -- "dolo " matches "dolo 650" first
    // WHEN q.has_trailing_space = true
    // AND lower(mv.variant_search_key) LIKE q.term || ' %' THEN 1
    // -- "dolo" starts with match
    // WHEN lower(mv.variant_search_key) LIKE q.term || '%' THEN 2
    // -- Contains match
    // WHEN lower(mv.variant_search_key) LIKE '%' || q.term || '%' THEN 3
    // -- Composition match
    // ELSE 4
    // END,
    // mv.rank_order ASC
    // LIMIT COALESCE(:limit, 10)
    // """, nativeQuery = true)
    // List<Map<String, Object>> searchMedicinesWithAllVariants(
    // @Param("search") String search,
    // @Param("limit") Integer limit);

    // SELECT
    // mv.id AS variant_id,
    // mv.medicine_id,
    // mv.variant_search_key,
    // mv.form_id,
    // mv.strength_id,
    // mv.group_composition_name
    // FROM ranked_medicines rm
    // JOIN medicine_variant mv ON mv.medicine_id = rm.medicine_id
    // AND mv.is_delete = 0
    // ORDER BY
    // rm.medicine_rank,
    // CASE
    // WHEN mv.id = rm.preferred_variant_id THEN 0
    // WHEN mv.form_id = rm.preferred_form_id THEN 1
    // ELSE 2
    // END,
    // mv.rank_order ASC,
    // mv.id DESC
    // LIMIT COALESCE(:limit, 10)
    // """, nativeQuery = true)
    @Query(value = """
            WITH q AS (
              SELECT
                lower(trim(:search)) AS s,
                replace(replace(replace(lower(trim(:search)), ' ', '%'), '(', '%'), ')', '%') AS s_wildcard
            ),

            ranked_variants AS (
              SELECT
                mv.id AS variant_id,
                mv.medicine_id,
                mv.variant_search_key,
                mv.form_id,
                mv.strength_id,
                mv.group_composition_name,
                mm.preferred_variant_id,
                mm.preferred_form_id,
                mv.rank_order,

                -- Individual variant exact match
                CASE
                  WHEN mv.id = :variantId THEN 0
                  WHEN lower(mv.variant_search_key) = q.s THEN 0
                  ELSE 1
                END AS exact_rank,

                -- Individual variant ranking
                CASE
                  WHEN mv.id = :variantId THEN 0
                  WHEN lower(mv.variant_search_key) = q.s THEN 0
                  WHEN lower(mv.variant_search_key) LIKE q.s || '%' THEN 1
                  WHEN lower(mv.variant_search_key) LIKE q.s_wildcard || '%' THEN 2
                  ELSE 3
                END AS v_rank,

                -- Medicine level ranking
                CASE
                  WHEN mv.id = :variantId THEN 0
                  WHEN lower(mm.canonical_name) = q.s THEN 0
                  WHEN q.s LIKE lower(mm.canonical_name) || ' %' THEN 1
                  WHEN lower(mm.canonical_name) LIKE q.s || '%' THEN 2
                  ELSE 3
                END AS m_rank
              FROM medicine_master mm
              JOIN medicine_variant mv ON mm.id = mv.medicine_id, q
              WHERE mm.is_delete = 0 AND mv.is_delete = 0
              AND (
                mv.id = :variantId -- Priority check for Variant ID
                OR (
                  :variantId IS NULL AND (
                    lower(mv.variant_search_key) LIKE q.s_wildcard || '%'
                    OR lower(mv.group_composition_name) LIKE q.s_wildcard || '%'
                  )
                )
              )
            ),

            top_medicines AS (
              SELECT DISTINCT medicine_id
              FROM ranked_variants
              ORDER BY medicine_id
              LIMIT 50
            )

            SELECT rv.variant_id, rv.medicine_id, rv.variant_search_key,
                   rv.form_id, rv.strength_id, rv.group_composition_name
            FROM ranked_variants rv
            WHERE rv.medicine_id IN (SELECT medicine_id FROM top_medicines)
            ORDER BY
              rv.exact_rank,
              rv.v_rank,
              rv.m_rank,
              CASE WHEN rv.variant_id = rv.preferred_variant_id THEN 0
                   WHEN rv.form_id = rv.preferred_form_id THEN 1 ELSE 2 END,
              rv.rank_order, rv.variant_id DESC
            LIMIT :limit
            """, nativeQuery = true)
    List<Map<String, Object>> searchMedicinesWithAllVariants(
            @Param("search") String search,
            @Param("limit") Integer limit,
            @Param("variantId") Long variantId);

    @Query(nativeQuery = true, value = "SELECT id FROM medicine_master WHERE id = :medicineId AND is_delete = 0")
    Optional<Long> findMedicineIdById(@Param("medicineId") Long medicineId);

    // NEW METHODS FOR FORM, STRENGTH, COMPOSITION
    @Query(nativeQuery = true, value = """
                SELECT id, name, display_name, code
                FROM form_master
                WHERE is_delete = 0
                    AND (:search IS NULL OR :search = '' OR
                         LOWER(name) LIKE LOWER(CONCAT('%', :search, '%')) OR
                         LOWER(display_name) LIKE LOWER(CONCAT('%', :search, '%')))
                ORDER BY name ASC
                LIMIT COALESCE(:limit, 50)
            """)
    List<Map<String, Object>> getForms(@Param("search") String search, @Param("limit") Integer limit);

    @Query(nativeQuery = true, value = """
                INSERT INTO form_master (name, display_name, code, created_at, updated_at)
                VALUES (:name, :displayName, :code, NOW(), NOW())
                RETURNING id
            """)
    Long createForm(@Param("name") String name, @Param("displayName") String displayName, @Param("code") String code);

    @Query(nativeQuery = true, value = """
                SELECT id, name, unit, display_name, code
                FROM strength_master
                WHERE is_delete = 0
                    AND (:search IS NULL OR :search = '' OR
                         LOWER(name) LIKE LOWER(CONCAT('%', :search, '%')) OR
                         LOWER(unit) LIKE LOWER(CONCAT('%', :search, '%')) OR
                         LOWER(display_name) LIKE LOWER(CONCAT('%', :search, '%')))
                ORDER BY name ASC
                LIMIT COALESCE(:limit, 50)
            """)
    List<Map<String, Object>> getStrengths(@Param("search") String search, @Param("limit") Integer limit);

    @Query(nativeQuery = true, value = """
                INSERT INTO strength_master (name, unit, display_name, code, created_at, updated_at)
                VALUES (:name, :unit, :displayName, :code, NOW(), NOW())
                RETURNING id
            """)
    Long createStrength(@Param("name") String name, @Param("unit") String unit,
            @Param("displayName") String displayName,
            @Param("code") String code);

    @Query(nativeQuery = true, value = """
                INSERT INTO master_composition (composition_name, composition_value, created_at, updated_at)
                VALUES (:compositionName, :compositionValue, NOW(), NOW())
                RETURNING id
            """)
    Long createComposition(@Param("compositionName") String compositionName,
            @Param("compositionValue") String compositionValue);

    // SAVE VARIANT ONLY (when medicine exists)
    @Query(nativeQuery = true, value = """
            WITH composition_array AS (
                SELECT CASE
                    WHEN :compositionIds IS NULL OR :compositionIds = '' THEN ARRAY[]::bigint[]
                    ELSE string_to_array(:compositionIds, ',')::bigint[]
                END AS comp_ids
            ),
            new_variant AS (
                INSERT INTO medicine_variant (
                    medicine_id, form_id, strength_id, pack_size, default_mrp,
                    variant_search_key, rank_order, owner_tenant_id, created_at, updated_at
                )
                VALUES (
                    :medicineId, :formId, :strengthId, :packSize, :defaultMrp,
                    COALESCE(:variantSearchKey, ''), COALESCE(:rankOrder, 999),
                    :ownerTenantId, NOW(), NOW()
                )
                RETURNING id, medicine_id
            ),
            selected_compositions_with_value AS (
                SELECT
                    mc.id,
                    mc.composition_name,
                    mc.composition_value,
                    TRIM(
                        mc.composition_name ||
                        CASE WHEN mc.composition_value IS NOT NULL AND mc.composition_value != ''
                             THEN ' (' || mc.composition_value || ')'
                             ELSE ''
                        END
                    ) AS full_composition_name
                FROM master_composition mc
                CROSS JOIN composition_array ca
                WHERE mc.id = ANY(ca.comp_ids) AND mc.is_delete = 0
                ORDER BY full_composition_name
            ),
            desired_group_name AS (
                SELECT string_agg(full_composition_name, ' + ' ORDER BY full_composition_name) AS group_name
                FROM selected_compositions_with_value
            ),
            existing_group AS (
                SELECT gc.id
                FROM group_composition gc
                CROSS JOIN desired_group_name dgn
                WHERE gc.group_name = dgn.group_name
                LIMIT 1
            ),
            new_group AS (
                INSERT INTO group_composition (group_name, created_at, updated_at)
                SELECT dgn.group_name, NOW(), NOW()
                FROM desired_group_name dgn
                WHERE NOT EXISTS (SELECT 1 FROM existing_group)
                RETURNING id
            ),
            group_id_cte AS (
                SELECT id FROM existing_group
                UNION ALL
                SELECT id FROM new_group
            ),
            group_members AS (
                INSERT INTO group_composition_members (
                    group_composition_id, master_composition_id, member_order, created_at, updated_at
                )
                SELECT
                    gi.id,
                    scwv.id,
                    row_number() OVER (ORDER BY scwv.full_composition_name),
                    NOW(), NOW()
                FROM selected_compositions_with_value scwv
                CROSS JOIN group_id_cte gi
                WHERE NOT EXISTS (SELECT 1 FROM existing_group)
            ),
            medicine_group_link AS (
                INSERT INTO medicine_group_composition (
                    medicine_id, group_composition_id, is_primary, created_at, updated_at
                )
                SELECT DISTINCT
                    :medicineId,
                    gi.id,
                    true,
                    NOW(), NOW()
                FROM group_id_cte gi
                ON CONFLICT (medicine_id, group_composition_id) DO NOTHING
            ),
            composition_links AS (
                INSERT INTO medicine_composition_link (
                    medicine_variant_id, composition_id, ranking_order, created_at, updated_at
                )
                SELECT
                    nv.id,
                    scwv.id,
                    row_number() OVER (ORDER BY scwv.full_composition_name),
                    NOW(), NOW()
                FROM new_variant nv
                CROSS JOIN selected_compositions_with_value scwv
            )
            SELECT
                nv.id AS variant_id,
                COALESCE(gi.id, 0) AS group_composition_id
            FROM new_variant nv
            CROSS JOIN group_id_cte gi
            """)
    Map<String, Object> saveMedicineVariantComplete(
            @Param("medicineId") Long medicineId,
            @Param("formId") Long formId,
            @Param("strengthId") Long strengthId,
            @Param("compositionIds") String compositionIds,
            @Param("packSize") Integer packSize,
            @Param("defaultMrp") Double defaultMrp,
            @Param("variantSearchKey") String variantSearchKey,
            @Param("rankOrder") Integer rankOrder,
            @Param("ownerTenantId") Long ownerTenantId);

    @Query(nativeQuery = true, value = """
            WITH new_medicine AS (
                INSERT INTO medicine_master (canonical_name, generic_name, owner_tenant_id, created_at, updated_at)
                VALUES (:canonicalName, COALESCE(:genericName, ''), :ownerTenantId, NOW(), NOW())
                RETURNING id
            ),
            composition_array AS (
                SELECT CASE
                    WHEN :compositionIds IS NULL OR :compositionIds = '' THEN ARRAY[]::bigint[]
                    ELSE string_to_array(:compositionIds, ',')::bigint[]
                END AS comp_ids
            ),
            new_variant AS (
                INSERT INTO medicine_variant (
                    medicine_id, form_id, strength_id, pack_size, default_mrp,
                    variant_search_key, rank_order, owner_tenant_id, created_at, updated_at
                )
                SELECT nm.id, :formId, :strengthId, :packSize, :defaultMrp,
                       COALESCE(:variantSearchKey, ''), COALESCE(:rankOrder, 999),
                       :ownerTenantId, NOW(), NOW()
                FROM new_medicine nm
                RETURNING id, medicine_id
            ),
            selected_compositions_with_value AS (
                SELECT
                    mc.id,
                    mc.composition_name,
                    mc.composition_value,
                    TRIM(
                        mc.composition_name ||
                        CASE WHEN mc.composition_value IS NOT NULL AND mc.composition_value != ''
                             THEN ' (' || mc.composition_value || ')'
                             ELSE ''
                        END
                    ) AS full_composition_name
                FROM master_composition mc
                CROSS JOIN composition_array ca
                WHERE mc.id = ANY(ca.comp_ids) AND mc.is_delete = 0
                ORDER BY full_composition_name
            ),
            desired_group_name AS (
                SELECT string_agg(full_composition_name, ' + ' ORDER BY full_composition_name) AS group_name
                FROM selected_compositions_with_value
            ),
            existing_group AS (
                SELECT gc.id
                FROM group_composition gc
                CROSS JOIN desired_group_name dgn
                WHERE gc.group_name = dgn.group_name
                LIMIT 1
            ),
            new_group AS (
                INSERT INTO group_composition (group_name, created_at, updated_at)
                SELECT dgn.group_name, NOW(), NOW()
                FROM desired_group_name dgn
                WHERE NOT EXISTS (SELECT 1 FROM existing_group)
                RETURNING id
            ),
            group_id_cte AS (
                SELECT id FROM existing_group
                UNION ALL
                SELECT id FROM new_group
            ),
            group_members AS (
                INSERT INTO group_composition_members (
                    group_composition_id, master_composition_id, member_order, created_at, updated_at
                )
                SELECT
                    gi.id,
                    scwv.id,
                    row_number() OVER (ORDER BY scwv.full_composition_name),
                    NOW(), NOW()
                FROM selected_compositions_with_value scwv
                CROSS JOIN group_id_cte gi
                WHERE NOT EXISTS (SELECT 1 FROM existing_group)
            ),
            medicine_group_link AS (
                INSERT INTO medicine_group_composition (
                    medicine_id, group_composition_id, is_primary, created_at, updated_at
                )
                SELECT DISTINCT
                    nv.medicine_id,
                    gi.id,
                    true,
                    NOW(), NOW()
                FROM new_variant nv
                CROSS JOIN group_id_cte gi
                ON CONFLICT (medicine_id, group_composition_id) DO NOTHING
            ),
            composition_links AS (
                INSERT INTO medicine_composition_link (
                    medicine_variant_id, composition_id, ranking_order, created_at, updated_at
                )
                SELECT
                    nv.id,
                    scwv.id,
                    row_number() OVER (ORDER BY scwv.full_composition_name),
                    NOW(), NOW()
                FROM new_variant nv
                CROSS JOIN selected_compositions_with_value scwv
            )
            SELECT
                nv.medicine_id,
                nv.id AS variant_id,
                COALESCE(gi.id, 0) AS group_composition_id
            FROM new_variant nv
            CROSS JOIN group_id_cte gi
            """)
    Map<String, Object> saveMedicineAndVariantComplete(
            @Param("canonicalName") String canonicalName,
            @Param("genericName") String genericName,
            @Param("formId") Long formId,
            @Param("strengthId") Long strengthId,
            @Param("compositionIds") String compositionIds,
            @Param("packSize") Integer packSize,
            @Param("defaultMrp") Double defaultMrp,
            @Param("variantSearchKey") String variantSearchKey,
            @Param("rankOrder") Integer rankOrder,
            @Param("ownerTenantId") Long ownerTenantId);

    // NEW
    @Query(nativeQuery = true, value = """
                SELECT id, composition_name, composition_value
                FROM master_composition
                WHERE is_delete = 0
                    AND (:search IS NULL OR :search = '' OR
                         LOWER(REGEXP_REPLACE(composition_name || ' ' || COALESCE(composition_value, ''), '[^a-zA-Z0-9]', '', 'g'))
                         LIKE LOWER(REGEXP_REPLACE(:search, '[^a-zA-Z0-9]', '', 'g')) OR
                         LOWER(composition_name) LIKE LOWER(CONCAT('%', :search, '%')) OR
                         LOWER(composition_value) LIKE LOWER(CONCAT('%', :search, '%')) OR
                         LOWER(composition_name || ' ' || COALESCE(composition_value, '')) LIKE LOWER(CONCAT('%', :search, '%')))
                ORDER BY composition_name ASC
                LIMIT :limit OFFSET :offset
            """)
    List<Map<String, Object>> getCompositions(
            @Param("search") String search,
            @Param("limit") Integer limit,
            @Param("offset") Integer offset);

    @Query(nativeQuery = true, value = """
                WITH RECURSIVE input_data AS (
                    SELECT
                        unnest(string_to_array(:names, '||')) AS comp_name,
                        unnest(string_to_array(:values, '||')) AS comp_value,
                        generate_series(1, array_length(string_to_array(:names, '||'), 1)) AS idx
                ),
                upserted_compositions AS (
                    INSERT INTO master_composition (composition_name, composition_value, created_at, updated_at)
                    SELECT comp_name, COALESCE(comp_value, ''), NOW(), NOW()
                    FROM input_data
                    ON CONFLICT (composition_name, composition_value) DO UPDATE
                    SET updated_at = NOW()
                    RETURNING id, composition_name, composition_value
                ),
                final_compositions AS (
                    SELECT
                        id.idx,
                        COALESCE(uc.id, mc.id) AS composition_id,
                        id.comp_name,
                        COALESCE(id.comp_value, '') AS comp_value
                    FROM input_data id
                    LEFT JOIN upserted_compositions uc
                        ON id.comp_name = uc.composition_name
                        AND COALESCE(id.comp_value, '') = COALESCE(uc.composition_value, '')
                    LEFT JOIN master_composition mc
                        ON id.comp_name = mc.composition_name
                        AND COALESCE(id.comp_value, '') = COALESCE(mc.composition_value, '')
                        AND mc.is_delete = 0
                    WHERE COALESCE(uc.id, mc.id) IS NOT NULL
                    ORDER BY id.idx
                ),
                full_names AS (
                    SELECT
                        composition_id,
                        CASE
                            WHEN comp_value != '' THEN comp_name || ' (' || comp_value || ')'
                            ELSE comp_name
                        END AS full_name
                    FROM final_compositions
                ),
                group_name_calc AS (
                    SELECT string_agg(full_name, ' + ' ORDER BY full_name) AS grp_name
                    FROM full_names
                ),
                upserted_group AS (
                    INSERT INTO group_composition (group_name, created_at, updated_at)
                    SELECT grp_name, NOW(), NOW()
                    FROM group_name_calc
                    WHERE grp_name IS NOT NULL
                    ON CONFLICT (group_name) DO UPDATE
                    SET updated_at = NOW()
                    RETURNING id
                ),
                final_group_id AS (
                    SELECT COALESCE(
                        (SELECT id FROM upserted_group),
                        (SELECT gc.id FROM group_composition gc, group_name_calc gnc WHERE gc.group_name = gnc.grp_name LIMIT 1)
                    ) AS group_id
                ),
                insert_members AS (
                    INSERT INTO group_composition_members (group_composition_id, master_composition_id, member_order, created_at, updated_at)
                    SELECT
                        fgi.group_id,
                        fn.composition_id,
                        row_number() OVER (ORDER BY fn.full_name),
                        NOW(),
                        NOW()
                    FROM full_names fn
                    CROSS JOIN final_group_id fgi
                    WHERE fgi.group_id IS NOT NULL
                    ON CONFLICT (group_composition_id, master_composition_id) DO NOTHING
                )
                SELECT
                    string_agg(CAST(fc.composition_id AS text), ',' ORDER BY fc.idx) AS composition_ids,
                    (SELECT group_id FROM final_group_id) AS group_composition_id
                FROM final_compositions fc
            """)
    Map<String, Object> createCompositionsWithGroup(
            @Param("names") String names,
            @Param("values") String values);

    default Map<String, Object> createCompositionsWithGroup(List<Map<String, String>> compositions) {
        String names = compositions.stream()
                .map(c -> c.get("name"))
                .collect(Collectors.joining("||"));
        String values = compositions.stream()
                .map(c -> c.getOrDefault("value", ""))
                .collect(Collectors.joining("||"));

        return createCompositionsWithGroup(names, values);
    }

    @Query(nativeQuery = true, value = """
                WITH composition_array AS (
                    SELECT unnest(:compositionIds::bigint[]) AS comp_id
                ),
                matching_groups AS (
                    SELECT gcm.group_composition_id, COUNT(*) as match_count
                    FROM group_composition_members gcm
                    WHERE gcm.master_composition_id IN (SELECT comp_id FROM composition_array)
                        AND gcm.is_delete = 0
                    GROUP BY gcm.group_composition_id
                    HAVING COUNT(*) = (SELECT COUNT(*) FROM composition_array)
                ),
                final_group AS (
                    SELECT mg.group_composition_id
                    FROM matching_groups mg
                    JOIN group_composition_members gcm ON gcm.group_composition_id = mg.group_composition_id
                    WHERE gcm.is_delete = 0
                    GROUP BY mg.group_composition_id
                    HAVING COUNT(DISTINCT gcm.master_composition_id) = (SELECT COUNT(*) FROM composition_array)
                    LIMIT 1
                )
                SELECT group_composition_id FROM final_group
            """)
    Long findGroupCompositionByMembers(@Param("compositionIds") Long[] compositionIds);

    @Query(nativeQuery = true, value = """
                            WITH new_variant AS (
                                INSERT INTO medicine_variant (
                                    medicine_id, form_id, strength_id, pack_size, default_mrp,
                                    variant_search_key, rank_order, owner_tenant_id, created_at, updated_at
                                )
                                VALUES (
                                    :medicineId, :formId, :strengthId, :packSize, :defaultMrp,
                                    COALESCE(:variantSearchKey, ''), COALESCE(:rankOrder, 999),
                                    :ownerTenantId, NOW(), NOW()
                                )
                                RETURNING id, medicine_id, variant_search_key, form_id, strength_id
                            ),
                            selected_compositions_with_value AS (
                                SELECT
                                    mc.id,
                                    mc.composition_name,
                                    mc.composition_value,
                                    TRIM(
                                        mc.composition_name ||
                                        CASE WHEN mc.composition_value IS NOT NULL AND mc.composition_value != ''
                                             THEN ' (' || mc.composition_value || ')'
                                             ELSE ''
                                        END
                                    ) AS full_composition_name
                                FROM master_composition mc
                                WHERE (:compositionIds IS NULL OR cardinality(:compositionIds) = 0 OR mc.id = ANY(:compositionIds))
                                    AND mc.is_delete = 0
                                ORDER BY full_composition_name
                            ),
                            desired_group_name AS (
                                SELECT string_agg(full_composition_name, ' + ' ORDER BY full_composition_name) AS group_name
                                FROM selected_compositions_with_value
                            ),
                            existing_group AS (
                                SELECT gc.id
                                FROM group_composition gc
                                CROSS JOIN desired_group_name dgn
                                WHERE gc.group_name = dgn.group_name AND gc.is_delete = 0
                                LIMIT 1
                            ),
                            new_group AS (
                                INSERT INTO group_composition (group_name, created_at, updated_at)
                                SELECT dgn.group_name, NOW(), NOW()
                                FROM desired_group_name dgn
                                WHERE dgn.group_name IS NOT NULL AND NOT EXISTS (SELECT 1 FROM existing_group)
                                RETURNING id
                            ),
                            group_id_cte AS (
                                SELECT id FROM existing_group
                                UNION ALL
                                SELECT id FROM new_group
                            ),
                            group_members AS (
                                INSERT INTO group_composition_members (
                                    group_composition_id, master_composition_id, member_order, created_at, updated_at
                                )
                                SELECT
                                    gi.id,
                                    scwv.id,
                                    row_number() OVER (ORDER BY scwv.full_composition_name),
                                    NOW(), NOW()
                                FROM selected_compositions_with_value scwv
                                CROSS JOIN group_id_cte gi
                                WHERE NOT EXISTS (SELECT 1 FROM existing_group)
                                ON CONFLICT (group_composition_id, master_composition_id) DO NOTHING
                            ),
                            composition_link AS (
                                INSERT INTO medicine_composition_link (
                                    medicine_variant_id, group_composition_id, ranking_order, created_at, updated_at
                                )
                                SELECT
                                    nv.id,
                                    gi.id,
                                    1,
                                    NOW(), NOW()
                                FROM new_variant nv
                                CROSS JOIN group_id_cte gi
                                WHERE gi.id IS NOT NULL
                                ON CONFLICT (medicine_variant_id, group_composition_id) DO NOTHING
                            )
            SELECT
                nv.medicine_id,
                nv.id AS current_medicine_varient_id,
                nv.variant_search_key AS medicine_name,
                COALESCE((SELECT id FROM group_id_cte LIMIT 1), 0) AS group_composition_id,
                jsonb_agg(
                    jsonb_build_object(
                        'medicine_id', nv.medicine_id,
                        'medicine_varient_id', nv.id,
                        'medicine_varient_key', nv.variant_search_key,
                        'form_id', nv.form_id,
                        'form_name', COALESCE(fm.name, fm.display_name, ''),
                        'strength_id', nv.strength_id,
                        'strength_name', COALESCE(sm.name, sm.display_name, ''),
                        'price', COALESCE(0, 0),
                        'composition_display', COALESCE(gc.group_name, '')
                    )
                ) AS variants
            FROM new_variant nv
            LEFT JOIN form_master fm ON nv.form_id = fm.id
            LEFT JOIN strength_master sm ON nv.strength_id = sm.id
            LEFT JOIN group_id_cte gi ON true
            LEFT JOIN group_composition gc ON gc.id = gi.id
            GROUP BY
                nv.medicine_id,
                nv.id,
                nv.variant_search_key,
                nv.form_id,
                fm.name,
                fm.display_name,
                nv.strength_id,
                sm.name,
                sm.display_name,
                gc.group_name
                        """)
    Map<String, Object> saveMedicineVariantCompleteV2(
            @Param("medicineId") Long medicineId,
            @Param("formId") Long formId,
            @Param("strengthId") Long strengthId,
            @Param("compositionIds") Long[] compositionIds,
            @Param("packSize") Integer packSize,
            @Param("defaultMrp") Double defaultMrp,
            @Param("variantSearchKey") String variantSearchKey,
            @Param("rankOrder") Integer rankOrder,
            @Param("ownerTenantId") Long ownerTenantId);

    @Query(nativeQuery = true, value = """
                WITH new_medicine AS (
                    INSERT INTO medicine_master (canonical_name, generic_name, owner_tenant_id, created_at, updated_at)
                    VALUES (:canonicalName, COALESCE(:genericName, ''), :ownerTenantId, NOW(), NOW())
                    RETURNING id
                ),
                new_variant AS (
                    INSERT INTO medicine_variant (
                        medicine_id, form_id, strength_id, pack_size, default_mrp,
                        variant_search_key, rank_order, owner_tenant_id, created_at, updated_at
                    )
                    SELECT nm.id, :formId, :strengthId, :packSize, :defaultMrp,
                           COALESCE(:variantSearchKey, ''), COALESCE(:rankOrder, 999),
                           :ownerTenantId, NOW(), NOW()
                    FROM new_medicine nm
                    RETURNING id, medicine_id, variant_search_key, form_id, strength_id
                ),
                selected_compositions_with_value AS (
                    SELECT
                        mc.id,
                        mc.composition_name,
                        mc.composition_value,
                        TRIM(
                            mc.composition_name ||
                            CASE WHEN mc.composition_value IS NOT NULL AND mc.composition_value != ''
                                 THEN ' (' || mc.composition_value || ')'
                                 ELSE ''
                            END
                        ) AS full_composition_name
                    FROM master_composition mc
                    WHERE (:compositionIds IS NULL OR cardinality(:compositionIds) = 0 OR mc.id = ANY(:compositionIds))
                        AND mc.is_delete = 0
                    ORDER BY full_composition_name
                ),
                desired_group_name AS (
                    SELECT string_agg(full_composition_name, ' + ' ORDER BY full_composition_name) AS group_name
                    FROM selected_compositions_with_value
                ),
                existing_group AS (
                    SELECT gc.id
                    FROM group_composition gc
                    CROSS JOIN desired_group_name dgn
                    WHERE gc.group_name = dgn.group_name AND gc.is_delete = 0
                    LIMIT 1
                ),
                new_group AS (
                    INSERT INTO group_composition (group_name, created_at, updated_at)
                    SELECT dgn.group_name, NOW(), NOW()
                    FROM desired_group_name dgn
                    WHERE dgn.group_name IS NOT NULL AND NOT EXISTS (SELECT 1 FROM existing_group)
                    RETURNING id
                ),
                group_id_cte AS (
                    SELECT id FROM existing_group
                    UNION ALL
                    SELECT id FROM new_group
                ),
                group_members AS (
                    INSERT INTO group_composition_members (
                        group_composition_id, master_composition_id, member_order, created_at, updated_at
                    )
                    SELECT
                        gi.id,
                        scwv.id,
                        row_number() OVER (ORDER BY scwv.full_composition_name),
                        NOW(), NOW()
                    FROM selected_compositions_with_value scwv
                    CROSS JOIN group_id_cte gi
                    WHERE NOT EXISTS (SELECT 1 FROM existing_group)
                    ON CONFLICT (group_composition_id, master_composition_id) DO NOTHING
                ),
                composition_link AS (
                    INSERT INTO medicine_composition_link (
                        medicine_variant_id, group_composition_id, ranking_order, created_at, updated_at
                    )
                    SELECT
                        nv.id,
                        gi.id,
                        1,
                        NOW(), NOW()
                    FROM new_variant nv
                    CROSS JOIN group_id_cte gi
                    WHERE gi.id IS NOT NULL
                    ON CONFLICT (medicine_variant_id, group_composition_id) DO NOTHING
                )

                SELECT
                nv.medicine_id,
                nv.id AS current_medicine_varient_id,
                nv.variant_search_key AS medicine_name,
                COALESCE((SELECT id FROM group_id_cte LIMIT 1), 0) AS group_composition_id,
                jsonb_agg(
                    jsonb_build_object(
                        'medicine_id', nv.medicine_id,
                        'medicine_varient_id', nv.id,
                        'medicine_varient_key', nv.variant_search_key,
                        'form_id', nv.form_id,
                        'form_name', COALESCE(fm.name, fm.display_name, ''),
                        'strength_id', nv.strength_id,
                        'strength_name', COALESCE(sm.name, sm.display_name, ''),
                        'price', COALESCE(0, 0),
                        'composition_display', COALESCE(gc.group_name, '')
                    )
                ) AS variants
            FROM new_variant nv
            LEFT JOIN form_master fm ON nv.form_id = fm.id
            LEFT JOIN strength_master sm ON nv.strength_id = sm.id
            LEFT JOIN group_id_cte gi ON true
            LEFT JOIN group_composition gc ON gc.id = gi.id
            GROUP BY
                nv.medicine_id,
                nv.id,
                nv.variant_search_key,
                nv.form_id,
                fm.name,
                fm.display_name,
                nv.strength_id,
                sm.name,
                sm.display_name,
                gc.group_name
            """)
    Map<String, Object> saveMedicineAndVariantCompleteV2(
            @Param("canonicalName") String canonicalName,
            @Param("genericName") String genericName,
            @Param("formId") Long formId,
            @Param("strengthId") Long strengthId,
            @Param("compositionIds") Long[] compositionIds,
            @Param("packSize") Integer packSize,
            @Param("defaultMrp") Double defaultMrp,
            @Param("variantSearchKey") String variantSearchKey,
            @Param("rankOrder") Integer rankOrder,
            @Param("ownerTenantId") Long ownerTenantId);

    @Query(nativeQuery = true, value = """
            WITH medicine_data AS (
                SELECT
                    mm.id AS medicine_id,
                    mm.canonical_name,
                    mm.generic_name,
                    mm.preferred_variant_id,
                    mm.preferred_form_id
                FROM medicine_master mm
                WHERE mm.id = :medicineId
                AND mm.is_delete = 0
            ),

            variant_data AS (
                SELECT
                    mv.id AS variant_id,
                    mv.medicine_id,
                    mv.form_id,
                    mv.strength_id,
                    mv.pack_size,
                    mv.default_mrp,
                    mv.variant_search_key,
                    mv.rank_order,
                    mv.group_composition_name,
                    fm.display_name AS form_name,
                    sm.display_name AS strength_name,
                    md.preferred_variant_id,
                    md.preferred_form_id
                FROM medicine_variant mv
                CROSS JOIN medicine_data md
                JOIN form_master fm ON fm.id = mv.form_id AND fm.is_delete = 0
                LEFT JOIN strength_master sm ON sm.id = mv.strength_id AND sm.is_delete = 0
                WHERE mv.medicine_id = :medicineId
                AND mv.is_delete = 0
            ),

            forms_array AS (
                SELECT
                    COALESCE(
                        jsonb_agg(
                            DISTINCT jsonb_build_object(
                                'form_id', vd.form_id,
                                'form_name', vd.form_name
                            )
                            ORDER BY jsonb_build_object(
                                'form_id', vd.form_id,
                                'form_name', vd.form_name
                            )
                        ),
                        CAST('[]' AS jsonb)
                    ) AS forms
                FROM variant_data vd
            ),

            strengths_array AS (
                SELECT
                    COALESCE(
                        jsonb_agg(
                            DISTINCT jsonb_build_object(
                                'strength_id', vd.strength_id,
                                'strength_name', vd.strength_name
                            )
                            ORDER BY jsonb_build_object(
                                'strength_id', vd.strength_id,
                                'strength_name', vd.strength_name
                            )
                        ) FILTER (WHERE vd.strength_id IS NOT NULL),
                        CAST('[]' AS jsonb)
                    ) AS strengths
                FROM variant_data vd
            ),

            variants_collection AS (
                SELECT
                    COALESCE(
                        jsonb_agg(
                            jsonb_build_object(
                                'medicine_id', vd.medicine_id,
                                'medicine_variant_id', vd.variant_id,
                                'medicine_variant_key', vd.variant_search_key,
                                'form_id', vd.form_id,
                                'form_name', vd.form_name,
                                'strength_id', vd.strength_id,
                                'strength_name', vd.strength_name,
                                'price', vd.default_mrp,
                                'pack_size', vd.pack_size,
                                'composition_display', vd.group_composition_name
                            )
                            ORDER BY
                                CASE WHEN vd.variant_id = vd.preferred_variant_id THEN 0 ELSE 1 END,
                                CASE WHEN vd.form_id = vd.preferred_form_id THEN 0 ELSE 1 END,
                                vd.rank_order ASC,
                                vd.variant_id DESC
                        ),
                        CAST('[]' AS jsonb)
                    ) AS variants
                FROM variant_data vd
            )

            SELECT
                md.medicine_id,
                md.canonical_name AS medicine_name,
                md.generic_name,
                md.preferred_variant_id,
                md.preferred_form_id,
                fa.forms,
                sa.strengths,
                vc.variants AS variant_collection
            FROM medicine_data md
            CROSS JOIN forms_array fa
            CROSS JOIN strengths_array sa
            CROSS JOIN variants_collection vc
            """)
    Map<String, Object> getMedicineVariantsById(@Param("medicineId") Long medicineId);
}

// @Query(value = """
// SELECT DISTINCT ON (mv.medicine_id)
// mv.id AS variant_id,
// mv.medicine_id,
// mv.variant_search_key,
// mv.form_id,
// mv.strength_id,
// mv.group_composition_name
// FROM medicine_variant mv
// WHERE mv.is_delete = 0
// AND (
// lower(mv.variant_search_key) = lower(trim(:search))
// OR lower(mv.variant_search_key) LIKE lower(trim(:search)) || '%'
// OR lower(mv.variant_search_key) LIKE '%' || lower(trim(:search)) || '%'
// OR (
// length(trim(:search)) >= 5
// AND mv.group_composition_name IS NOT NULL
// AND lower(mv.group_composition_name) LIKE '%' || lower(trim(:search)) || '%'
// )
// )
// ORDER BY
// mv.medicine_id,
// CASE
// WHEN lower(mv.variant_search_key) = lower(trim(:search)) THEN 0
// WHEN lower(mv.variant_search_key) LIKE lower(trim(:search)) || ' %' THEN 1
// WHEN lower(mv.variant_search_key) LIKE lower(trim(:search)) || '%' THEN 2
// WHEN lower(mv.variant_search_key) LIKE '%' || lower(trim(:search)) || '%'
// THEN 3
// ELSE 4
// END,
// mv.rank_order ASC
// LIMIT COALESCE(:limit, 10)
// """, nativeQuery = true)
// List<Map<String, Object>> searchMedicinesWithAllVariants(
// @Param("search") String search,
// @Param("limit") Integer limit);

// 380ms
// @Query(value = """
// WITH q AS (
// SELECT
// lower(trim(:search)) AS s,
// replace(lower(trim(:search)), ' ', '') AS s_compact
// ),

// ranked_medicines AS (
// SELECT
// mm.id AS medicine_id,
// mm.preferred_variant_id,
// mm.preferred_form_id,
// CASE
// WHEN lower(mm.canonical_name) = q.s THEN 0
// WHEN lower(mm.canonical_name) LIKE q.s || ' %' THEN 1
// WHEN lower(mm.canonical_name) LIKE q.s || '%' THEN 2
// WHEN replace(lower(mm.canonical_name), ' ', '') LIKE q.s_compact || '%' THEN
// 3
// WHEN lower(mm.canonical_name) LIKE '%' || q.s || '%' THEN 4
// ELSE 5
// END AS match_priority,
// ROW_NUMBER() OVER (
// ORDER BY
// CASE
// WHEN lower(mm.canonical_name) = q.s THEN 0
// WHEN lower(mm.canonical_name) LIKE q.s || ' %' THEN 1
// WHEN lower(mm.canonical_name) LIKE q.s || '%' THEN 2
// WHEN replace(lower(mm.canonical_name), ' ', '') LIKE q.s_compact || '%' THEN
// 3
// WHEN lower(mm.canonical_name) LIKE '%' || q.s || '%' THEN 4
// ELSE 5
// END,
// mm.canonical_name
// ) AS medicine_rank
// FROM medicine_master mm, q
// WHERE mm.is_delete = 0
// AND (
// lower(mm.canonical_name) LIKE q.s || '%'
// OR lower(mm.canonical_name) LIKE '%' || q.s || '%'
// OR replace(lower(mm.canonical_name), ' ', '') LIKE q.s_compact || '%'
// )
// )