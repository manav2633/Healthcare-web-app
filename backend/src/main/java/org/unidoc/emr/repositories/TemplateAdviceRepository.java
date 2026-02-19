package org.unidoc.emr.repositories;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.unidoc.emr.models.TemplateAdviceDetails;

public interface TemplateAdviceRepository extends JpaRepository<TemplateAdviceDetails, Long> {
    List<TemplateAdviceDetails> findByTemplateId(Long templateId);

    void deleteByTemplateId(Long templateId);
}
