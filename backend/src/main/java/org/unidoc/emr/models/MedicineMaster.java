package org.unidoc.emr.models;

import jakarta.persistence.*;
import lombok.Data;
import java.time.LocalDateTime;

@Data
@Entity
@Table(name = "medicine_master")
public class MedicineMaster {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "canonical_name", length = 500)
    private String canonicalName;

    @Column(name = "generic_name", length = 500)
    private String genericName;

    @Column(name = "owner_tenant_id")
    private Long ownerTenantId;

    @Column(name = "is_delete", nullable = false)
    private Short isDelete = 0;

    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt = LocalDateTime.now();

    @Column(name = "updated_at", nullable = false)
    private LocalDateTime updatedAt = LocalDateTime.now();

    @PreUpdate
    public void preUpdate() {
        this.updatedAt = LocalDateTime.now();
    }
}