package org.unidoc.emr.models;

import jakarta.persistence.*;
import lombok.Data;
import java.time.LocalDateTime;

@Data
@Entity
@Table(name = "strength_master")
public class StrengthMaster {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "name", nullable = false, length = 120)
    private String name;

    @Column(name = "unit", nullable = false, length = 120)
    private String unit = "";

    @Column(name = "display_name", length = 150)
    private String displayName;

    @Column(name = "code", length = 50)
    private String code;

    @Column(name = "is_delete", nullable = false)
    private Short isDelete = 0;

    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt = LocalDateTime.now();

    @Column(name = "updated_at", nullable = false)
    private LocalDateTime updatedAt = LocalDateTime.now();
}