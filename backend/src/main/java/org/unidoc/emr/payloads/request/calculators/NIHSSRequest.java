package org.unidoc.emr.payloads.request.calculators;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

/**
 * Request DTO for NIHSS (National Institutes of Health Stroke Scale)
 * calculation
 * Total score range: 0-42
 * 13 parameters assessing stroke severity
 */
@Data
@NoArgsConstructor
@AllArgsConstructor
public class NIHSSRequest {

    @NotNull(message = "Level of consciousness is required")
    @Min(value = 0, message = "Level of consciousness must be 0-3")
    @Max(value = 3, message = "Level of consciousness must be 0-3")
    private Integer levelOfConsciousness; // 0-3

    @NotNull(message = "LOC questions is required")
    @Min(value = 0, message = "LOC questions must be 0-2")
    @Max(value = 2, message = "LOC questions must be 0-2")
    private Integer locQuestions; // 0-2

    @NotNull(message = "LOC commands is required")
    @Min(value = 0, message = "LOC commands must be 0-2")
    @Max(value = 2, message = "LOC commands must be 0-2")
    private Integer locCommands; // 0-2

    @NotNull(message = "Best gaze is required")
    @Min(value = 0, message = "Best gaze must be 0-2")
    @Max(value = 2, message = "Best gaze must be 0-2")
    private Integer bestGaze; // 0-2

    @NotNull(message = "Visual fields is required")
    @Min(value = 0, message = "Visual fields must be 0-3")
    @Max(value = 3, message = "Visual fields must be 0-3")
    private Integer visualFields; // 0-3

    @NotNull(message = "Facial palsy is required")
    @Min(value = 0, message = "Facial palsy must be 0-3")
    @Max(value = 3, message = "Facial palsy must be 0-3")
    private Integer facialPalsy; // 0-3

    @NotNull(message = "Left arm motor is required")
    @Min(value = 0, message = "Left arm motor must be 0-4")
    @Max(value = 4, message = "Left arm motor must be 0-4")
    private Integer leftArmMotor; // 0-4

    @NotNull(message = "Right arm motor is required")
    @Min(value = 0, message = "Right arm motor must be 0-4")
    @Max(value = 4, message = "Right arm motor must be 0-4")
    private Integer rightArmMotor; // 0-4

    @NotNull(message = "Left leg motor is required")
    @Min(value = 0, message = "Left leg motor must be 0-4")
    @Max(value = 4, message = "Left leg motor must be 0-4")
    private Integer leftLegMotor; // 0-4

    @NotNull(message = "Right leg motor is required")
    @Min(value = 0, message = "Right leg motor must be 0-4")
    @Max(value = 4, message = "Right leg motor must be 0-4")
    private Integer rightLegMotor; // 0-4

    @NotNull(message = "Limb ataxia is required")
    @Min(value = 0, message = "Limb ataxia must be 0-2")
    @Max(value = 2, message = "Limb ataxia must be 0-2")
    private Integer limbAtaxia; // 0-2

    @NotNull(message = "Sensory is required")
    @Min(value = 0, message = "Sensory must be 0-2")
    @Max(value = 2, message = "Sensory must be 0-2")
    private Integer sensory; // 0-2

    @NotNull(message = "Language is requgetVisualFieldsired")
    @Min(value = 0, message = "Language must be 0-3")
    @Max(value = 3, message = "Language must be 0-3")
    private Integer language; // 0-3

    @NotNull(message = "Dysarthria is required")
    @Min(value = 0, message = "Dysarthria must be 0-2")
    @Max(value = 2, message = "Dysarthria must be 0-2")
    private Integer dysarthria; // 0-2

    @NotNull(message = "Extinction and inattention is required")
    @Min(value = 0, message = "Extinction and inattention must be 0-2")
    @Max(value = 2, message = "Extinction and inattention must be 0-2")
    private Integer extinctionInattention; // 0-2

    public Integer getLevelOfConsciousness() {
        return levelOfConsciousness;
    }

    public void setLevelOfConsciousness(Integer levelOfConsciousness) {
        this.levelOfConsciousness = levelOfConsciousness;
    }

    public Integer getLocQuestions() {
        return locQuestions;
    }

    public void setLocQuestions(Integer locQuestions) {
        this.locQuestions = locQuestions;
    }

    public Integer getLocCommands() {
        return locCommands;
    }

    public void setLocCommands(Integer locCommands) {
        this.locCommands = locCommands;
    }

    public Integer getBestGaze() {
        return bestGaze;
    }

    public void setBestGaze(Integer bestGaze) {
        this.bestGaze = bestGaze;
    }

    public Integer getVisualFields() {
        return visualFields;
    }

    public void setVisualFields(Integer visualFields) {
        this.visualFields = visualFields;
    }

    public Integer getFacialPalsy() {
        return facialPalsy;
    }

    public void setFacialPalsy(Integer facialPalsy) {
        this.facialPalsy = facialPalsy;
    }

    public Integer getLeftArmMotor() {
        return leftArmMotor;
    }

    public void setLeftArmMotor(Integer leftArmMotor) {
        this.leftArmMotor = leftArmMotor;
    }

    public Integer getRightArmMotor() {
        return rightArmMotor;
    }

    public void setRightArmMotor(Integer rightArmMotor) {
        this.rightArmMotor = rightArmMotor;
    }

    public Integer getLeftLegMotor() {
        return leftLegMotor;
    }

    public void setLeftLegMotor(Integer leftLegMotor) {
        this.leftLegMotor = leftLegMotor;
    }

    public Integer getRightLegMotor() {
        return rightLegMotor;
    }

    public void setRightLegMotor(Integer rightLegMotor) {
        this.rightLegMotor = rightLegMotor;
    }

    public Integer getLimbAtaxia() {
        return limbAtaxia;
    }

    public void setLimbAtaxia(Integer limbAtaxia) {
        this.limbAtaxia = limbAtaxia;
    }

    public Integer getSensory() {
        return sensory;
    }

    public void setSensory(Integer sensory) {
        this.sensory = sensory;
    }

    public Integer getLanguage() {
        return language;
    }

    public void setLanguage(Integer language) {
        this.language = language;
    }

    public Integer getDysarthria() {
        return dysarthria;
    }

    public void setDysarthria(Integer dysarthria) {
        this.dysarthria = dysarthria;
    }

    public Integer getExtinctionInattention() {
        return extinctionInattention;
    }

    public void setExtinctionInattention(Integer extinctionInattention) {
        this.extinctionInattention = extinctionInattention;
    }
}