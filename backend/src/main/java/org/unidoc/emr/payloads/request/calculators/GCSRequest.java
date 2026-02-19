package org.unidoc.emr.payloads.request.calculators;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

/**
 * Request DTO for GCS (Glasgow Coma Scale) calculation
 * Assesses level of consciousness
 * Score range: 3-15
 */
@Data
@NoArgsConstructor
@AllArgsConstructor
public class GCSRequest {

    @NotNull(message = "Eye opening response is required")
    @Min(value = 0, message = "Eye opening must be 0-4")
    @Max(value = 4, message = "Eye opening must be 0-4")
    private Integer eyeOpening; // 1-4: None, To pain, To speech, Spontaneous

    @NotNull(message = "Verbal response is required")
    @Min(value = 0, message = "Verbal response must be 0-5")
    @Max(value = 5, message = "Verbal response must be 0-5")
    private Integer verbalResponse; // 1-5: None, Incomprehensible, Inappropriate, Confused, Oriented

    @NotNull(message = "Motor response is required")
    @Min(value = 0, message = "Motor response must be 0-6")
    @Max(value = 6, message = "Motor response must be 0-6")
    private Integer motorResponse; // 0-6: None, Extension, Abnormal flexion, Flexion withdrawal, Localizes pain, Obeys commands

    public Integer getEyeOpening() {
        return eyeOpening;
    }

    public void setEyeOpening(Integer eyeOpening) {
        this.eyeOpening = eyeOpening;
    }

    public Integer getVerbalResponse() {
        return verbalResponse;
    }

    public void setVerbalResponse(Integer verbalResponse) {
        this.verbalResponse = verbalResponse;
    }

    public Integer getMotorResponse() {
        return motorResponse;
    }

    public void setMotorResponse(Integer motorResponse) {
        this.motorResponse = motorResponse;
    }
}