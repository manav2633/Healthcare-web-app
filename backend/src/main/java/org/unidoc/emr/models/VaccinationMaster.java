package org.unidoc.emr.models;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "vaccination_master")
public class VaccinationMaster {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "category_id", nullable = false)
    private Long categoryId;

    @Column(name = "vaccine_name", length = 150, nullable = false)
    private String vaccineName;

    @Column(name = "gender", length = 10)
    private String gender = "ALL"; // ALL | MALE | FEMALE

    @Column(name = "default_total_doses", nullable = false)
    private Integer defaultTotalDoses;

    @Column(name = "dose_gap_days")
    private Integer doseGapDays;

    @Column(name = "schedule_year")
    private Integer scheduleYear;

    @Column(name = "is_mandatory")
    private Boolean isMandatory = true;

    @Column(name = "is_active")
    private Boolean isActive = true;

    @Column(name = "notes", columnDefinition = "text")
    private String notes;

    @Column(name = "created_at")
    private LocalDateTime createdAt;

    @Column(name = "updated_at")
    private LocalDateTime updatedAt;

    @Column(name = "created_by")
    private Long createdBy;

    @Column(name = "updated_by")
    private Long updatedBy;

    @PrePersist
    public void prePersist() {
        var now = LocalDateTime.now();
        if (createdAt == null)
            createdAt = now;
        if (updatedAt == null)
            updatedAt = now;
        if (isActive == null)
            isActive = true;
        if (isMandatory == null)
            isMandatory = true;
        if (gender == null)
            gender = "ALL";
    }

    @PreUpdate
    public void preUpdate() {
        updatedAt = LocalDateTime.now();
    }

    // Getters and Setters
    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public Long getCategoryId() {
        return categoryId;
    }

    public void setCategoryId(Long categoryId) {
        this.categoryId = categoryId;
    }

    public String getVaccineName() {
        return vaccineName;
    }

    public void setVaccineName(String vaccineName) {
        this.vaccineName = vaccineName;
    }

    public String getGender() {
        return gender;
    }

    public void setGender(String gender) {
        this.gender = gender;
    }

    public Integer getDefaultTotalDoses() {
        return defaultTotalDoses;
    }

    public void setDefaultTotalDoses(Integer defaultTotalDoses) {
        this.defaultTotalDoses = defaultTotalDoses;
    }

    public Integer getDoseGapDays() {
        return doseGapDays;
    }

    public void setDoseGapDays(Integer doseGapDays) {
        this.doseGapDays = doseGapDays;
    }

    public Integer getScheduleYear() {
        return scheduleYear;
    }

    public void setScheduleYear(Integer scheduleYear) {
        this.scheduleYear = scheduleYear;
    }

    public Boolean getIsMandatory() {
        return isMandatory;
    }

    public void setIsMandatory(Boolean isMandatory) {
        this.isMandatory = isMandatory;
    }

    public Boolean getIsActive() {
        return isActive;
    }

    public void setIsActive(Boolean isActive) {
        this.isActive = isActive;
    }

    public String getNotes() {
        return notes;
    }

    public void setNotes(String notes) {
        this.notes = notes;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }

    public void setCreatedAt(LocalDateTime createdAt) {
        this.createdAt = createdAt;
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