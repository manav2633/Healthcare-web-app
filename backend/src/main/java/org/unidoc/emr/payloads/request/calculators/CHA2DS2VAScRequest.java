package org.unidoc.emr.payloads.request.calculators;

import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

/**
 * Request DTO for CHA₂DS₂-VASc Score calculation
 * Assesses stroke risk in atrial fibrillation patients
 * Score range: 0-9
 */
@Data
@NoArgsConstructor
@AllArgsConstructor
public class CHA2DS2VAScRequest {

    @NotNull(message = "Congestive heart failure status is required")
    private Boolean congestiveHeartFailure; // 1 point

    @NotNull(message = "Hypertension status is required")
    private Boolean hypertension; // 1 point

    @NotNull(message = "Age is required")
    private Integer age; // 65-74: 1 point, ≥75: 2 points

    @NotNull(message = "Diabetes status is required")
    private Boolean diabetes; // 1 point

    @NotNull(message = "Stroke/TIA/thromboembolism history is required")
    private Boolean strokeTiaHistory; // 2 points

    @NotNull(message = "Vascular disease status is required")
    private Boolean vascularDisease; // 1 point

    @NotNull(message = "Sex is required")
    private String sex; // Female: 1 point

    public Boolean getCongestiveHeartFailure() {
        return congestiveHeartFailure;
    }

    public void setCongestiveHeartFailure(Boolean congestiveHeartFailure) {
        this.congestiveHeartFailure = congestiveHeartFailure;
    }

    public Boolean getHypertension() {
        return hypertension;
    }

    public void setHypertension(Boolean hypertension) {
        this.hypertension = hypertension;
    }

    public Integer getAge() {
        return age;
    }

    public void setAge(Integer age) {
        this.age = age;
    }

    public Boolean getDiabetes() {
        return diabetes;
    }

    public void setDiabetes(Boolean diabetes) {
        this.diabetes = diabetes;
    }

    public Boolean getStrokeTiaHistory() {
        return strokeTiaHistory;
    }

    public void setStrokeTiaHistory(Boolean strokeTiaHistory) {
        this.strokeTiaHistory = strokeTiaHistory;
    }

    public Boolean getVascularDisease() {
        return vascularDisease;
    }

    public void setVascularDisease(Boolean vascularDisease) {
        this.vascularDisease = vascularDisease;
    }

    public String getSex() {
        return sex;
    }

    public void setSex(String sex) {
        this.sex = sex;
    }
}