package org.unidoc.emr.payloads.request.calculators;

import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

/**
 * Request DTO for Wells Score for DVT calculation
 * Assesses probability of deep vein thrombosis
 * Score range: -2 to 8
 */
@Data
@NoArgsConstructor
@AllArgsConstructor
public class WellsDVTRequest {

    @NotNull(message = "Active cancer status is required")
    private Boolean activeCancer; // 1 point

    @NotNull(message = "Paralysis/paresis status is required")
    private Boolean paralysisParesis; // 1 point

    @NotNull(message = "Bedridden status is required")
    private Boolean bedridden; // 1 point (recently bedridden >3 days or major surgery within 12 weeks)

    @NotNull(message = "Localized tenderness status is required")
    private Boolean localizedTenderness; // 1 point

    @NotNull(message = "Entire leg swollen status is required")
    private Boolean entireLegSwollen; // 1 point

    @NotNull(message = "Calf swelling status is required")
    private Boolean calfSwelling; // 1 point (>3cm compared to other leg)

    @NotNull(message = "Pitting edema status is required")
    private Boolean pittingEdema; // 1 point

    @NotNull(message = "Collateral superficial veins status is required")
    private Boolean collateralVeins; // 1 point

    @NotNull(message = "Previous DVT status is required")
    private Boolean previousDVT; // 1 point

    @NotNull(message = "Alternative diagnosis status is required")
    private Boolean alternativeDiagnosis; // -2 points (as likely or more likely than DVT)

    public Boolean getActiveCancer() {
        return activeCancer;
    }

    public void setActiveCancer(Boolean activeCancer) {
        this.activeCancer = activeCancer;
    }

    public Boolean getParalysisParesis() {
        return paralysisParesis;
    }

    public void setParalysisParesis(Boolean paralysisParesis) {
        this.paralysisParesis = paralysisParesis;
    }

    public Boolean getBedridden() {
        return bedridden;
    }

    public void setBedridden(Boolean bedridden) {
        this.bedridden = bedridden;
    }

    public Boolean getLocalizedTenderness() {
        return localizedTenderness;
    }

    public void setLocalizedTenderness(Boolean localizedTenderness) {
        this.localizedTenderness = localizedTenderness;
    }

    public Boolean getEntireLegSwollen() {
        return entireLegSwollen;
    }

    public void setEntireLegSwollen(Boolean entireLegSwollen) {
        this.entireLegSwollen = entireLegSwollen;
    }

    public Boolean getCalfSwelling() {
        return calfSwelling;
    }

    public void setCalfSwelling(Boolean calfSwelling) {
        this.calfSwelling = calfSwelling;
    }

    public Boolean getPittingEdema() {
        return pittingEdema;
    }

    public void setPittingEdema(Boolean pittingEdema) {
        this.pittingEdema = pittingEdema;
    }

    public Boolean getCollateralVeins() {
        return collateralVeins;
    }

    public void setCollateralVeins(Boolean collateralVeins) {
        this.collateralVeins = collateralVeins;
    }

    public Boolean getPreviousDVT() {
        return previousDVT;
    }

    public void setPreviousDVT(Boolean previousDVT) {
        this.previousDVT = previousDVT;
    }

    public Boolean getAlternativeDiagnosis() {
        return alternativeDiagnosis;
    }

    public void setAlternativeDiagnosis(Boolean alternativeDiagnosis) {
        this.alternativeDiagnosis = alternativeDiagnosis;
    }
}