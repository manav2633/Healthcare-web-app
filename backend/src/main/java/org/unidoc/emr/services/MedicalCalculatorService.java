package org.unidoc.emr.services;

import org.springframework.stereotype.Service;
import org.unidoc.emr.models.ScoreResponse;
import org.unidoc.emr.payloads.request.calculators.*;

/**
 * Service class containing all medical calculator logic
 * Implements clinically validated formulas and interpretations
 */
@Service
public class MedicalCalculatorService {

    /**
     * Calculate NIHSS (National Institutes of Health Stroke Scale)
     * Range: 0-42
     */
    public ScoreResponse calculateNIHSS(NIHSSRequest request) {
        int score = request.getLevelOfConsciousness() +
                request.getLocQuestions() +
                request.getLocCommands() +
                request.getBestGaze() +
                request.getVisualFields() +
                request.getFacialPalsy() +
                request.getLeftArmMotor() +
                request.getRightArmMotor() +
                request.getLeftLegMotor() +
                request.getRightLegMotor() +
                request.getLimbAtaxia() +
                request.getSensory() +
                request.getLanguage() +
                request.getDysarthria() +
                request.getExtinctionInattention();

        String category;
        String interpretation;
        String riskLevel;

        if (score == 0) {
            category = "No Stroke Symptoms";
            interpretation = "No stroke symptoms detected. Patient shows no neurological deficits.";
            riskLevel = "NONE";
        } else if (score <= 4) {
            category = "Minor Stroke";
            interpretation = "Minor stroke detected. Patient may be a candidate for outpatient treatment. " +
                    "Consider thrombolysis if within appropriate time window and no contraindications exist.";
            riskLevel = "LOW";
        } else if (score <= 15) {
            category = "Moderate Stroke";
            interpretation = "Moderate stroke severity. Patient requires hospitalization and close monitoring. " +
                    "Consider thrombolysis or thrombectomy if eligible. Multidisciplinary stroke team involvement recommended.";
            riskLevel = "MODERATE";
        } else if (score <= 20) {
            category = "Moderate to Severe Stroke";
            interpretation = "Moderate to severe stroke. Immediate intensive care and neurological intervention required. "
                    +
                    "High priority for mechanical thrombectomy if large vessel occlusion present. " +
                    "Significant disability likely without aggressive treatment.";
            riskLevel = "HIGH";
        } else {
            category = "Severe Stroke";
            interpretation = "Severe stroke with extensive neurological deficits. Critical care required. " +
                    "Consider all available interventions including mechanical thrombectomy. " +
                    "Poor prognosis with high risk of mortality and severe disability. Palliative care discussion may be appropriate.";
            riskLevel = "CRITICAL";
        }

        return new ScoreResponse(String.valueOf(score), category, interpretation, riskLevel);
    }

    /**
     * Calculate CHA₂DS₂-VASc Score
     * Range: 0-9
     */
    public ScoreResponse calculateCHA2DS2VASc(CHA2DS2VAScRequest request) {
        int score = 0;

        if (request.getCongestiveHeartFailure())
            score += 1;
        if (request.getHypertension())
            score += 1;
        if (request.getDiabetes())
            score += 1;
        if (request.getStrokeTiaHistory())
            score += 2;
        if (request.getVascularDisease())
            score += 1;

        // Age scoring
        if (request.getAge() >= 75) {
            score += 2;
        } else if (request.getAge() >= 65) {
            score += 1;
        }

        // Sex category (female)
        if (request.getSex().equalsIgnoreCase("female") || request.getSex().equalsIgnoreCase("f")) {
            score += 1;
        }

        String category;
        String interpretation;
        String riskLevel;

        if (score == 0) {
            category = "Very Low Risk";
            interpretation = "Annual stroke risk: 0%. No anticoagulation recommended. " +
                    "Consider aspirin or no antithrombotic therapy.";
            riskLevel = "LOW";
        } else if (score == 1) {
            category = "Low Risk";
            interpretation = "Annual stroke risk: 1.3%. Consider anticoagulation, especially if male. " +
                    "For females with score of 1 (sex only), may consider no therapy or aspirin. " +
                    "Discuss risks and benefits with patient.";
            riskLevel = "LOW";
        } else if (score == 2) {
            category = "Moderate Risk";
            interpretation = "Annual stroke risk: 2.2%. Anticoagulation recommended. " +
                    "Benefits of oral anticoagulation likely outweigh bleeding risks. " +
                    "Consider DOACs (apixaban, rivaroxaban, dabigatran, edoxaban) or warfarin.";
            riskLevel = "MODERATE";
        } else {
            category = "High Risk";
            interpretation = String.format("Annual stroke risk: %s. Anticoagulation strongly recommended. " +
                    "Oral anticoagulation therapy is indicated unless contraindicated. " +
                    "DOACs preferred over warfarin in most cases. Regular monitoring required.",
                    score >= 9 ? ">15%" : (score >= 6 ? "9-15%" : "3-9%"));
            riskLevel = "HIGH";
        }

        return new ScoreResponse(String.valueOf(score), category, interpretation, riskLevel);
    }

    /**
     * Calculate HAS-BLED Score
     * Range: 0-9
     */
    public ScoreResponse calculateHASBLED(HASBLEDRequest request) {
        int score = 0;

        if (request.getHypertension())
            score += 1;
        if (request.getAbnormalRenalFunction())
            score += 1;
        if (request.getAbnormalLiverFunction())
            score += 1;
        if (request.getStrokeHistory())
            score += 1;
        if (request.getBleedingHistory())
            score += 1;
        if (request.getLabileINR())
            score += 1;
        if (request.getAge() > 65)
            score += 1;
        if (request.getMedicationUsage())
            score += 1;
        if (request.getAlcoholUse())
            score += 1;

        String category;
        String interpretation;
        String riskLevel;

        if (score <= 2) {
            category = "Low Bleeding Risk";
            interpretation = "Annual major bleeding risk: 1-2%. Relatively low bleeding risk. " +
                    "Anticoagulation can be safely initiated if indicated. " +
                    "Standard monitoring and follow-up recommended.";
            riskLevel = "LOW";
        } else if (score == 3) {
            category = "Moderate Bleeding Risk";
            interpretation = "Annual major bleeding risk: 3-4%. Moderate bleeding risk. " +
                    "Anticoagulation can still be considered if stroke risk outweighs bleeding risk. " +
                    "Address modifiable risk factors. More frequent monitoring recommended.";
            riskLevel = "MODERATE";
        } else {
            category = "High Bleeding Risk";
            interpretation = "Annual major bleeding risk: >4%. High bleeding risk. " +
                    "Anticoagulation requires careful consideration and risk-benefit analysis. " +
                    "Aggressively address modifiable risk factors (hypertension, alcohol use, labile INR). " +
                    "Consider more frequent monitoring and patient education. " +
                    "May consider left atrial appendage closure in select cases.";
            riskLevel = "HIGH";
        }

        return new ScoreResponse(String.valueOf(score), category, interpretation, riskLevel);
    }

    /**
     * Calculate Wells Score for DVT
     * Range: -2 to 8
     */
    public ScoreResponse calculateWellsDVT(WellsDVTRequest request) {
        int score = 0;

        if (request.getActiveCancer())
            score += 1;
        if (request.getParalysisParesis())
            score += 1;
        if (request.getBedridden())
            score += 1;
        if (request.getLocalizedTenderness())
            score += 1;
        if (request.getEntireLegSwollen())
            score += 1;
        if (request.getCalfSwelling())
            score += 1;
        if (request.getPittingEdema())
            score += 1;
        if (request.getCollateralVeins())
            score += 1;
        if (request.getPreviousDVT())
            score += 1;
        if (request.getAlternativeDiagnosis())
            score -= 2;

        String category;
        String interpretation;
        String riskLevel;

        if (score <= 0) {
            category = "Low Probability";
            interpretation = "DVT probability: 5%. Low likelihood of DVT. " +
                    "Consider D-dimer testing. If D-dimer negative, DVT can be safely ruled out. " +
                    "If D-dimer positive, proceed with compression ultrasonography.";
            riskLevel = "LOW";
        } else if (score <= 2) {
            category = "Moderate Probability";
            interpretation = "DVT probability: 17%. Moderate likelihood of DVT. " +
                    "Recommend D-dimer testing and/or compression ultrasonography. " +
                    "If ultrasound negative but high clinical suspicion, consider repeat ultrasound in 5-7 days.";
            riskLevel = "MODERATE";
        } else {
            category = "High Probability";
            interpretation = "DVT probability: 53%. High likelihood of DVT. " +
                    "Proceed directly to compression ultrasonography. " +
                    "Consider empiric anticoagulation while awaiting imaging if no contraindications. " +
                    "If ultrasound negative but score remains high, consider repeat ultrasound or venography.";
            riskLevel = "HIGH";
        }

        return new ScoreResponse(String.valueOf(score), category, interpretation, riskLevel);
    }

    /**
     * Calculate qSOFA (Quick SOFA) Score
     * Range: 0-3
     */
    public ScoreResponse calculateQSOFA(QSOFARequest request) {
        int score = 0;

        if (request.getRespiratoryRate() >= 22)
            score += 1;
        if (request.getSystolicBP() <= 100)
            score += 1;
        if (request.getAlteredMentation())
            score += 1;

        String category;
        String interpretation;
        String riskLevel;

        if (score < 2) {
            category = "Low Risk";
            interpretation = "Low risk for sepsis-related complications. " +
                    "Continue monitoring. If infection suspected, obtain cultures and consider antibiotics. " +
                    "qSOFA should not replace clinical judgment.";
            riskLevel = "LOW";
        } else {
            category = "High Risk";
            interpretation = "High risk for sepsis-related complications and mortality. " +
                    "Immediate evaluation for organ dysfunction required. " +
                    "Calculate full SOFA score. Obtain lactate, blood cultures, and other labs. " +
                    "Initiate sepsis bundle: IV fluids, broad-spectrum antibiotics within 1 hour, " +
                    "vasopressors if needed. Consider ICU admission.";
            riskLevel = "HIGH";
        }

        return new ScoreResponse(String.valueOf(score), category, interpretation, riskLevel);
    }

    /**
     * Calculate SOFA (Sequential Organ Failure Assessment) Score
     * Range: 0-24
     */
    public ScoreResponse calculateSOFA(SOFARequest request) {
        int score = 0;

        // Respiratory (PaO2/FiO2)
        if (request.getPao2Fio2Ratio() < 100)
            score += 4;
        else if (request.getPao2Fio2Ratio() < 200)
            score += 3;
        else if (request.getPao2Fio2Ratio() < 300)
            score += 2;
        else if (request.getPao2Fio2Ratio() < 400)
            score += 1;

        // Coagulation (Platelets)
        if (request.getPlatelets() < 20)
            score += 4;
        else if (request.getPlatelets() < 50)
            score += 3;
        else if (request.getPlatelets() < 100)
            score += 2;
        else if (request.getPlatelets() < 150)
            score += 1;

        // Liver (Bilirubin)
        if (request.getBilirubin() >= 12.0)
            score += 4;
        else if (request.getBilirubin() >= 6.0)
            score += 3;
        else if (request.getBilirubin() >= 2.0)
            score += 2;
        else if (request.getBilirubin() >= 1.2)
            score += 1;

        // Cardiovascular (MAP and vasopressors)
        if (request.getDopamineDose() > 15 || request.getMeanArterialPressure() < 70)
            score += 4;
        else if (request.getDopamineDose() > 5)
            score += 3;
        else if (request.getDopamineDose() > 0)
            score += 2;
        else if (request.getMeanArterialPressure() < 70)
            score += 1;

        // CNS (Glasgow Coma Scale)
        if (request.getGlasgowComaScale() < 6)
            score += 4;
        else if (request.getGlasgowComaScale() < 10)
            score += 3;
        else if (request.getGlasgowComaScale() < 13)
            score += 2;
        else if (request.getGlasgowComaScale() < 15)
            score += 1;

        // Renal (Creatinine and urine output)
        if (request.getCreatinine() >= 5.0 || request.getUrineOutput() < 200)
            score += 4;
        else if (request.getCreatinine() >= 3.5 || request.getUrineOutput() < 500)
            score += 3;
        else if (request.getCreatinine() >= 2.0)
            score += 2;
        else if (request.getCreatinine() >= 1.2)
            score += 1;

        String category;
        String interpretation;
        String riskLevel;

        if (score < 2) {
            category = "No Organ Dysfunction";
            interpretation = "Mortality risk: <10%. No significant organ dysfunction. " +
                    "Continue standard monitoring and treatment.";
            riskLevel = "LOW";
        } else if (score <= 6) {
            category = "Mild Organ Dysfunction";
            interpretation = "Mortality risk: 10-20%. Mild organ dysfunction present. " +
                    "Close monitoring required. Address underlying causes. " +
                    "Consider ICU consultation if deteriorating.";
            riskLevel = "MODERATE";
        } else if (score <= 12) {
            category = "Moderate Organ Dysfunction";
            interpretation = "Mortality risk: 40-50%. Moderate organ dysfunction. " +
                    "ICU admission recommended. Aggressive supportive care needed. " +
                    "Multi-organ support may be required.";
            riskLevel = "HIGH";
        } else {
            category = "Severe Organ Dysfunction";
            interpretation = "Mortality risk: >80%. Severe multi-organ dysfunction. " +
                    "Critical care required. Consider all available interventions. " +
                    "Prognosis is poor. Family discussion regarding goals of care may be appropriate.";
            riskLevel = "CRITICAL";
        }

        return new ScoreResponse(String.valueOf(score), category, interpretation, riskLevel);
    }

    /**
     * Calculate GCS (Glasgow Coma Scale)
     * Range: 3-15
     */
    public ScoreResponse calculateGCS(GCSRequest request) {
        int score = request.getEyeOpening() +
                request.getVerbalResponse() +
                request.getMotorResponse();

        String category;
        String interpretation;
        String riskLevel;

        if (score >= 14) {
            category = "Mild Impairment";
            interpretation = "Mild or no impairment of consciousness. " +
                    "Patient is alert and oriented. Standard monitoring appropriate.";
            riskLevel = "LOW";
        } else if (score >= 9) {
            category = "Moderate Impairment";
            interpretation = "Moderate impairment of consciousness. " +
                    "Close neurological monitoring required. Consider CT scan if trauma or acute change. " +
                    "Frequent reassessment needed.";
            riskLevel = "MODERATE";
        } else {
            category = "Severe Impairment";
            interpretation = "Severe impairment of consciousness. Coma state. " +
                    "Immediate intervention required. Secure airway (GCS ≤8 typically requires intubation). " +
                    "Urgent neuroimaging. ICU admission. Investigate and treat underlying cause.";
            riskLevel = "CRITICAL";
        }

        return new ScoreResponse(String.valueOf(score), category, interpretation, riskLevel);
    }

    /**
     * Calculate CURB-65 Score
     * Range: 0-5
     */
    public ScoreResponse calculateCURB65(CURB65Request request) {
        int score = 0;

        if (request.getConfusion())
            score += 1;
        if (request.getBun() > 19)
            score += 1;
        if (request.getRespiratoryRate() >= 30)
            score += 1;
        if (request.getSystolicBP() < 90 || request.getDiastolicBP() <= 60)
            score += 1;
        if (request.getAge() >= 65)
            score += 1;

        String category;
        String interpretation;
        String riskLevel;

        if (score <= 1) {
            category = "Low Risk";
            interpretation = "30-day mortality risk: <3%. Low severity pneumonia. " +
                    "Suitable for outpatient treatment in most cases. " +
                    "Oral antibiotics appropriate. Close outpatient follow-up in 48-72 hours.";
            riskLevel = "LOW";
        } else if (score == 2) {
            category = "Moderate Risk";
            interpretation = "30-day mortality risk: 9%. Moderate severity pneumonia. " +
                    "Consider short hospitalization or intensive outpatient monitoring. " +
                    "May require IV antibiotics initially. Clinical judgment important.";
            riskLevel = "MODERATE";
        } else {
            category = "High Risk";
            interpretation = String.format("30-day mortality risk: %s. Severe pneumonia. " +
                    "Hospitalization required. Consider ICU admission for scores ≥4. " +
                    "IV antibiotics, oxygen therapy, and close monitoring essential. " +
                    "May require respiratory support.",
                    score >= 4 ? "15-40%" : "15%");
            riskLevel = "HIGH";
        }

        return new ScoreResponse(String.valueOf(score), category, interpretation, riskLevel);
    }

    /**
     * Calculate APGAR Score
     * Range: 0-10
     */
    public ScoreResponse calculateAPGAR(APGARRequest request) {
        int score = request.getAppearance() +
                request.getPulse() +
                request.getGrimace() +
                request.getActivity() +
                request.getRespiration();

        String category;
        String interpretation;
        String riskLevel;

        if (score >= 7) {
            category = "Normal";
            interpretation = "Newborn is in good health. " +
                    "Routine post-delivery care appropriate. Continue standard monitoring.";
            riskLevel = "LOW";
        } else if (score >= 4) {
            category = "Moderately Abnormal";
            interpretation = "Newborn requires medical attention. " +
                    "Stimulation, oxygen, and airway clearance may be needed. " +
                    "Close monitoring required. Reassess APGAR at 5 and 10 minutes.";
            riskLevel = "MODERATE";
        } else {
            category = "Critically Low";
            interpretation = "Newborn is in critical condition. " +
                    "Immediate resuscitation required. Full neonatal resuscitation protocol. " +
                    "Prepare for advanced airway management, chest compressions, medications. " +
                    "NICU admission likely needed.";
            riskLevel = "CRITICAL";
        }

        return new ScoreResponse(String.valueOf(score), category, interpretation, riskLevel);
    }

    /**
     * Calculate Framingham Risk Score
     * Returns 10-year cardiovascular disease risk percentage
     */
    public ScoreResponse calculateFramingham(FraminghamRequest request) {
        int points = 0;
        boolean isMale = request.getSex().equalsIgnoreCase("male") || request.getSex().equalsIgnoreCase("m");

        // Age points
        if (isMale) {
            if (request.getAge() >= 70)
                points += 11;
            else if (request.getAge() >= 60)
                points += 10;
            else if (request.getAge() >= 50)
                points += 8;
            else if (request.getAge() >= 40)
                points += 5;
            else
                points += 2;
        } else {
            if (request.getAge() >= 70)
                points += 16;
            else if (request.getAge() >= 60)
                points += 13;
            else if (request.getAge() >= 50)
                points += 10;
            else if (request.getAge() >= 40)
                points += 7;
            else
                points += 4;
        }

        // Total cholesterol points
        if (isMale) {
            if (request.getTotalCholesterol() >= 280)
                points += 3;
            else if (request.getTotalCholesterol() >= 240)
                points += 2;
            else if (request.getTotalCholesterol() >= 200)
                points += 1;
        } else {
            if (request.getTotalCholesterol() >= 280)
                points += 4;
            else if (request.getTotalCholesterol() >= 240)
                points += 2;
            else if (request.getTotalCholesterol() >= 200)
                points += 1;
        }

        // HDL points
        if (request.getHdlCholesterol() >= 60)
            points -= 1;
        else if (request.getHdlCholesterol() < 40)
            points += 2;
        else if (request.getHdlCholesterol() < 50)
            points += 1;

        // Blood pressure points
        if (request.getOnBPTreatment()) {
            if (request.getSystolicBP() >= 160)
                points += 2;
            else if (request.getSystolicBP() >= 120)
                points += 1;
        } else {
            if (request.getSystolicBP() >= 160)
                points += 1;
        }

        // Smoking
        if (request.getSmoker())
            points += (isMale ? 2 : 3);

        // Diabetes
        if (request.getDiabetic())
            points += (isMale ? 2 : 4);

        // Calculate risk percentage
        double riskPercentage;
        if (isMale) {
            if (points < 0)
                riskPercentage = 1;
            else if (points <= 4)
                riskPercentage = 2;
            else if (points <= 6)
                riskPercentage = 4;
            else if (points <= 8)
                riskPercentage = 7;
            else if (points <= 10)
                riskPercentage = 11;
            else if (points <= 12)
                riskPercentage = 17;
            else if (points <= 14)
                riskPercentage = 25;
            else
                riskPercentage = 30;
        } else {
            if (points < 9)
                riskPercentage = 1;
            else if (points <= 12)
                riskPercentage = 2;
            else if (points <= 14)
                riskPercentage = 4;
            else if (points <= 16)
                riskPercentage = 7;
            else if (points <= 18)
                riskPercentage = 11;
            else if (points <= 20)
                riskPercentage = 17;
            else if (points <= 22)
                riskPercentage = 25;
            else
                riskPercentage = 30;
        }

        String category;
        String interpretation;
        String riskLevel;

        if (riskPercentage < 10) {
            category = "Low Risk";
            interpretation = String.format("10-year cardiovascular disease risk: %.1f%%. Low risk. " +
                    "Focus on lifestyle modifications: healthy diet, regular exercise, smoking cessation. " +
                    "Statin therapy generally not recommended unless LDL >190 mg/dL.", riskPercentage);
            riskLevel = "LOW";
        } else if (riskPercentage < 20) {
            category = "Intermediate Risk";
            interpretation = String.format("10-year cardiovascular disease risk: %.1f%%. Intermediate risk. " +
                    "Lifestyle modifications essential. Consider statin therapy, especially if LDL >130 mg/dL. " +
                    "Aspirin may be considered. Address all modifiable risk factors aggressively.", riskPercentage);
            riskLevel = "MODERATE";
        } else {
            category = "High Risk";
            interpretation = String.format("10-year cardiovascular disease risk: %.1f%%. High risk. " +
                    "Aggressive risk factor modification required. Statin therapy strongly recommended. " +
                    "Consider aspirin therapy. Intensive lifestyle changes and possibly additional medications needed. "
                    +
                    "Regular cardiovascular monitoring essential.", riskPercentage);
            riskLevel = "HIGH";
        }

        return new ScoreResponse(String.format("%.1f%%", riskPercentage), category, interpretation, riskLevel);
    }

    /**
     * Calculate PERC (Pulmonary Embolism Rule-out Criteria)
     * Range: 0-8 criteria
     */
    public ScoreResponse calculatePERC(PERCRequest request) {
        int score = 0;

        if (request.getAge() >= 50)
            score += 1;
        if (request.getHeartRate() >= 100)
            score += 1;
        if (request.getOxygenSaturation() < 95)
            score += 1;
        if (request.getUnilateralLegSwelling())
            score += 1;
        if (request.getHemoptysis())
            score += 1;
        if (request.getRecentSurgeryTrauma())
            score += 1;
        if (request.getPriorPEorDVT())
            score += 1;
        if (request.getHormoneUse())
            score += 1;

        String category;
        String interpretation;
        String riskLevel;

        if (score == 0) {
            category = "PERC Negative";
            interpretation = "All PERC criteria absent. Pulmonary embolism prevalence <2% in low-risk patients. " +
                    "No further testing for PE required if clinical suspicion is low. " +
                    "PERC rule is only valid for low-risk patients (physician gestalt <15% probability). " +
                    "Consider alternative diagnoses.";
            riskLevel = "LOW";
        } else {
            category = "PERC Positive";
            interpretation = String.format("%d PERC criteria present. Cannot rule out pulmonary embolism. " +
                    "Further diagnostic workup required. " +
                    "Calculate Wells Score for PE or use age-adjusted D-dimer. " +
                    "Consider CT pulmonary angiography based on clinical probability. " +
                    "Do not use PERC rule alone to exclude PE in moderate or high-risk patients.", score);
            riskLevel = score >= 4 ? "HIGH" : "MODERATE";
        }

        return new ScoreResponse(String.valueOf(score), category, interpretation, riskLevel);
    }
}
