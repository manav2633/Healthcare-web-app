package org.unidoc.emr.repositories;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import org.unidoc.emr.models.TenantQrCode;

import java.util.Optional;

@Repository
public interface TenantQrCodeRepository extends JpaRepository<TenantQrCode, Long> {

    Optional<TenantQrCode> findByTenantIdAndIsDeletedFalse(Long tenantId);
}