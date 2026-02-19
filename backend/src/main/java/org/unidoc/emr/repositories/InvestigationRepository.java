package org.unidoc.emr.repositories;

import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;
import org.unidoc.emr.models.Investigation;

@Repository
public interface InvestigationRepository extends JpaRepository<Investigation, Long> {
    @Query("SELECT i FROM Investigation i WHERE  LOWER(i.name) LIKE LOWER(CONCAT('%', :keyword, '%'))")
    List<Investigation> findByKeyword(String keyword);

    // Used by the create endpoint to prevent duplicate names
    Optional<Investigation> findByNameIgnoreCase(String name);
}