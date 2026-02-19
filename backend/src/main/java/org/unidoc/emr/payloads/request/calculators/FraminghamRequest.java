package org.unidoc.emr.payloads.request.calculators;

import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

/**
 * Request DTO for Framingham Risk Score calculation
 * Estimates 10-year cardiovascular disease risk
 * Result: Percentage risk (0-30%+)
 */
@Data
@NoArgsConstructor
@AllArgsConstructor
public class FraminghamRequest {

    @NotNull(message = "Age is required")
    private Integer age; // 30-79 years

    @NotNull(message = "Sex is required")
    private String sex; // "male" or "female"

    @NotNull(message = "Total cholesterol is required")
    private Integer totalCholesterol; // mg/dL

    @NotNull(message = "HDL cholesterol is required")
    private Integer hdlCholesterol; // mg/dL

    @NotNull(message = "Systolic blood pressure is required")
    private Integer systolicBP; // mmHg

    @NotNull(message = "Smoking status is required")
    private Boolean smoker;

    @NotNull(message = "Diabetes status is required")
    private Boolean diabetic;

    @NotNull(message = "Blood pressure treatment status is required")
    private Boolean onBPTreatment;

    public Integer getAge() {
        return age;
    }

    public void setAge(Integer age) {
        this.age = age;
    }

    public String getSex() {
        return sex;
    }

    public void setSex(String sex) {
        this.sex = sex;
    }

    public Integer getTotalCholesterol() {
        return totalCholesterol;
    }

    public void setTotalCholesterol(Integer totalCholesterol) {
        this.totalCholesterol = totalCholesterol;
    }

    public Integer getHdlCholesterol() {
        return hdlCholesterol;
    }

    public void setHdlCholesterol(Integer hdlCholesterol) {
        this.hdlCholesterol = hdlCholesterol;
    }

    public Integer getSystolicBP() {
        return systolicBP;
    }

    public void setSystolicBP(Integer systolicBP) {
        this.systolicBP = systolicBP;
    }

    public Boolean getSmoker() {
        return smoker;
    }

    public void setSmoker(Boolean smoker) {
        this.smoker = smoker;
    }

    public Boolean getDiabetic() {
        return diabetic;
    }

    public void setDiabetic(Boolean diabetic) {
        this.diabetic = diabetic;
    }

    public Boolean getOnBPTreatment() {
        return onBPTreatment;
    }

    public void setOnBPTreatment(Boolean onBPTreatment) {
        this.onBPTreatment = onBPTreatment;
    }
}