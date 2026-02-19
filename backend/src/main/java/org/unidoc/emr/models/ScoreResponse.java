package org.unidoc.emr.models;

/**
 * Standard response model for all medical calculator scores
 * Used across all calculator endpoints to provide consistent response format
 */
public class ScoreResponse {

    /**
     * The calculated numerical score or result
     */
    private String score;

    /**
     * The category or classification of the score (e.g., "Low Risk", "Moderate", "Severe")
     */
    private String category;

    /**
     * Detailed clinical interpretation and recommendations
     */
    private String interpretation;

    /**
     * Risk level assessment (e.g., "LOW", "MODERATE", "HIGH", "CRITICAL")
     */
    private String riskLevel;

    /**
     * No-args constructor
     * Required for Jackson / Spring
     */
    public ScoreResponse() {
    }

    /**
     * All-args constructor
     * Used across services and controllers
     */
    public ScoreResponse(
            String score,
            String category,
            String interpretation,
            String riskLevel
    ) {
        this.score = score;
        this.category = category;
        this.interpretation = interpretation;
        this.riskLevel = riskLevel;
    }

    // ---------- Getters & Setters ----------

    public String getScore() {
        return score;
    }

    public void setScore(String score) {
        this.score = score;
    }

    public String getCategory() {
        return category;
    }

    public void setCategory(String category) {
        this.category = category;
    }

    public String getInterpretation() {
        return interpretation;
    }

    public void setInterpretation(String interpretation) {
        this.interpretation = interpretation;
    }

    public String getRiskLevel() {
        return riskLevel;
    }

    public void setRiskLevel(String riskLevel) {
        this.riskLevel = riskLevel;
    }
}
