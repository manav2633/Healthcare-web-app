package org.unidoc.emr.repositories;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;
import org.unidoc.emr.models.IpdTemplate;

import java.util.List;

@Repository
public interface IpdTemplateRepository extends JpaRepository<IpdTemplate, Long> {

    @Query(value = "SELECT id, template_name as templateName, template_content as templateContent " +
            "FROM ipd_templates " +
            "ORDER BY template_name ASC", nativeQuery = true)
    List<Object[]> findAllTemplates();
}
