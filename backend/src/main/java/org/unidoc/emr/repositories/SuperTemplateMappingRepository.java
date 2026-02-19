package org.unidoc.emr.repositories;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.unidoc.emr.models.SuperTemplateMapping;

public interface SuperTemplateMappingRepository extends JpaRepository<SuperTemplateMapping, Long> {
    List<SuperTemplateMapping> findBySuperTemplateId(Long superTemplateId);

    void deleteBySuperTemplateId(Long superTemplateId);
}
