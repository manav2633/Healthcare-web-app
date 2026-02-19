package org.unidoc.emr.repositories;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.unidoc.emr.models.TemplateMedicationDetails;

public interface TemplateMedicationRepository extends JpaRepository<TemplateMedicationDetails, Long> {
    List<TemplateMedicationDetails> findByTemplateId(Long templateId);

    void deleteByTemplateId(Long templateId);
}
