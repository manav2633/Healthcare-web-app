package org.unidoc.emr.repositories;

import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import org.unidoc.emr.models.ReceptionistProfile;

@Repository
public interface ReceptionistProfileRepository extends JpaRepository<ReceptionistProfile, Long> {
    Optional<ReceptionistProfile> findByUserId(Long userId);
}
