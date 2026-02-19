package org.unidoc.emr.payloads.request.calculators;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

/**
 * Request DTO for SOFA (Sequential Organ Failure Assessment) Score calculation
 * Assesses organ dysfunction in critically ill patients
 * Score range: 0-24 (6 organ systems, 0-4 points each)
 */
@Data
@NoArgsConstructor
@AllArgsConstructor
public class SOFARequest {

    @NotNull(message = "PaO2/FiO2 ratio is required")
    private Double pao2Fio2Ratio; // Respiratory: 0-4 points

    @NotNull(message = "Platelets count is required")
    @Min(value = 0, message = "Platelets must be positive")
    private Integer platelets; // Coagulation: 0-4 points (×10³/μL)

    @NotNull(message = "Bilirubin level is required")
    private Double bilirubin; // Liver: 0-4 points (mg/dL)

    @NotNull(message = "Mean arterial pressure is required")
    @Min(value = 0, message = "MAP must be positive")
    private Integer meanArterialPressure; // Cardiovascular: 0-4 points

    @NotNull(message = "Dopamine dose is required")
    private Double dopamineDose; // μg/kg/min (for cardiovascular score)

    @NotNull(message = "Glasgow Coma Scale is required")
    @Min(value = 3, message = "GCS must be 3-15")
    @Max(value = 15, message = "GCS must be 3-15")
    private Integer glasgowComaScale; // CNS: 0-4 points

    @NotNull(message = "Creatinine level is required")
    private Double creatinine; // Renal: 0-4 points (mg/dL)

    @NotNull(message = "Urine output is required")
    @Min(value = 0, message = "Urine output must be positive")
    private Integer urineOutput; // mL/day (for renal score)

    public Double getPao2Fio2Ratio() {
        return pao2Fio2Ratio;
    }

    public void setPao2Fio2Ratio(Double pao2Fio2Ratio) {
        this.pao2Fio2Ratio = pao2Fio2Ratio;
    }

    public Integer getPlatelets() {
        return platelets;
    }

    public void setPlatelets(Integer platelets) {
        this.platelets = platelets;
    }

    public Double getBilirubin() {
        return bilirubin;
    }

    public void setBilirubin(Double bilirubin) {
        this.bilirubin = bilirubin;
    }

    public Integer getMeanArterialPressure() {
        return meanArterialPressure;
    }

    public void setMeanArterialPressure(Integer meanArterialPressure) {
        this.meanArterialPressure = meanArterialPressure;
    }

    public Double getDopamineDose() {
        return dopamineDose;
    }

    public void setDopamineDose(Double dopamineDose) {
        this.dopamineDose = dopamineDose;
    }

    public Integer getGlasgowComaScale() {
        return glasgowComaScale;
    }

    public void setGlasgowComaScale(Integer glasgowComaScale) {
        this.glasgowComaScale = glasgowComaScale;
    }

    public Double getCreatinine() {
        return creatinine;
    }

    public void setCreatinine(Double creatinine) {
        this.creatinine = creatinine;
    }

    public Integer getUrineOutput() {
        return urineOutput;
    }

    public void setUrineOutput(Integer urineOutput) {
        this.urineOutput = urineOutput;
    }
}