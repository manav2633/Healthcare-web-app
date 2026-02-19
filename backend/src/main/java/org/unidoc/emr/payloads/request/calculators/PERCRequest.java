package org.unidoc.emr.payloads.request.calculators;

import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

/**
 * Request DTO for PERC (Pulmonary Embolism Rule-out Criteria) calculation
 * Used to rule out pulmonary embolism in low-risk patients
 * Score range: 0-8 criteria
 */
@Data
@NoArgsConstructor
@AllArgsConstructor
public class PERCRequest {

    @NotNull(message = "Age is required")
    private Integer age; // ≥50: 1 point

    @NotNull(message = "Heart rate is required")
    private Integer heartRate; // ≥100: 1 point

    @NotNull(message = "Oxygen saturation is required")
    private Integer oxygenSaturation; // <95%: 1 point

    @NotNull(message = "Unilateral leg swelling status is required")
    private Boolean unilateralLegSwelling; // 1 point

    @NotNull(message = "Hemoptysis status is required")
    private Boolean hemoptysis; // 1 point

    @NotNull(message = "Recent surgery/trauma status is required")
    private Boolean recentSurgeryTrauma; // 1 point (within 4 weeks)

    @NotNull(message = "Prior PE/DVT status is required")
    private Boolean priorPEorDVT; // 1 point

    @NotNull(message = "Hormone use status is required")
    private Boolean hormoneUse; // 1 point (oral contraceptives or hormone replacement)

    public Integer getAge() {
        return age;
    }

    public void setAge(Integer age) {
        this.age = age;
    }

    public Integer getHeartRate() {
        return heartRate;
    }

    public void setHeartRate(Integer heartRate) {
        this.heartRate = heartRate;
    }

    public Integer getOxygenSaturation() {
        return oxygenSaturation;
    }

    public void setOxygenSaturation(Integer oxygenSaturation) {
        this.oxygenSaturation = oxygenSaturation;
    }

    public Boolean getUnilateralLegSwelling() {
        return unilateralLegSwelling;
    }

    public void setUnilateralLegSwelling(Boolean unilateralLegSwelling) {
        this.unilateralLegSwelling = unilateralLegSwelling;
    }

    public Boolean getHemoptysis() {
        return hemoptysis;
    }

    public void setHemoptysis(Boolean hemoptysis) {
        this.hemoptysis = hemoptysis;
    }

    public Boolean getRecentSurgeryTrauma() {
        return recentSurgeryTrauma;
    }

    public void setRecentSurgeryTrauma(Boolean recentSurgeryTrauma) {
        this.recentSurgeryTrauma = recentSurgeryTrauma;
    }

    public Boolean getPriorPEorDVT() {
        return priorPEorDVT;
    }

    public void setPriorPEorDVT(Boolean priorPEorDVT) {
        this.priorPEorDVT = priorPEorDVT;
    }

    public Boolean getHormoneUse() {
        return hormoneUse;
    }

    public void setHormoneUse(Boolean hormoneUse) {
        this.hormoneUse = hormoneUse;
    }
}