package org.unidoc.emr.utils;

import java.time.LocalDate;
import java.time.Period;
import java.time.format.DateTimeFormatter;
import java.util.*;
import java.util.stream.Collectors;

public class DischargeSummaryBuilder {

  // Your main method remains unchanged (omitted here for brevity)

  public static class DischargeSummaryRequest {
    // Patient Info
    private String patientName;
    private String age;
    private String gender;
    private String mobile;
    private Long mrn;

    // Admission Info
    private String admissionDate;
    private String admissionId;
    private String dischargeDate;

    // Doctor Info
    private String doctorName;
    private String doctorSpecialty;
    private String doctorContact;
    private String doctorEmail;
    private String doctorRegistration;

    // Hospital Course
    private String primaryDiagnosis;
    private String indicationForAdmission;
    private String hospitalCourse;
    private String treatmentDuringAdmission;
    private String diagnosticStudies;
    private String dischargeService;
    private List<String> procedures = new ArrayList<>();
    private List<String> consults = new ArrayList<>();

    // Discharge Plan
    private String disposition;
    private String conditionAtDischarge;
    private boolean showVitalsAtDischarge;
    private List<String> physicalExam = new ArrayList<>();
    private Vitals vitalsAtDischarge;

    // Follow Up
    private String followUpDate;
    private String followUpType;
    private String followUpDoctorName; // Fixed typo: was "followUpDoctorName"
    private String patientInstructions;
    private List<HomeMedication> homeMedications = new ArrayList<>();

    // Additional Data
    private List<MedicationHistory> medicationsDuringStay = new ArrayList<>();
    private List<InvestigationHistory> investigations = new ArrayList<>();
    private List<ConsultationDetail> consultationDetails = new ArrayList<>();

    // --- Getters and Setters ---

    public String getPatientName() { return patientName; }
    public void setPatientName(String patientName) { this.patientName = patientName; }

    public String getAge() { return age; }
    public void setAge(String age) { this.age = age; }

    public String getGender() { return gender; }
    public void setGender(String gender) { this.gender = gender; }

    public String getMobile() { return mobile; }
    public void setMobile(String mobile) { this.mobile = mobile; }

    public Long getMrn() { return mrn; }
    public void setMrn(Long mrn) { this.mrn = mrn; }

    public String getAdmissionDate() { return admissionDate; }
    public void setAdmissionDate(String admissionDate) { this.admissionDate = admissionDate; }

    public String getAdmissionId() { return admissionId; }
    public void setAdmissionId(String admissionId) { this.admissionId = admissionId; }

    public String getDischargeDate() { return dischargeDate; }
    public void setDischargeDate(String dischargeDate) { this.dischargeDate = dischargeDate; }

    public String getDoctorName() { return doctorName; }
    public void setDoctorName(String doctorName) { this.doctorName = doctorName; }

    public String getDoctorSpecialty() { return doctorSpecialty; }
    public void setDoctorSpecialty(String doctorSpecialty) { this.doctorSpecialty = doctorSpecialty; }

    public String getDoctorContact() { return doctorContact; }
    public void setDoctorContact(String doctorContact) { this.doctorContact = doctorContact; }

    public String getDoctorEmail() { return doctorEmail; }
    public void setDoctorEmail(String doctorEmail) { this.doctorEmail = doctorEmail; }

    public String getDoctorRegistration() { return doctorRegistration; }
    public void setDoctorRegistration(String doctorRegistration) { this.doctorRegistration = doctorRegistration; }

    public String getPrimaryDiagnosis() { return primaryDiagnosis; }
    public void setPrimaryDiagnosis(String primaryDiagnosis) { this.primaryDiagnosis = primaryDiagnosis; }

    public String getIndicationForAdmission() { return indicationForAdmission; }
    public void setIndicationForAdmission(String indicationForAdmission) { this.indicationForAdmission = indicationForAdmission; }

    public String getHospitalCourse() { return hospitalCourse; }
    public void setHospitalCourse(String hospitalCourse) { this.hospitalCourse = hospitalCourse; }

    public String getTreatmentDuringAdmission() { return treatmentDuringAdmission; }
    public void setTreatmentDuringAdmission(String treatmentDuringAdmission) { this.treatmentDuringAdmission = treatmentDuringAdmission; }

    public String getDiagnosticStudies() { return diagnosticStudies; }
    public void setDiagnosticStudies(String diagnosticStudies) { this.diagnosticStudies = diagnosticStudies; }

    public String getDischargeService() { return dischargeService; }
    public void setDischargeService(String dischargeService) { this.dischargeService = dischargeService; }

    public List<String> getProcedures() { return procedures; }
    public void setProcedures(List<String> procedures) { this.procedures = procedures != null ? procedures : new ArrayList<>(); }

    public List<String> getConsults() { return consults; }
    public void setConsults(List<String> consults) { this.consults = consults != null ? consults : new ArrayList<>(); }

    public String getDisposition() { return disposition; }
    public void setDisposition(String disposition) { this.disposition = disposition; }

    public String getConditionAtDischarge() { return conditionAtDischarge; }
    public void setConditionAtDischarge(String conditionAtDischarge) { this.conditionAtDischarge = conditionAtDischarge; }

    public boolean isShowVitalsAtDischarge() { return showVitalsAtDischarge; }
    public void setShowVitalsAtDischarge(boolean showVitalsAtDischarge) { this.showVitalsAtDischarge = showVitalsAtDischarge; }

    public List<String> getPhysicalExam() { return physicalExam; }
    public void setPhysicalExam(List<String> physicalExam) { this.physicalExam = physicalExam != null ? physicalExam : new ArrayList<>(); }

    public Vitals getVitalsAtDischarge() { return vitalsAtDischarge; }
    public void setVitalsAtDischarge(Vitals vitalsAtDischarge) { this.vitalsAtDischarge = vitalsAtDischarge; }

    public String getFollowUpDate() { return followUpDate; }
    public void setFollowUpDate(String followUpDate) { this.followUpDate = followUpDate; }

    public String getFollowUpType() { return followUpType; }
    public void setFollowUpType(String followUpType) { this.followUpType = followUpType; }

    public String getFollowUpDoctorName() { return followUpDoctorName; }
    public void setFollowUpDoctorName(String followUpDoctorName) { this.followUpDoctorName = followUpDoctorName; }

    public String getPatientInstructions() { return patientInstructions; }
    public void setPatientInstructions(String patientInstructions) { this.patientInstructions = patientInstructions; }

    public List<HomeMedication> getHomeMedications() { return homeMedications; }
    public void setHomeMedications(List<HomeMedication> homeMedications) { this.homeMedications = homeMedications != null ? homeMedications : new ArrayList<>(); }

    public List<MedicationHistory> getMedicationsDuringStay() { return medicationsDuringStay; }
    public void setMedicationsDuringStay(List<MedicationHistory> medicationsDuringStay) { this.medicationsDuringStay = medicationsDuringStay != null ? medicationsDuringStay : new ArrayList<>(); }

    public List<InvestigationHistory> getInvestigations() { return investigations; }
    public void setInvestigations(List<InvestigationHistory> investigations) { this.investigations = investigations != null ? investigations : new ArrayList<>(); }

    public List<ConsultationDetail> getConsultationDetails() { return consultationDetails; }
    public void setConsultationDetails(List<ConsultationDetail> consultationDetails) { this.consultationDetails = consultationDetails != null ? consultationDetails : new ArrayList<>(); }
  }

  public static class HomeMedication {
    private String medicineName;
    private String dosage;
    private String duration;
    private String whenToTake;

    public String getMedicineName() { return medicineName; }
    public void setMedicineName(String medicineName) { this.medicineName = medicineName; }

    public String getDosage() { return dosage; }
    public void setDosage(String dosage) { this.dosage = dosage; }

    public String getDuration() { return duration; }
    public void setDuration(String duration) { this.duration = duration; }

    public String getWhenToTake() { return whenToTake; }
    public void setWhenToTake(String whenToTake) { this.whenToTake = whenToTake; }
  }

  public static class MedicationHistory {
    private String medicineName;
    private String dosage;
    private String duration;
    private String startDate;
    private String endDate;

    public String getMedicineName() { return medicineName; }
    public void setMedicineName(String medicineName) { this.medicineName = medicineName; }

    public String getDosage() { return dosage; }
    public void setDosage(String dosage) { this.dosage = dosage; }

    public String getDuration() { return duration; }
    public void setDuration(String duration) { this.duration = duration; }

    public String getStartDate() { return startDate; }
    public void setStartDate(String startDate) { this.startDate = startDate; }

    public String getEndDate() { return endDate; }
    public void setEndDate(String endDate) { this.endDate = endDate; }
  }

  public static class InvestigationHistory {
    private String investigationName;
    private String frequency;
    private String startDate;

    public String getInvestigationName() { return investigationName; }
    public void setInvestigationName(String investigationName) { this.investigationName = investigationName; }

    public String getFrequency() { return frequency; }
    public void setFrequency(String frequency) { this.frequency = frequency; }

    public String getStartDate() { return startDate; }
    public void setStartDate(String startDate) { this.startDate = startDate; }
  }

  public static class ConsultationDetail {
    private String consultationType;
    private String reason;
    private String consultingProvider;
    private String startDate;

    public String getConsultationType() { return consultationType; }
    public void setConsultationType(String consultationType) { this.consultationType = consultationType; }

    public String getReason() { return reason; }
    public void setReason(String reason) { this.reason = reason; }

    public String getConsultingProvider() { return consultingProvider; }
    public void setConsultingProvider(String consultingProvider) { this.consultingProvider = consultingProvider; }

    public String getStartDate() { return startDate; }
    public void setStartDate(String startDate) { this.startDate = startDate; }
  }

  public static class Vitals {
    private String bp;
    private String pr;
    private String rbs;
    private String spo2;
    private String rr;
    private String temp;
    private String height;
    private String weight;

    public String getBp() { return bp; }
    public void setBp(String bp) { this.bp = bp; }

    public String getPr() { return pr; }
    public void setPr(String pr) { this.pr = pr; }

    public String getRbs() { return rbs; }
    public void setRbs(String rbs) { this.rbs = rbs; }

    public String getSpo2() { return spo2; }
    public void setSpo2(String spo2) { this.spo2 = spo2; }

    public String getRr() { return rr; }
    public void setRr(String rr) { this.rr = rr; }

    public String getTemp() { return temp; }
    public void setTemp(String temp) { this.temp = temp; }

    public String getHeight() { return height; }
    public void setHeight(String height) { this.height = height; }

    public String getWeight() { return weight; }
    public void setWeight(String weight) { this.weight = weight; }
  }

  // Helper methods like getStringFromMap(), extractStringList(), etc., remain as in your original code
}
