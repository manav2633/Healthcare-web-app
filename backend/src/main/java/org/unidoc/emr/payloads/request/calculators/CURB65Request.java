package org.unidoc.emr.payloads.request.calculators;

import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

/**
 * Request DTO for CURB-65 Score calculation
 * Assesses pneumonia severity and mortality risk
 * Score range: 0-5
 */
@Data
@NoArgsConstructor
@AllArgsConstructor
public class CURB65Request {

    @NotNull(message = "Confusion status is required")
    private Boolean confusion; // 1 point (new onset)

    @NotNull(message = "Urea level is required")
    private Double bun; // 1 point if >19 mg/dL (or >7 mmol/L)

    @NotNull(message = "Respiratory rate is required")
    private Integer respiratoryRate; // 1 point if ≥30

    @NotNull(message = "Systolic blood pressure is required")
    private Integer systolicBP; // 1 point if <90 mmHg

    @NotNull(message = "Diastolic blood pressure is required")
    private Integer diastolicBP; // 1 point if ≤60 mmHg

    @NotNull(message = "Age is required")
    private Integer age; // 1 point if ≥65

    public Boolean getConfusion() {
        return confusion;
    }

    public void setConfusion(Boolean confusion) {
        this.confusion = confusion;
    }

    public Double getBun() {
        return bun;
    }

    public void setBun(Double bun) {
        this.bun = bun;
    }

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

    public Integer getDiastolicBP() {
        return diastolicBP;
    }

    public void setDiastolicBP(Integer diastolicBP) {
        this.diastolicBP = diastolicBP;
    }

    public Integer getAge() {
        return age;
    }

    public void setAge(Integer age) {
        this.age = age;
    }
}