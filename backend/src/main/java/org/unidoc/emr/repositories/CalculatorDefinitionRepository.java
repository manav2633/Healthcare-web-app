package org.unidoc.emr.repositories;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import org.unidoc.emr.models.CalculatorDefinition;

import java.util.Optional;

/**
 * Repository for CalculatorDefinition entity
 */
@Repository
public interface CalculatorDefinitionRepository extends JpaRepository<CalculatorDefinition, Long> {

    /**
     * Find calculator by code
     */
    Optional<CalculatorDefinition> findByCalculatorCode(String calculatorCode);

    /**
     * Find all active calculators
     */
    java.util.List<CalculatorDefinition> findByIsActiveTrue();
}
