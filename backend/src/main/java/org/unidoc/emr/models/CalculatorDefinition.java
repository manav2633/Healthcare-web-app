package org.unidoc.emr.models;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

import java.time.LocalDateTime;

/**
 * Entity representing a medical calculator definition
 */
@Entity
@Table(name = "calculator_definitions")
@Data
@NoArgsConstructor
@AllArgsConstructor
public class CalculatorDefinition {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "calculator_code", unique = true, nullable = false, length = 50)
    private String calculatorCode;

    @Column(name = "calculator_name", nullable = false, length = 100)
    private String calculatorName;

    @Column(name = "description", columnDefinition = "TEXT")
    private String description;

    @Column(name = "score_range", length = 50)
    private String scoreRange;

    @Column(name = "version", length = 20)
    private String version = "1.0";

    @Column(name = "is_active")
    private Boolean isActive = true;

    @CreationTimestamp
    @Column(name = "created_at", updatable = false)
    private LocalDateTime createdAt;

    @UpdateTimestamp
    @Column(name = "updated_at")
    private LocalDateTime updatedAt;
}
