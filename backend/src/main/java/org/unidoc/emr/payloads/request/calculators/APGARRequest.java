package org.unidoc.emr.payloads.request.calculators;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

/**
 * Request DTO for APGAR Score calculation
 * Assesses newborn health immediately after birth
 * Score range: 0-10 (5 criteria, 0-2 points each)
 */
@Data
@NoArgsConstructor
@AllArgsConstructor
public class APGARRequest {

    @NotNull(message = "Appearance (skin color) is required")
    @Min(value = 0, message = "Appearance must be 0-2")
    @Max(value = 2, message = "Appearance must be 0-2")
    private Integer appearance; // 0: Blue/pale, 1: Body pink extremities blue, 2: Completely pink

    @NotNull(message = "Pulse (heart rate) is required")
    @Min(value = 0, message = "Pulse must be 0-2")
    @Max(value = 2, message = "Pulse must be 0-2")
    private Integer pulse; // 0: Absent, 1: <100 bpm, 2: >100 bpm

    @NotNull(message = "Grimace (reflex irritability) is required")
    @Min(value = 0, message = "Grimace must be 0-2")
    @Max(value = 2, message = "Grimace must be 0-2")
    private Integer grimace; // 0: No response, 1: Grimace, 2: Cry/cough/sneeze

    @NotNull(message = "Activity (muscle tone) is required")
    @Min(value = 0, message = "Activity must be 0-2")
    @Max(value = 2, message = "Activity must be 0-2")
    private Integer activity; // 0: Limp, 1: Some flexion, 2: Active movement

    @NotNull(message = "Respiration is required")
    @Min(value = 0, message = "Respiration must be 0-2")
    @Max(value = 2, message = "Respiration must be 0-2")
    private Integer respiration; // 0: Absent, 1: Weak/irregular, 2: Strong cry

    public Integer getAppearance() {
        return appearance;
    }

    public void setAppearance(Integer appearance) {
        this.appearance = appearance;
    }

    public Integer getPulse() {
        return pulse;
    }

    public void setPulse(Integer pulse) {
        this.pulse = pulse;
    }

    public Integer getGrimace() {
        return grimace;
    }

    public void setGrimace(Integer grimace) {
        this.grimace = grimace;
    }

    public Integer getActivity() {
        return activity;
    }

    public void setActivity(Integer activity) {
        this.activity = activity;
    }

    public Integer getRespiration() {
        return respiration;
    }

    public void setRespiration(Integer respiration) {
        this.respiration = respiration;
    }
}