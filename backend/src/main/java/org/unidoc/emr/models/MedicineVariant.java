package org.unidoc.emr.models;

import jakarta.persistence.*;
import lombok.Data;
import java.math.BigDecimal;
import java.time.LocalDateTime;

@Data
@Entity
@Table(name = "medicine_variant")
public class MedicineVariant {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "medicine_id")
    private Long medicineId;

    @Column(name = "form_id")
    private Long formId;

    @Column(name = "strength_id")
    private Long strengthId;

    @Column(name = "pack_size")
    private Integer packSize;

    @Column(name = "default_mrp", precision = 12, scale = 2)
    private BigDecimal defaultMrp;

    @Column(name = "variant_search_key", columnDefinition = "text")
    private String variantSearchKey;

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