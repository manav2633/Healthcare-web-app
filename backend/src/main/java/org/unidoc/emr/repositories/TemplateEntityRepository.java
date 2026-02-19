package org.unidoc.emr.repositories;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import org.unidoc.emr.models.TemplateEntity;

import java.util.List;
import java.util.Optional;

@Repository
public interface TemplateEntityRepository extends JpaRepository<TemplateEntity, Long> {
    List<TemplateEntity> findByTenantIdAndStatus(Long tenantId, String status);
    List<TemplateEntity> findByTenantId(Long tenantId);
    Optional<TemplateEntity> findByIdAndTenantId(Long id, Long tenantId);
}
