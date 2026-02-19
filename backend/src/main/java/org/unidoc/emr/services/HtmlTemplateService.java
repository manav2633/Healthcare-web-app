package org.unidoc.emr.services;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.core.io.ClassPathResource;
import org.springframework.stereotype.Service;
import com.openhtmltopdf.pdfboxout.PdfRendererBuilder;
import org.unidoc.emr.controllers.PdfController.*;
import java.io.IOException;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.util.Base64;
import java.util.List;
import java.util.Map;
import org.unidoc.emr.utils.DischargeSummaryBuilder.ConsultationDetail;
import org.unidoc.emr.utils.DischargeSummaryBuilder.DischargeSummaryRequest;
import org.unidoc.emr.utils.DischargeSummaryBuilder.HomeMedication;
import org.unidoc.emr.utils.DischargeSummaryBuilder.InvestigationHistory;
import org.unidoc.emr.utils.DischargeSummaryBuilder.MedicationHistory;
import org.unidoc.emr.models.PatientVaccination;
import org.unidoc.emr.models.PatientVaccinationSummary;

@Service
public class HtmlTemplateService {

    private static final Logger logger = LoggerFactory.getLogger(HtmlTemplateService.class);

    // ========== CONSULTATION NOTE METHODS (EXISTING) ==========

    public String generateConsultationNotePdfBase64(PdfGenerationRequest req) throws Exception {
        return generateConsultationNotePdfBase64(req, false, null, null, null, null);
    }

    public String generateConsultationNotePdfBase64(
            PdfGenerationRequest req,
            Boolean isLetterHeadAvailable,
            Integer letterHeadUpperMargin,
            Integer letterHeadBottomMargin,
            String logo,
            Map<String, Boolean> customDesignPreference) throws Exception {

        String templatePath = "htmlTemplates/basic_consultation_note.html";
        String htmlTemplate = loadTemplate(templatePath);
        String filledHtml = fillConsultationNoteTemplate(
                htmlTemplate,
                req,
                isLetterHeadAvailable != null ? isLetterHeadAvailable : false,
                letterHeadUpperMargin,
                letterHeadBottomMargin,
                logo,
                customDesignPreference);
        return htmlToPdfBase64(filledHtml);
    }

    private String fillConsultationNoteTemplate(
            String template,
            PdfGenerationRequest req,
            boolean isLetterHeadAvailable,
            Integer letterHeadUpperMargin,
            Integer letterHeadBottomMargin,
            String logo,
            Map<String, Boolean> customDesignPreference) {

        String html = template;

        html = applyHeaderFooterVisibility(html, isLetterHeadAvailable, letterHeadUpperMargin, letterHeadBottomMargin);

        html = html.replace("{{PATIENT_NAME}}", escape(getText(req.getName())));
        html = html.replace("{{PATIENT_AGE}}", escape(getText(req.getAge())));
        html = html.replace("{{PATIENT_GENDER}}", escape(getText(req.getGender())));
        html = html.replace("{{MRN}}", escape(getText(req.getMrn())));
        html = html.replace("{{MOBILE}}", escape(getText(req.getMobNo())));
        html = html.replace("{{DATE}}", escape(getText(req.getDate())));
        html = html.replace("{{DOCTOR_NAME}}", escape(getText(req.getDoctorName())));
        html = html.replace("{{DOCTOR_SPECIALTY}}", escape(getText(req.getDoctorSpecialty())));
        html = html.replace("{{DOCTOR_CONTACT}}", escape(getText(req.getDoctorContact())));
        html = html.replace("{{DOCTOR_EMAIL}}", escape(getText(req.getDoctorEmail())));
        html = html.replace("{{DOCTOR_REGISTRATION}}", escape(getText(req.getDoctorRegistration())));

        html = applySectionVisibility(html, "CHIEF_COMPLAINT", req.getChiefComplaint(), customDesignPreference);
        html = applySectionVisibility(html, "CLINICAL_SUMMARY", req.getClinicalSummary(), customDesignPreference);
        html = applySectionVisibility(html, "DIAGNOSIS", req.getDiagnose(), customDesignPreference);
        html = applySectionVisibility(html, "FOLLOW_UP", req.getFollowUp(), customDesignPreference);

        // Investigations
        String investigations = req.getInvestigation();
        if (shouldShowSection("INVESTIGATIONS", customDesignPreference) && hasText(investigations)) {
            String[] parts = investigations.split("\\s*\\|\\s*");
            StringBuilder sb = new StringBuilder();
            sb.append("<div style=\"line-height: 1.8em;\">");
            for (int i = 0; i < parts.length; i++) {
                if (i > 0) {
                    sb.append(" <strong style=\"font-size: 14px;\">|</strong> ");
                }
                sb.append(escape(parts[i].trim()));
            }
            sb.append("</div>");
            html = html.replace("{{INVESTIGATIONS}}", sb.toString());
            html = html.replace("<!-- INVESTIGATIONS_SECTION_START -->", "");
            html = html.replace("<!-- INVESTIGATIONS_SECTION_END -->", "");
        } else {
            html = hideSectionBlock(html, "INVESTIGATIONS_SECTION");
        }

        // Advice
        String advice = req.getAdvice();
        if (shouldShowSection("ADVICE", customDesignPreference) && hasText(advice)) {
            String[] parts = advice.split("\\s*\\|\\s*");
            StringBuilder sb = new StringBuilder();
            sb.append("<div style=\"line-height: 1.8em;\">");
            for (int i = 0; i < parts.length; i++) {
                if (i > 0) {
                    sb.append(" <strong style=\"font-size: 14px;\">|</strong> ");
                }
                sb.append(escape(parts[i].trim()));
            }
            sb.append("</div>");
            html = html.replace("{{ADVICE}}", sb.toString());
            html = html.replace("<!-- ADVICE_SECTION_START -->", "");
            html = html.replace("<!-- ADVICE_SECTION_END -->", "");
        } else {
            html = hideSectionBlock(html, "ADVICE_SECTION");
        }

        // Vitals
        if (shouldShowSection("VITALS", customDesignPreference)) {
            String vitalsContent = generateVitalsRows(req.getVitals());
            boolean hasVitals = vitalsContent != null && !vitalsContent.contains("<span class=\"empty\">");
            if (hasVitals) {
                html = html.replace("{{VITALS_ROWS}}", vitalsContent);
                html = html.replace("<!-- VITALS_SECTION_START -->", "");
                html = html.replace("<!-- VITALS_SECTION_END -->", "");
            } else {
                html = hideSectionBlock(html, "VITALS_SECTION");
            }
        } else {
            html = hideSectionBlock(html, "VITALS_SECTION");
        }

        // Physical Examination
        if (shouldShowSection("PHYSICAL_EXAM", customDesignPreference)) {
            List<String> normalFindings = req.getPhysicalExamination() != null
                    ? req.getPhysicalExamination().getNormalFindings()
                    : null;
            List<String> abnormalFindings = req.getPhysicalExamination() != null
                    ? req.getPhysicalExamination().getAbnormalFindings()
                    : null;

            boolean hasNormal = normalFindings != null && !normalFindings.isEmpty();
            boolean hasAbnormal = abnormalFindings != null && !abnormalFindings.isEmpty();

            if (hasNormal || hasAbnormal) {
                html = html.replace("<!-- PHYSICAL_EXAM_SECTION_START -->", "");
                html = html.replace("<!-- PHYSICAL_EXAM_SECTION_END -->", "");

                if (hasNormal) {
                    html = html.replace("{{PHYSICAL_EXAM_NORMAL}}", generateFindingsList(normalFindings));
                    html = html.replace("<!-- NORMAL_FINDINGS_START -->", "");
                    html = html.replace("<!-- NORMAL_FINDINGS_END -->", "");
                } else {
                    html = hideSectionBlock(html, "NORMAL_FINDINGS");
                }

                if (hasAbnormal) {
                    html = html.replace("{{PHYSICAL_EXAM_ABNORMAL}}", generateFindingsList(abnormalFindings));
                    html = html.replace("<!-- ABNORMAL_FINDINGS_START -->", "");
                    html = html.replace("<!-- ABNORMAL_FINDINGS_END -->", "");
                } else {
                    html = hideSectionBlock(html, "ABNORMAL_FINDINGS");
                }
            } else {
                html = hideSectionBlock(html, "PHYSICAL_EXAM_SECTION");
            }
        } else {
            html = hideSectionBlock(html, "PHYSICAL_EXAM_SECTION");
        }

        // Medications
        if (shouldShowSection("MEDICATIONS", customDesignPreference)) {
            List<Medication> meds = req.getMedication();
            boolean hasMeds = meds != null && !meds.isEmpty();
            if (hasMeds) {
                html = html.replace("{{MEDICATION_ROWS}}", generateMedicationRows(meds));
                html = html.replace("<!-- MEDICATIONS_SECTION_START -->", "");
                html = html.replace("<!-- MEDICATIONS_SECTION_END -->", "");
            } else {
                html = hideSectionBlock(html, "MEDICATIONS_SECTION");
            }
        } else {
            html = hideSectionBlock(html, "MEDICATIONS_SECTION");
        }

        // Milestones
        // ALWAYS SHOW MILESTONES for now to satisfy user request "data should be shown"
        // If data is empty, generateMilestoneHistory will return "None" or similar if
        // we adjust it,
        // or we just show the header with empty content to prove it's there.
        String milestoneContent = generateMilestoneHistory(req.getMilestoneHistory());
        if (milestoneContent != null && !milestoneContent.isEmpty()) {
            html = html.replace("{{MILESTONE_HISTORY}}", milestoneContent);
            html = html.replace("<!-- MILESTONE_SECTION_START -->", "");
            html = html.replace("<!-- MILESTONE_SECTION_END -->", "");
        } else {
            html = hideSectionBlock(html, "MILESTONE_SECTION");
        }

        // Vaccination Summary
        String vaccinationSummaryContent = "";
        if (req.getVaccinationSummary() != null) {
            vaccinationSummaryContent = generateVaccinationSummary(req.getVaccinationSummary());
        }

        if (vaccinationSummaryContent != null && !vaccinationSummaryContent.isEmpty()) {
            html = html.replace("{{VACCINATION_SUMMARY}}", vaccinationSummaryContent);
            html = html.replace("<!-- VACCINATION_SUMMARY_SECTION_START -->", "");
            html = html.replace("<!-- VACCINATION_SUMMARY_SECTION_END -->", "");
        } else {
            html = hideSectionBlock(html, "VACCINATION_SUMMARY_SECTION");
        }

        // Vaccination List
        // Vaccination List (Categorized - New Style)
        String vaccinationListContent = "";

        if (req.getDisplayVaccinations() != null && !req.getDisplayVaccinations().isEmpty()) {
            vaccinationListContent = generateCategorizedVaccinationList(req.getDisplayVaccinations());
        } else if (req.getVaccinationList() != null && !req.getVaccinationList().isEmpty()) {
            // Fallback to old style
            vaccinationListContent = generateVaccinationList(req.getVaccinationList(), req.getVaccineNameMap());
        }

        if (vaccinationListContent != null && !vaccinationListContent.isEmpty()) {
            html = html.replace("{{VACCINATION_LIST}}", vaccinationListContent);
            html = html.replace("<!-- VACCINATION_LIST_SECTION_START -->", "");
            html = html.replace("<!-- VACCINATION_LIST_SECTION_END -->", "");
        } else {
            html = hideSectionBlock(html, "VACCINATION_LIST_SECTION");
        }

        return html;
    }

    // ========== DISCHARGE SUMMARY METHODS (NEW) ==========

    public String generateDischargeSummaryPdfBase64(DischargeSummaryRequest req) throws Exception {
        return generateDischargeSummaryPdfBase64(req, false, null, null, null);
    }

    public String generateDischargeSummaryPdfBase64(
            DischargeSummaryRequest req,
            Boolean isLetterHeadAvailable,
            Integer letterHeadUpperMargin,
            Integer letterHeadBottomMargin,
            String logo) throws Exception {

        String templatePath = "htmlTemplates/discharge_summary.html";
        String htmlTemplate = loadTemplate(templatePath);
        String filledHtml = fillDischargeSummaryTemplate(
                htmlTemplate,
                req,
                isLetterHeadAvailable != null ? isLetterHeadAvailable : false,
                letterHeadUpperMargin,
                letterHeadBottomMargin,
                logo);
        return htmlToPdfBase64(filledHtml);
    }

    private String fillDischargeSummaryTemplate(
            String template,
            DischargeSummaryRequest req,
            boolean isLetterHeadAvailable,
            Integer letterHeadUpperMargin,
            Integer letterHeadBottomMargin,
            String logo) {

        String html = template;

        html = applyHeaderFooterVisibility(html, isLetterHeadAvailable, letterHeadUpperMargin, letterHeadBottomMargin);

        // Patient Info
        html = html.replace("{{PATIENT_NAME}}", escape(getText(req.getPatientName())));
        html = html.replace("{{PATIENT_AGE}}", escape(getText(req.getAge())));
        html = html.replace("{{PATIENT_GENDER}}", escape(getText(req.getGender())));
        html = html.replace("{{MRN}}", escape(getText(req.getMrn())));
        html = html.replace("{{MOBILE}}", escape(getText(req.getMobile())));
        html = html.replace("{{ADMISSION_DATE}}", escape(getText(req.getAdmissionDate())));
        html = html.replace("{{DISCHARGE_DATE}}", escape(getText(req.getDischargeDate())));
        // html = html.replace("{{ADMISSION_ID}}",
        // escape(getText(req.getAdmissionId())));

        // Doctor Info
        html = html.replace("{{DOCTOR_NAME}}", escape(getText(req.getDoctorName())));
        html = html.replace("{{DOCTOR_SPECIALTY}}", escape(getText(req.getDoctorSpecialty())));
        html = html.replace("{{DOCTOR_CONTACT}}", escape(getText(req.getDoctorContact())));
        html = html.replace("{{DOCTOR_EMAIL}}", escape(getText(req.getDoctorEmail())));
        html = html.replace("{{DOCTOR_REGISTRATION}}", escape(getText(req.getDoctorRegistration())));

        // Hospital Course
        // Primary Diagnosis
        if (hasText(req.getPrimaryDiagnosis())) {
            String section = "<div class=\"section-title\" style=\"margin: 8px 0 4px 0; padding-bottom: 2px; font-weight: bold; color: #0a6b4e; font-size: 11pt;\">Primary Diagnosis</div>\n"
                    +
                    "<div class=\"section-content\" style=\"font-size: 9.5pt; line-height: 1.4;\">"
                    + escape(req.getPrimaryDiagnosis()) + "</div>";
            html = html.replace("{{PRIMARY_DIAGNOSIS_SECTION}}", section);
        } else {
            html = html.replace("{{PRIMARY_DIAGNOSIS_SECTION}}", "");
        }
        // ====== CONDITIONAL SECTIONS (FULLY HIDDEN IF EMPTY) ======

        // Primary Diagnosis
        if (hasText(req.getPrimaryDiagnosis())) {
            String section = "<div class=\"section-title\" style=\"margin: 8px 0 4px 0; padding-bottom: 2px; font-weight: bold; color: #0a6b4e; font-size: 11pt;\">Primary Diagnosis</div>\n"
                    +
                    "<div class=\"section-content\" style=\"font-size: 9.5pt; line-height: 1.4;\">"
                    + escape(req.getPrimaryDiagnosis()) + "</div>";
            html = html.replace("{{PRIMARY_DIAGNOSIS_SECTION}}", section);
        } else {
            html = html.replace("{{PRIMARY_DIAGNOSIS_SECTION}}", "");
        }

        // Indication for Admission
        if (hasText(req.getIndicationForAdmission())) {
            String section = "<div class=\"section-title\" style=\"margin: 8px 0 4px 0; padding-bottom: 2px; font-weight: bold; color: #0a6b4e; font-size: 11pt;\">Indication for Admission</div>\n"
                    +
                    "<div class=\"section-content\" style=\"font-size: 9.5pt; line-height: 1.4;\">"
                    + escape(req.getIndicationForAdmission()) + "</div>";
            html = html.replace("{{INDICATION_FOR_ADMISSION_SECTION}}", section);
        } else {
            html = html.replace("{{INDICATION_FOR_ADMISSION_SECTION}}", "");
        }

        // Hospital Course
        if (hasText(req.getHospitalCourse())) {
            String section = "<div class=\"section-title\" style=\"margin: 8px 0 4px 0; padding-bottom: 2px; font-weight: bold; color: #0a6b4e; font-size: 11pt;\">Hospital Course</div>\n"
                    +
                    "<div class=\"section-content\" style=\"font-size: 9.5pt; line-height: 1.4;\">"
                    + escape(req.getHospitalCourse()) + "</div>";
            html = html.replace("{{HOSPITAL_COURSE_SECTION}}", section);
        } else {
            html = html.replace("{{HOSPITAL_COURSE_SECTION}}", "");
        }

        // Treatment During Admission
        if (hasText(req.getTreatmentDuringAdmission())) {
            String section = "<div class=\"section-title\" style=\"margin: 8px 0 4px 0; padding-bottom: 2px; font-weight: bold; color: #0a6b4e; font-size: 11pt;\">Treatment During Admission</div>\n"
                    +
                    "<div class=\"section-content\" style=\"font-size: 9.5pt; line-height: 1.4;\">"
                    + escape(req.getTreatmentDuringAdmission()) + "</div>";
            html = html.replace("{{TREATMENT_DURING_ADMISSION_SECTION}}", section);
        } else {
            html = html.replace("{{TREATMENT_DURING_ADMISSION_SECTION}}", "");
        }

        // Diagnostic Studies
        if (hasText(req.getDiagnosticStudies())) {
            String section = "<div class=\"section-title\" style=\"margin: 8px 0 4px 0; padding-bottom: 2px; font-weight: bold; color: #0a6b4e; font-size: 11pt;\">Diagnostic Studies</div>\n"
                    +
                    "<div class=\"section-content\" style=\"font-size: 9.5pt; line-height: 1.4;\">"
                    + escape(req.getDiagnosticStudies()) + "</div>";
            html = html.replace("{{DIAGNOSTIC_STUDIES_SECTION}}", section);
        } else {
            html = html.replace("{{DIAGNOSTIC_STUDIES_SECTION}}", "");
        }

        // Patient Instructions
        if (hasText(req.getPatientInstructions())) {
            String section = "<div class=\"section-title\" style=\"margin: 8px 0 4px 0; padding-bottom: 2px; font-weight: bold; color: #0a6b4e; font-size: 11pt;\">Patient Instructions</div>\n"
                    +
                    "<div class=\"section-content\" style=\"font-size: 9.5pt; line-height: 1.4;\">"
                    + escape(req.getPatientInstructions()) + "</div>";
            html = html.replace("{{PATIENT_INSTRUCTIONS_SECTION}}", section);
        } else {
            html = html.replace("{{PATIENT_INSTRUCTIONS_SECTION}}", "");
        }
        // Procedures
        if (req.getProcedures() != null && !req.getProcedures().isEmpty()) {
            html = html.replace("{{PROCEDURES}}", generateSimpleList(req.getProcedures()));
            html = html.replace("<!-- PROCEDURES_SECTION_START -->", "");
            html = html.replace("<!-- PROCEDURES_SECTION_END -->", "");
        } else {
            html = hideSectionBlock(html, "PROCEDURES_SECTION");
        }

        // Consults
        if (req.getConsults() != null && !req.getConsults().isEmpty()) {
            html = html.replace("{{CONSULTS}}", generateSimpleList(req.getConsults()));
            html = html.replace("<!-- CONSULTS_SECTION_START -->", "");
            html = html.replace("<!-- CONSULTS_SECTION_END -->", "");
        } else {
            html = hideSectionBlock(html, "CONSULTS_SECTION");
        }

        // Consultation Details
        if (req.getConsultationDetails() != null && !req.getConsultationDetails().isEmpty()) {
            html = html.replace("{{CONSULTATION_DETAILS}}",
                    generateConsultationDetailsTable(req.getConsultationDetails()));
            html = html.replace("<!-- CONSULTATION_DETAILS_SECTION_START -->", "");
            html = html.replace("<!-- CONSULTATION_DETAILS_SECTION_END -->", "");
        } else {
            html = hideSectionBlock(html, "CONSULTATION_DETAILS_SECTION");
        }

        // Discharge Plan
        html = html.replace("{{DISPOSITION}}", escapeOrEmpty(req.getDisposition()));
        html = html.replace("{{CONDITION_AT_DISCHARGE}}", escapeOrEmpty(req.getConditionAtDischarge()));

        // Physical Exam at Discharge
        if (req.getPhysicalExam() != null && !req.getPhysicalExam().isEmpty()) {
            html = html.replace("{{PHYSICAL_EXAM}}", generateSimpleList(req.getPhysicalExam()));
            html = html.replace("<!-- PHYSICAL_EXAM_SECTION_START -->", "");
            html = html.replace("<!-- PHYSICAL_EXAM_SECTION_END -->", "");
        } else {
            html = hideSectionBlock(html, "PHYSICAL_EXAM_SECTION");
        }

        // Vitals at Discharge
        if (req.isShowVitalsAtDischarge() && req.getVitalsAtDischarge() != null) {
            String vitalsContent = generateVitalsRows(req.getVitalsAtDischarge());
            boolean hasVitals = vitalsContent != null && !vitalsContent.contains("<span class=\"empty\">");
            if (hasVitals) {
                html = html.replace("{{VITALS_ROWS}}", vitalsContent);
                html = html.replace("<!-- VITALS_DISCHARGE_SECTION_START -->", "");
                html = html.replace("<!-- VITALS_DISCHARGE_SECTION_END -->", "");
            } else {
                html = hideSectionBlock(html, "VITALS_DISCHARGE_SECTION");
            }
        } else {
            html = hideSectionBlock(html, "VITALS_DISCHARGE_SECTION");
        }

        // Medications During Stay
        if (req.getMedicationsDuringStay() != null && !req.getMedicationsDuringStay().isEmpty()) {
            html = html.replace("{{MEDICATIONS_DURING_STAY}}",
                    generateMedicationHistoryTable(req.getMedicationsDuringStay()));
            html = html.replace("<!-- MEDICATIONS_STAY_SECTION_START -->", "");
            html = html.replace("<!-- MEDICATIONS_STAY_SECTION_END -->", "");
        } else {
            html = hideSectionBlock(html, "MEDICATIONS_STAY_SECTION");
        }

        // Investigations
        if (req.getInvestigations() != null && !req.getInvestigations().isEmpty()) {
            html = html.replace("{{INVESTIGATIONS}}", generateInvestigationsTable(req.getInvestigations()));
            html = html.replace("<!-- INVESTIGATIONS_SECTION_START -->", "");
            html = html.replace("<!-- INVESTIGATIONS_SECTION_END -->", "");
        } else {
            html = hideSectionBlock(html, "INVESTIGATIONS_SECTION");
        }

        // Home Medications
        if (req.getHomeMedications() != null && !req.getHomeMedications().isEmpty()) {
            html = html.replace("{{HOME_MEDICATIONS}}", generateHomeMedicationsTable(req.getHomeMedications()));
            html = html.replace("<!-- HOME_MEDICATIONS_SECTION_START -->", "");
            html = html.replace("<!-- HOME_MEDICATIONS_SECTION_END -->", "");
        } else {
            html = hideSectionBlock(html, "HOME_MEDICATIONS_SECTION");
        }

        // Follow Up
        html = html.replace("{{FOLLOW_UP_DATE}}", escape(getText(req.getFollowUpDate())));
        html = html.replace("{{FOLLOW_UP_TYPE}}", escape(getText(req.getFollowUpType())));
        html = html.replace("{{FOLLOW_UP_DOCTOR}}", escape(getText(req.getFollowUpDoctorName())));

        return html;
    }

    // ========== HELPER METHODS FOR DISCHARGE SUMMARY ==========

    private String generateSimpleList(List<String> items) {
        if (items == null || items.isEmpty())
            return "<span class=\"empty\">—</span>";

        StringBuilder sb = new StringBuilder();
        sb.append("<div style=\"line-height: 1.6;\">");
        for (String item : items) {
            if (hasText(item)) {
                sb.append("<div>• ").append(escape(item)).append("</div>");
            }
        }
        sb.append("</div>");
        return sb.toString();
    }

    private String generateConsultationDetailsTable(List<ConsultationDetail> consults) {
        if (consults == null || consults.isEmpty()) {
            return "<tr><td colspan=\"4\" class=\"empty\">No consultations</td></tr>";
        }

        StringBuilder sb = new StringBuilder();
        for (ConsultationDetail c : consults) {
            sb.append("<tr>\n");
            sb.append("<td>").append(escape(getText(c.getConsultationType()))).append("</td>\n");
            sb.append("<td>").append(escape(getText(c.getReason()))).append("</td>\n");
            sb.append("<td>").append(escape(getText(c.getConsultingProvider()))).append("</td>\n");
            sb.append("<td>").append(escape(getText(c.getStartDate()))).append("</td>\n");
            sb.append("</tr>\n");
        }
        return sb.toString();
    }

    private String generateMedicationHistoryTable(List<MedicationHistory> meds) {
        if (meds == null || meds.isEmpty()) {
            return "<tr><td colspan=\"4\" class=\"empty\">No medications during stay</td></tr>";
        }

        StringBuilder sb = new StringBuilder();
        for (MedicationHistory m : meds) {
            sb.append("<tr>\n");
            sb.append("<td>").append(escape(getText(m.getMedicineName()))).append("</td>\n");
            sb.append("<td>").append(escape(getText(m.getDosage()))).append("</td>\n");
            sb.append("<td>").append(escape(getText(m.getDuration()))).append("</td>\n");
            sb.append("<td>").append(escape(getText(m.getStartDate()))).append("</td>\n");
            sb.append("</tr>\n");
        }
        return sb.toString();
    }

    private String generateInvestigationsTable(List<InvestigationHistory> investigations) {
        if (investigations == null || investigations.isEmpty()) {
            return "<tr><td colspan=\"3\" class=\"empty\">No investigations</td></tr>";
        }

        StringBuilder sb = new StringBuilder();
        for (InvestigationHistory inv : investigations) {
            sb.append("<tr>\n");
            sb.append("<td>").append(escape(getText(inv.getInvestigationName()))).append("</td>\n");
            sb.append("<td>").append(escape(getText(inv.getFrequency()))).append("</td>\n");
            sb.append("<td>").append(escape(getText(inv.getStartDate()))).append("</td>\n");
            sb.append("</tr>\n");
        }
        return sb.toString();
    }

    private String generateHomeMedicationsTable(List<HomeMedication> meds) {
        if (meds == null || meds.isEmpty()) {
            return "<tr><td colspan=\"3\" class=\"empty\">No home medications prescribed</td></tr>";
        }

        StringBuilder sb = new StringBuilder();
        for (HomeMedication m : meds) {
            sb.append("<tr>\n");
            sb.append("<td><div class=\"med-name\">").append(escape(getText(m.getMedicineName()))).append("</div>");
            sb.append("</td>\n");

            sb.append("<td><div>").append(escape(getText(m.getDosage()))).append("</div>");
            if (hasText(m.getWhenToTake())) {
                sb.append("<div class=\"med-when\">").append(escape(m.getWhenToTake())).append("</div>");
            }
            sb.append("</td>\n");

            sb.append("<td>").append(escape(getText(m.getDuration()))).append("</td>\n");

            sb.append("</tr>\n");
        }
        return sb.toString();
    }

    // ========== SHARED HELPER METHODS ==========

    private String loadTemplate(String templatePath) throws IOException {
        ClassPathResource resource = new ClassPathResource(templatePath);
        try (InputStream is = resource.getInputStream()) {
            return new String(is.readAllBytes(), StandardCharsets.UTF_8);
        }
    }

    private String hideSectionBlock(String html, String sectionName) {
        String startMarker = "<!-- " + sectionName + "_START -->";
        String endMarker = "<!-- " + sectionName + "_END -->";

        int startIdx = html.indexOf(startMarker);
        int endIdx = html.indexOf(endMarker);

        if (startIdx >= 0 && endIdx >= 0 && endIdx > startIdx) {
            endIdx += endMarker.length();
            html = html.substring(0, startIdx) + html.substring(endIdx);
        }

        return html;
    }

    private String applyHeaderFooterVisibility(String html, boolean isLetterHeadAvailable,
            Integer letterHeadUpperMargin, Integer letterHeadBottomMargin) {
        if (isLetterHeadAvailable) {
            int topSpace = (letterHeadUpperMargin != null && letterHeadUpperMargin > 0) ? letterHeadUpperMargin : 0;
            int bottomSpace = (letterHeadBottomMargin != null && letterHeadBottomMargin > 0) ? letterHeadBottomMargin
                    : 0;

            String pageMarginCSS = "@page {\n" +
                    "            size: A4;\n" +
                    "            margin: " + topSpace + "mm 8mm " + bottomSpace + "mm 8mm;\n" +
                    "        }";

            html = html.replaceFirst("@page\\s*\\{[^}]*\\}", pageMarginCSS);

            String hideHeaderFooterCSS = "<style>\n" +
                    "        .header { display: none !important; }\n" +
                    "        .footer { display: none !important; }\n" +
                    "    </style>";

            if (html.contains("</head>")) {
                html = html.replace("</head>", hideHeaderFooterCSS + "\n</head>");
            }
        }
        return html;
    }

    private boolean shouldShowSection(String sectionName, Map<String, Boolean> customDesignPreference) {
        if (customDesignPreference == null) {
            return true;
        }
        return customDesignPreference.getOrDefault(sectionName, true);
    }

    private String applySectionVisibility(String html, String placeholder, String value,
            Map<String, Boolean> customDesignPreference) {
        if (shouldShowSection(placeholder, customDesignPreference)) {
            return html.replace("{{" + placeholder + "}}", escapeOrEmpty(value));
        } else {
            return hideSection(html, placeholder);
        }
    }

    private String hideSection(String html, String sectionName) {
        return html.replace("{{" + sectionName + "}}", "");
    }

    private String generateVitalsRows(Vitals v) {
        if (v == null)
            return "<span class=\"empty\">—</span>";
        StringBuilder sb = new StringBuilder();
        addVital(sb, "BP", v.getBp());
        addVital(sb, "PR", v.getPr());
        addVital(sb, "RBS", v.getRbs());
        addVital(sb, "SpO2", v.getSpo2());
        addVital(sb, "RR", v.getRr());
        addVital(sb, "Temp", v.getTemp());
        addVital(sb, "Height", v.getHeight());
        addVital(sb, "Weight", v.getWeight());
        return sb.length() == 0 ? "<span class=\"empty\">—</span>" : sb.toString();
    }

    private void addVital(StringBuilder sb, String label, String value) {
        if (hasText(value)) {
            sb.append("<div class=\"vital-row\">")
                    .append("<span class=\"vital-key\">").append(escape(label)).append("</span>")
                    .append("<span class=\"vital-val\">").append(escape(value)).append("</span>")
                    .append("</div>\n");
        }
    }

    private String generateFindingsList(List<String> findings) {
        if (findings == null || findings.isEmpty())
            return "<span class=\"empty\">—</span>";

        StringBuilder sb = new StringBuilder();
        sb.append("<div style=\"line-height: 1.6;\">");
        for (String f : findings) {
            if (hasText(f)) {
                int colonIndex = f.indexOf(':');
                if (colonIndex > 0 && colonIndex < f.length() - 1) {
                    String system = f.substring(0, colonIndex + 1);
                    String detail = f.substring(colonIndex + 1);
                    sb.append("<div><strong>").append(escape(system)).append("</strong>")
                            .append(escape(detail)).append("</div>");
                } else {
                    sb.append("<div>").append(escape(f)).append("</div>");
                }
            }
        }
        sb.append("</div>");
        return sb.toString();
    }

    private String generateMedicationRows(List<Medication> meds) {
        if (meds == null || meds.isEmpty()) {
            return "<tr><td colspan=\"3\" class=\"empty\">No medications prescribed</td></tr>";
        }
        StringBuilder sb = new StringBuilder();
        for (Medication m : meds) {
            sb.append("<tr>\n");

            sb.append("<td><div class=\"med-name\">").append(escape(getText(m.getName()))).append("</div>");
            if (hasText(m.getComposition_display())) {
                sb.append("<div class=\"med-comp\">")
                        .append("<span class=\"med-label\">Composition:</span> ")
                        .append(escape(m.getComposition_display()))
                        .append("</div>");
            }
            sb.append("</td>\n");

            sb.append("<td><div>").append(escape(getText(m.getDosage()))).append("</div>");
            if (hasText(m.getFoodTiming())) {
                sb.append("<div class=\"med-when\">").append(escape(m.getFoodTiming())).append("</div>");
            }
            sb.append("</td>\n");

            sb.append("<td>").append(escape(getText(m.getDuration()))).append("</td>\n");

            sb.append("</tr>\n");
        }
        return sb.toString();
    }

    private String htmlToPdfBase64(String html) throws Exception {
        try (java.io.ByteArrayOutputStream baos = new java.io.ByteArrayOutputStream()) {
            PdfRendererBuilder builder = new PdfRendererBuilder();
            builder.useFastMode();

            try {
                ClassPathResource notoSansResource = new ClassPathResource("fonts/NotoSans-Regular.ttf");
                if (notoSansResource.exists()) {
                    try (InputStream fontStream = notoSansResource.getInputStream()) {
                        byte[] fontBytes = fontStream.readAllBytes();
                        builder.useFont(() -> new java.io.ByteArrayInputStream(fontBytes), "Noto Sans");
                    }
                }
                ClassPathResource gujaratiResource = new ClassPathResource("fonts/NotoSansGujarati.ttf");
                if (gujaratiResource.exists()) {
                    try (InputStream fontStream = gujaratiResource.getInputStream()) {
                        byte[] fontBytes = fontStream.readAllBytes();
                        builder.useFont(() -> new java.io.ByteArrayInputStream(fontBytes), "Noto Sans Gujarati");
                    }
                }
                ClassPathResource devanagariResource = new ClassPathResource("fonts/NotoSansDevanagari.ttf");
                if (devanagariResource.exists()) {
                    try (InputStream fontStream = devanagariResource.getInputStream()) {
                        byte[] fontBytes = fontStream.readAllBytes();
                        builder.useFont(() -> new java.io.ByteArrayInputStream(fontBytes), "Noto Sans Devanagari");
                    }
                }
            } catch (Exception fontEx) {
                logger.warn("Could not load custom fonts: {}", fontEx.getMessage());
            }

            html = cleanHtml(html);

            String fontCss = "<style>" +
                    "body, * { " +
                    "  font-family: 'Noto Sans Gujarati', 'Noto Sans Devanagari', 'Noto Sans', sans-serif !important; "
                    +
                    "}" +
                    "</style>";

            if (html.contains("</head>")) {
                html = html.replace("</head>", fontCss + "</head>");
            } else {
                html = fontCss + html;
            }

            builder.withHtmlContent(html, null);
            builder.toStream(baos);
            builder.run();

            return Base64.getEncoder().encodeToString(baos.toByteArray());
        } catch (Exception e) {
            logger.error("Error generating PDF. HTML length: {}", html != null ? html.length() : 0);
            logger.error("Error details", e);
            throw new Exception("PDF generation failed: " + e.getMessage(), e);
        }
    }

    private String cleanHtml(String html) {
        if (html == null || html.isEmpty()) {
            return html;
        }

        html = html.replaceAll("<\\s*/strong>", "</strong>");
        html = html.replaceAll("<\\s*/", "</");
        html = html.replaceAll("<!-->", "");
        html = html.replaceAll("<!--->", "");
        html = html.replaceAll("[\u200B-\u200D\uFEFF]", "");
        html = html.replaceAll("font-family:([^;\"'>]+)&([^;\"'>]+)", "font-family:$1&amp;$2");

        return html;
    }

    private String getText(String s) {
        return s != null ? s : "";
    }

    private boolean hasText(String s) {
        return s != null && !s.trim().isEmpty();
    }

    private String escape(String s) {
        if (s == null)
            return "";
        return s.replace("&", "&amp;")
                .replace("<", "&lt;")
                .replace(">", "&gt;")
                .replace("\"", "&quot;")
                .replace("'", "&#39;");
    }

    private String escapeOrEmpty(String s) {
        return hasText(s) ? escape(s) : "<span class=\"empty\">—</span>";
    }

    // --- NEW: Handle Long MRN ---
    private String getText(Long value) {
        return value != null ? String.valueOf(value) : "";
    }

    private String getText(Integer value) {
        return value != null ? String.valueOf(value) : "";
    }

    // --- NEW: Handle DischargeSummaryBuilder.Vitals ---
    private String generateVitalsRows(org.unidoc.emr.utils.DischargeSummaryBuilder.Vitals v) {
        if (v == null)
            return "<span class=\"empty\">—</span>";
        StringBuilder sb = new StringBuilder();
        addVital(sb, "BP", v.getBp());
        addVital(sb, "PR", v.getPr());
        addVital(sb, "RBS", v.getRbs());
        addVital(sb, "SpO2", v.getSpo2());
        addVital(sb, "RR", v.getRr());
        addVital(sb, "Temp", v.getTemp());
        addVital(sb, "Height", v.getHeight());
        addVital(sb, "Weight", v.getWeight());
        return sb.length() == 0 ? "<span class=\"empty\">—</span>" : sb.toString();
    }

    // --- NEW: Handle Vaccination and Milestones ---

    @SuppressWarnings("unchecked")
    private String generateMilestoneHistory(Map<String, Object> milestoneHistory) {
        if (milestoneHistory == null || milestoneHistory.isEmpty()) {
            System.out.println("DEBUG: milestoneHistory is null or empty");
            return "";
        }

        System.out.println("DEBUG: milestoneHistory keys: " + milestoneHistory.keySet());

        StringBuilder sb = new StringBuilder();
        sb.append("<div style=\"line-height: 1.6;\">");

        Object milestonesObj = milestoneHistory.get("milestones");
        if (milestonesObj instanceof Map) {
            System.out.println("DEBUG: Found 'milestones' key with map");
            Map<String, Object> innerMap = (Map<String, Object>) milestonesObj;
            for (Map.Entry<String, Object> entry : innerMap.entrySet()) {
                sb.append("<div><strong>").append(escape(formatCamelCase(entry.getKey()))).append(": </strong>")
                        .append(escape(entry.getValue() != null ? entry.getValue().toString() : "")).append("</div>");
            }
        } else {
            System.out.println("DEBUG: No 'milestones' key, iterating top level");
            // Fallback
            for (Map.Entry<String, Object> entry : milestoneHistory.entrySet()) {
                if (!entry.getKey().equals("update_date_history")) {
                    System.out.println("DEBUG: Adding milestone key: " + entry.getKey());
                    sb.append("<div><strong>").append(escape(formatCamelCase(entry.getKey()))).append(": </strong>")
                            .append(escape(entry.getValue() != null ? entry.getValue().toString() : ""))
                            .append("</div>");
                }
            }
        }
        String result = sb.toString();
        System.out.println("DEBUG: Generated Milestone HTML length: " + result.length());
        sb.append("</div>");
        return sb.toString();
    }

    private String formatCamelCase(String s) {
        if (s == null)
            return "";
        String regex = "([a-z])([A-Z]+)";
        String replacement = "$1 $2";
        String spaced = s.replaceAll(regex, replacement);
        return spaced.substring(0, 1).toUpperCase() + spaced.substring(1);
    }

    private String generateVaccinationSummary(PatientVaccinationSummary summary) {
        if (summary == null)
            return "";

        StringBuilder sb = new StringBuilder();
        sb.append("<div style=\"font-size:10px; margin-bottom:8px;\">");

        sb.append("<span style=\"font-weight:bold;\">Total Required:</span> ")
                .append(getText(summary.getTotalRequiredDoses()));
        sb.append(" &#160;&#160;|&#160;&#160; ");

        sb.append("<span style=\"font-weight:bold;\">Completed:</span> ").append(getText(summary.getCompletedDoses()));
        sb.append(" &#160;&#160;|&#160;&#160; ");

        sb.append("<span style=\"font-weight:bold;\">Last Date:</span> ").append(escape(getText(
                summary.getLastVaccinationDate() != null ? summary.getLastVaccinationDate().toString() : "--")));
        sb.append(" &#160;&#160;|&#160;&#160; ");

        sb.append("<span style=\"font-weight:bold;\">Next Due:</span> ")
                .append(escape(getText(summary.getNextDueDate() != null ? summary.getNextDueDate().toString() : "--")));

        sb.append("</div>");
        return sb.toString();
    }

    private String generateVaccinationList(List<PatientVaccination> list, Map<Long, String> vaccineNameMap) {
        if (list == null || list.isEmpty())
            return "";

        StringBuilder sb = new StringBuilder();
        sb.append("<div style=\"font-size:9px;\">");

        for (PatientVaccination v : list) {
            String name = vaccineNameMap != null
                    ? vaccineNameMap.getOrDefault(v.getVaccinationId(), String.valueOf(v.getVaccinationId()))
                    : String.valueOf(v.getVaccinationId());

            sb.append("<div style=\"margin-bottom:2px;\">");
            sb.append("<strong>").append(escape(name)).append("</strong>");
            sb.append(" (Dose ").append(v.getDoseNumber()).append(")");

            if (v.getVaccinationDate() != null) {
                sb.append(" on ").append(escape(v.getVaccinationDate().toString()));
            }

            String batch = v.getBatchNumber();
            if (batch != null && !batch.trim().isEmpty()) {
                sb.append(" <span style=\"color:#555;\">[Batch: ").append(escape(batch)).append("]</span>");
            }
            sb.append("</div>");
        }
        sb.append("</div>");
        return sb.toString();
    }

    private String generateCategorizedVaccinationList(List<DisplayVaccination> list) {
        if (list == null || list.isEmpty())
            return "";

        Map<String, java.util.List<String>> grouped = new java.util.LinkedHashMap<>();

        for (DisplayVaccination dv : list) {
            String entry = dv.getVaccineName();
            if (dv.getVaccinationDate() != null && !dv.getVaccinationDate().isEmpty()) {
                entry += " (" + dv.getVaccinationDate() + ")";
            }
            grouped.computeIfAbsent(dv.getCategoryName(), k -> new java.util.ArrayList<>()).add(entry);
        }

        StringBuilder sb = new StringBuilder();
        sb.append("<div style=\"font-size:9px;\">");

        for (Map.Entry<String, java.util.List<String>> entry : grouped.entrySet()) {
            String category = entry.getKey();
            java.util.List<String> vaccines = entry.getValue();
            String vaccineStr = String.join(" + ", vaccines);

            sb.append("<div style=\"margin-bottom:2px;\">");
            sb.append("<strong>").append(escape(category)).append(":</strong> ");
            sb.append(escape(vaccineStr));
            sb.append("</div>");
        }

        sb.append("</div>");
        return sb.toString();
    }
}