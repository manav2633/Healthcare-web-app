package org.unidoc.emr.payloads.request.calculators;

import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

/**
 * Request DTO for HAS-BLED Score calculation
 * Assesses bleeding risk in patients on anticoagulation
 * Score range: 0-9
 */
@Data
@NoArgsConstructor
@AllArgsConstructor
public class HASBLEDRequest {

    @NotNull(message = "Hypertension status is required")
    private Boolean hypertension; // 1 point (uncontrolled >160 mmHg)

    @NotNull(message = "Abnormal renal function status is required")
    private Boolean abnormalRenalFunction; // 1 point

    @NotNull(message = "Abnormal liver function status is required")
    private Boolean abnormalLiverFunction; // 1 point

    @NotNull(message = "Stroke history is required")
    private Boolean strokeHistory; // 1 point

    @NotNull(message = "Bleeding history is required")
    private Boolean bleedingHistory; // 1 point

    @NotNull(message = "Labile INR status is required")
    private Boolean labileINR; // 1 point

    @NotNull(message = "Age is required")
    private Integer age; // >65: 1 point

    @NotNull(message = "Medication usage status is required")
    private Boolean medicationUsage; // 1 point (antiplatelet/NSAIDs)

    @NotNull(message = "Alcohol use status is required")
    private Boolean alcoholUse; // 1 point (≥8 drinks/week)

    public Boolean getHypertension() {
        return hypertension;
    }

    public void setHypertension(Boolean hypertension) {
        this.hypertension = hypertension;
    }

    public Boolean getAbnormalRenalFunction() {
        return abnormalRenalFunction;
    }

    public void setAbnormalRenalFunction(Boolean abnormalRenalFunction) {
        this.abnormalRenalFunction = abnormalRenalFunction;
    }

    public Boolean getAbnormalLiverFunction() {
        return abnormalLiverFunction;
    }

    public void setAbnormalLiverFunction(Boolean abnormalLiverFunction) {
        this.abnormalLiverFunction = abnormalLiverFunction;
    }

    public Boolean getStrokeHistory() {
        return strokeHistory;
    }

    public void setStrokeHistory(Boolean strokeHistory) {
        this.strokeHistory = strokeHistory;
    }

    public Boolean getBleedingHistory() {
        return bleedingHistory;
    }

    public void setBleedingHistory(Boolean bleedingHistory) {
        this.bleedingHistory = bleedingHistory;
    }

    public Boolean getLabileINR() {
        return labileINR;
    }

    public void setLabileINR(Boolean labileINR) {
        this.labileINR = labileINR;
    }

    public Integer getAge() {
        return age;
    }

    public void setAge(Integer age) {
        this.age = age;
    }

    public Boolean getMedicationUsage() {
        return medicationUsage;
    }

    public void setMedicationUsage(Boolean medicationUsage) {
        this.medicationUsage = medicationUsage;
    }

    public Boolean getAlcoholUse() {
        return alcoholUse;
    }

    public void setAlcoholUse(Boolean alcoholUse) {
        this.alcoholUse = alcoholUse;
    }
}