package org.unidoc.emr.models;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Table(name = "patient_insurance_details")
public class PatientInsuranceDetails {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private Long patientId;

    @Column(nullable = false, length = 200)
    private String insuranceProviderName;

    @Column(nullable = false, length = 100)
    private String policyNumber;

    @Column(length = 150)
    private String policyHolderName;

    @Column(nullable = false, length = 30)
    private String billingType = "INSURANCE"; 
    // INSURANCE | CORPORATE | CASH | TPA

    @Column(nullable = false)
    private BigDecimal insuranceCoveredAmount = BigDecimal.ZERO;

    @Column(nullable = false)
    private Boolean isActive = true;

    private Long createdBy;
    private LocalDateTime createdAt = LocalDateTime.now();

    private Long updatedBy;
    private LocalDateTime updatedAt = LocalDateTime.now();

    // ✅ Getters & Setters
    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public Long getPatientId() { return patientId; }
    public void setPatientId(Long patientId) { this.patientId = patientId; }

    public String getInsuranceProviderName() { return insuranceProviderName; }
    public void setInsuranceProviderName(String insuranceProviderName) { this.insuranceProviderName = insuranceProviderName; }

    public String getPolicyNumber() { return policyNumber; }
    public void setPolicyNumber(String policyNumber) { this.policyNumber = policyNumber; }

    public String getPolicyHolderName() { return policyHolderName; }
    public void setPolicyHolderName(String policyHolderName) { this.policyHolderName = policyHolderName; }

    public String getBillingType() { return billingType; }
    public void setBillingType(String billingType) { this.billingType = billingType; }

    public BigDecimal getInsuranceCoveredAmount() { return insuranceCoveredAmount; }
    public void setInsuranceCoveredAmount(BigDecimal insuranceCoveredAmount) { this.insuranceCoveredAmount = insuranceCoveredAmount; }

    public Boolean getIsActive() { return isActive; }
    public void setIsActive(Boolean isActive) { this.isActive = isActive; }

    public Long getCreatedBy() { return createdBy; }
    public void setCreatedBy(Long createdBy) { this.createdBy = createdBy; }

    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }

    public Long getUpdatedBy() { return updatedBy; }
    public void setUpdatedBy(Long updatedBy) { this.updatedBy = updatedBy; }

    public LocalDateTime getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(LocalDateTime updatedAt) { this.updatedAt = updatedAt; }
}
