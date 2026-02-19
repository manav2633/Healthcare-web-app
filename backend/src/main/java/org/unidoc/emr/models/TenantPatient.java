package org.unidoc.emr.models;

import java.time.Instant;
import java.time.LocalDateTime;

import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

import com.fasterxml.jackson.annotation.JsonIgnore;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;

/**
 * TenantPatient entity represents a patient's registration within a specific
 * tenant.
 * This allows the same user (patient) to have different patient IDs across
 * different tenants
 * while maintaining a single user identity.
 * 
 * Key concept:
 * - User table: Stores core identity (name, email, mobile, DOB, etc.)
 * - TenantPatient: Gives each tenant their own patient ID for the same user
 * - This enables multi-tenant patient management where the same person can be
 * registered as a patient in multiple healthcare organizations (tenants)
 */
@Entity
@Table(name = "tenant_patients", uniqueConstraints = {
        @UniqueConstraint(columnNames = { "tenant_id", "user_id" }),
        @UniqueConstraint(columnNames = { "tenant_id", "patient_number" })
})
public class TenantPatient {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    /**
     * Tenant-specific patient number/ID (e.g., "PAT-001", "P2024001")
     * Each tenant can have their own numbering system
     */
    @Column(name = "patient_number", nullable = false)
    private String patientNumber;

    /**
     * The tenant (healthcare organization) this patient registration belongs to
     */
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "tenant_id", nullable = false)
    @JsonIgnore
    private Tenant tenant;

    /**
     * The actual user/patient - contains core identity information
     */
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", nullable = false)
    @JsonIgnore
    private User user;

    /**
     * The branch within the tenant where patient was first registered
     */
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "branch_id")
    @JsonIgnore
    private Branch branch;

    /**
     * Primary doctor assigned to this patient within this tenant
     */
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "primary_doctor_id")
    @JsonIgnore
    private User primaryDoctor;

    /**
     * Blood group (can be tenant-specific in case of updates)
     */
    @Column(name = "blood_group")
    private String bloodGroup;

    /**
     * Emergency contact name for this tenant
     */
    @Column(name = "emergency_contact_name")
    private String emergencyContactName;

    /**
     * Emergency contact number for this tenant
     */
    @Column(name = "emergency_contact_number")
    private String emergencyContactNumber;

    /**
     * Medical history specific to this tenant
     */
    @Column(name = "medical_history", columnDefinition = "TEXT")
    private String medicalHistory;

    /**
     * Allergies recorded by this tenant
     */
    @Column(name = "allergies", columnDefinition = "TEXT")
    private String allergies;

    /**
     * Chronic conditions recorded by this tenant
     */
    @Column(name = "chronic_conditions", columnDefinition = "TEXT")
    private String chronicConditions;

    /**
     * ABHA (Ayushman Bharat Health Account) number
     */
    @Column(name = "abha_number")
    private String abhaNumber;

    /**
     * ABHA address
     */
    @Column(name = "abha_address")
    private String abhaAddress;

    /**
     * Whether ABHA is linked
     */
    @Column(name = "abha_linked")
    private Boolean abhaLinked;

    /**
     * When ABHA was verified/linked
     */
    @Column(name = "abha_verified_at")
    private Instant abhaVerifiedAt;

    /**
     * Whether this patient registration is active
     */
    @Column(name = "is_active")
    private Boolean isActive = true;

    /**
     * Registration date with this tenant
     */
    @CreationTimestamp
    @Column(name = "registered_at", nullable = false, updatable = false)
    private LocalDateTime registeredAt;

    @UpdateTimestamp
    @Column(name = "updated_at")
    private LocalDateTime updatedAt;

    @Column(name = "created_by")
    private Long createdBy;

    @Column(name = "updated_by")
    private Long updatedBy;

    // Getters and Setters

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public String getPatientNumber() {
        return patientNumber;
    }

    public void setPatientNumber(String patientNumber) {
        this.patientNumber = patientNumber;
    }

    public Tenant getTenant() {
        return tenant;
    }

    public void setTenant(Tenant tenant) {
        this.tenant = tenant;
    }

    public User getUser() {
        return user;
    }

    public void setUser(User user) {
        this.user = user;
    }

    public Branch getBranch() {
        return branch;
    }

    public void setBranch(Branch branch) {
        this.branch = branch;
    }

    public User getPrimaryDoctor() {
        return primaryDoctor;
    }

    public void setPrimaryDoctor(User primaryDoctor) {
        this.primaryDoctor = primaryDoctor;
    }

    public String getBloodGroup() {
        return bloodGroup;
    }

    public void setBloodGroup(String bloodGroup) {
        this.bloodGroup = bloodGroup;
    }

    public String getEmergencyContactName() {
        return emergencyContactName;
    }

    public void setEmergencyContactName(String emergencyContactName) {
        this.emergencyContactName = emergencyContactName;
    }

    public String getEmergencyContactNumber() {
        return emergencyContactNumber;
    }

    public void setEmergencyContactNumber(String emergencyContactNumber) {
        this.emergencyContactNumber = emergencyContactNumber;
    }

    public String getMedicalHistory() {
        return medicalHistory;
    }

    public void setMedicalHistory(String medicalHistory) {
        this.medicalHistory = medicalHistory;
    }

    public String getAllergies() {
        return allergies;
    }

    public void setAllergies(String allergies) {
        this.allergies = allergies;
    }

    public String getChronicConditions() {
        return chronicConditions;
    }

    public void setChronicConditions(String chronicConditions) {
        this.chronicConditions = chronicConditions;
    }

    public String getAbhaNumber() {
        return abhaNumber;
    }

    public void setAbhaNumber(String abhaNumber) {
        this.abhaNumber = abhaNumber;
    }

    public String getAbhaAddress() {
        return abhaAddress;
    }

    public void setAbhaAddress(String abhaAddress) {
        this.abhaAddress = abhaAddress;
    }

    public Boolean getAbhaLinked() {
        return abhaLinked;
    }

    public void setAbhaLinked(Boolean abhaLinked) {
        this.abhaLinked = abhaLinked;
    }

    public Instant getAbhaVerifiedAt() {
        return abhaVerifiedAt;
    }

    public void setAbhaVerifiedAt(Instant abhaVerifiedAt) {
        this.abhaVerifiedAt = abhaVerifiedAt;
    }

    public Boolean getIsActive() {
        return isActive;
    }

    public void setIsActive(Boolean isActive) {
        this.isActive = isActive;
    }

    public LocalDateTime getRegisteredAt() {
        return registeredAt;
    }

    public void setRegisteredAt(LocalDateTime registeredAt) {
        this.registeredAt = registeredAt;
    }

    public LocalDateTime getUpdatedAt() {
        return updatedAt;
    }

    public void setUpdatedAt(LocalDateTime updatedAt) {
        this.updatedAt = updatedAt;
    }

    public Long getCreatedBy() {
        return createdBy;
    }

    public void setCreatedBy(Long createdBy) {
        this.createdBy = createdBy;
    }

    public Long getUpdatedBy() {
        return updatedBy;
    }

    public void setUpdatedBy(Long updatedBy) {
        this.updatedBy = updatedBy;
    }
}
