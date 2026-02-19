package org.unidoc.emr.repositories;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.unidoc.emr.models.TemplateInvestigationDetails;

public interface TemplateInvestigationRepository extends JpaRepository<TemplateInvestigationDetails, Long> {
    List<TemplateInvestigationDetails> findByTemplateId(Long templateId);

    void deleteByTemplateId(Long templateId);
}
