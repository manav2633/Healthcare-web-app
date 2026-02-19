package org.unidoc.emr.payloads.request.calculators;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

/**
 * Request DTO for qSOFA (Quick SOFA) Score calculation
 * Rapid sepsis assessment tool
 * Score range: 0-3
 */
@Data
@NoArgsConstructor
@AllArgsConstructor
public class QSOFARequest {

    @NotNull(message = "Respiratory rate is required")
    @Min(value = 0, message = "Respiratory rate must be positive")
    private Integer respiratoryRate; // ≥22: 1 point

    @NotNull(message = "Systolic blood pressure is required")
    @Min(value = 0, message = "Systolic BP must be positive")
    private Integer systolicBP; // ≤100: 1 point

    @NotNull(message = "Altered mentation status is required")
    private Boolean alteredMentation; // 1 point (GCS <15)

    public Integer getRespiratoryRate() {
        return respiratoryRate;
    }

    public void setRespiratoryRate(Integer respiratoryRate) {
        this.respiratoryRate = respiratoryRate;
    }

    public Integer getSystolicBP() {
        return systolicBP;
    }

    public void setSystolicBP(Integer systolicBP) {
        this.systolicBP = systolicBP;
    }

    public Boolean getAlteredMentation() {
        return alteredMentation;
    }

    public void setAlteredMentation(Boolean alteredMentation) {
        this.alteredMentation = alteredMentation;
    }
}