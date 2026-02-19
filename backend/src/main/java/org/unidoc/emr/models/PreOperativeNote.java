package org.unidoc.emr.models;

import java.time.LocalDateTime;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "pre_operative_notes")
public class PreOperativeNote {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "patient_id", nullable = false)
    private Long patientId;

    @Column(name = "doctor_id", nullable = false)
    private Long doctorId;

    @Column(name = "admission_id")
    private Long admissionId;

    @Column(name = "date")
    private LocalDateTime date;

    @Column(name = "name")
    private String name;

    @Column(name = "age")
    private Integer age;

    @Column(name = "sex")
    private String sex;

    @Column(name = "ipd")
    private String ipd;

    @Column(name = "category")
    private String category;

    @Column(name = "surgeon")
    private String surgeon;

    @Column(name = "operation_proposed")
    private String operationProposed;

    @Column(name = "previous_history_allergies", columnDefinition = "TEXT")
    private String previousHistoryAllergies;

    @Column(name = "drug_therapy", columnDefinition = "TEXT")
    private String drugTherapy;

    @Column(name = "weight")
    private String weight;

    // Vital Signs
    @Column(name = "temp")
    private String temp;

    @Column(name = "pulse")
    private String pulse;

    @Column(name = "bp")
    private String bp;

    @Column(name = "spo2")
    private String spo2;

    @Column(name = "cvs")
    private String cvs;

    @Column(name = "rs")
    private String rs;

    @Column(name = "abd")
    private String abd;

    @Column(name = "neuro")
    private String neuro;

    @Column(name = "airway")
    private String airway;

    @Column(name = "neck_movement")
    private String neckMovement;

    @Column(name = "teeth")
    private String teeth;

    @Column(name = "spine")
    private String spine;

    @Column(name = "tm_joint")
    private String tmJoint;

    @Column(name = "dentures")
    private String dentures;

    // Investigations
    @Column(name = "blood_hb")
    private String bloodHb;

    @Column(name = "hct")
    private String hct;

    @Column(name = "glucose")
    private String glucose;

    @Column(name = "bun")
    private String bun;

    @Column(name = "creatinine")
    private String creatinine;

    @Column(name = "test")
    private String test;

    @Column(name = "electrolytes")
    private String electrolytes;

    @Column(name = "lft")
    private String lft;

    @Column(name = "x_ray_chest")
    private String xRayChest;

    @Column(name = "ecg_2d_echo")
    private String ecg2dEcho;

    @Column(name = "ct_scan_mri_ultrasound")
    private String ctScanMriUltrasound;

    @Column(name = "others")
    private String others;

    @Column(name = "asa_status")
    private String asaStatus;

    @Column(name = "any_contraindication", columnDefinition = "TEXT")
    private String anyContraindication;

    @Column(name = "anaesthesia_plan")
    private String anaesthesiaPlan;

    // Special Notes
    @Column(name = "re_evaluation_done")
    private Boolean reEvaluationDone;

    @Column(name = "re_evaluation_dr")
    private String reEvaluationDr;

    @Column(name = "re_evaluation_sign")
    private String reEvaluationSign;

    @Column(name = "re_evaluation_date")
    private LocalDateTime reEvaluationDate;

    @Column(name = "re_evaluation_time")
    private String reEvaluationTime;

    @Column(name = "special_notes_premedication")
    private Boolean specialNotesPremedication;

    @Column(name = "special_notes_nil_by_mouth")
    private Boolean specialNotesNilByMouth;

    @Column(name = "special_notes_consent")
    private Boolean specialNotesConsent;

    @Column(name = "special_notes_high_risk_consent")
    private Boolean specialNotesHighRiskConsent;

    @Column(name = "special_notes_deposit")
    private Boolean specialNotesDeposit;

    @Column(name = "doctor_name")
    private String doctorName;

    @Column(name = "signature")
    private String signature;

    @Column(name = "created_at")
    private LocalDateTime createdAt;

    @Column(name = "updated_at")
    private LocalDateTime updatedAt;

    // Getters and Setters
    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public Long getPatientId() {
        return patientId;
    }

    public void setPatientId(Long patientId) {
        this.patientId = patientId;
    }

    public Long getDoctorId() {
        return doctorId;
    }

    public void setDoctorId(Long doctorId) {
        this.doctorId = doctorId;
    }

    public Long getAdmissionId() {
        return admissionId;
    }

    public void setAdmissionId(Long admissionId) {
        this.admissionId = admissionId;
    }

    public LocalDateTime getDate() {
        return date;
    }

    public void setDate(LocalDateTime date) {
        this.date = date;
    }

    public String getName() {
        return name;
    }

    public void setName(String name) {
        this.name = name;
    }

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

    public String getIpd() {
        return ipd;
    }

    public void setIpd(String ipd) {
        this.ipd = ipd;
    }

    public String getCategory() {
        return category;
    }

    public void setCategory(String category) {
        this.category = category;
    }

    public String getSurgeon() {
        return surgeon;
    }

    public void setSurgeon(String surgeon) {
        this.surgeon = surgeon;
    }

    public String getOperationProposed() {
        return operationProposed;
    }

    public void setOperationProposed(String operationProposed) {
        this.operationProposed = operationProposed;
    }

    public String getPreviousHistoryAllergies() {
        return previousHistoryAllergies;
    }

    public void setPreviousHistoryAllergies(String previousHistoryAllergies) {
        this.previousHistoryAllergies = previousHistoryAllergies;
    }

    public String getDrugTherapy() {
        return drugTherapy;
    }

    public void setDrugTherapy(String drugTherapy) {
        this.drugTherapy = drugTherapy;
    }

    public String getWeight() {
        return weight;
    }

    public void setWeight(String weight) {
        this.weight = weight;
    }

    public String getTemp() {
        return temp;
    }

    public void setTemp(String temp) {
        this.temp = temp;
    }

    public String getPulse() {
        return pulse;
    }

    public void setPulse(String pulse) {
        this.pulse = pulse;
    }

    public String getBp() {
        return bp;
    }

    public void setBp(String bp) {
        this.bp = bp;
    }

    public String getSpo2() {
        return spo2;
    }

    public void setSpo2(String spo2) {
        this.spo2 = spo2;
    }

    public String getCvs() {
        return cvs;
    }

    public void setCvs(String cvs) {
        this.cvs = cvs;
    }

    public String getRs() {
        return rs;
    }

    public void setRs(String rs) {
        this.rs = rs;
    }

    public String getAbd() {
        return abd;
    }

    public void setAbd(String abd) {
        this.abd = abd;
    }

    public String getNeuro() {
        return neuro;
    }

    public void setNeuro(String neuro) {
        this.neuro = neuro;
    }

    public String getAirway() {
        return airway;
    }

    public void setAirway(String airway) {
        this.airway = airway;
    }

    public String getNeckMovement() {
        return neckMovement;
    }

    public void setNeckMovement(String neckMovement) {
        this.neckMovement = neckMovement;
    }

    public String getTeeth() {
        return teeth;
    }

    public void setTeeth(String teeth) {
        this.teeth = teeth;
    }

    public String getSpine() {
        return spine;
    }

    public void setSpine(String spine) {
        this.spine = spine;
    }

    public String getTmJoint() {
        return tmJoint;
    }

    public void setTmJoint(String tmJoint) {
        this.tmJoint = tmJoint;
    }

    public String getDentures() {
        return dentures;
    }

    public void setDentures(String dentures) {
        this.dentures = dentures;
    }

    public String getBloodHb() {
        return bloodHb;
    }

    public void setBloodHb(String bloodHb) {
        this.bloodHb = bloodHb;
    }

    public String getHct() {
        return hct;
    }

    public void setHct(String hct) {
        this.hct = hct;
    }

    public String getGlucose() {
        return glucose;
    }

    public void setGlucose(String glucose) {
        this.glucose = glucose;
    }

    public String getBun() {
        return bun;
    }

    public void setBun(String bun) {
        this.bun = bun;
    }

    public String getCreatinine() {
        return creatinine;
    }

    public void setCreatinine(String creatinine) {
        this.creatinine = creatinine;
    }

    public String getTest() {
        return test;
    }

    public void setTest(String test) {
        this.test = test;
    }

    public String getElectrolytes() {
        return electrolytes;
    }

    public void setElectrolytes(String electrolytes) {
        this.electrolytes = electrolytes;
    }

    public String getLft() {
        return lft;
    }

    public void setLft(String lft) {
        this.lft = lft;
    }

    public String getxRayChest() {
        return xRayChest;
    }

    public void setxRayChest(String xRayChest) {
        this.xRayChest = xRayChest;
    }

    public String getEcg2dEcho() {
        return ecg2dEcho;
    }

    public void setEcg2dEcho(String ecg2dEcho) {
        this.ecg2dEcho = ecg2dEcho;
    }

    public String getCtScanMriUltrasound() {
        return ctScanMriUltrasound;
    }

    public void setCtScanMriUltrasound(String ctScanMriUltrasound) {
        this.ctScanMriUltrasound = ctScanMriUltrasound;
    }

    public String getOthers() {
        return others;
    }

    public void setOthers(String others) {
        this.others = others;
    }

    public String getAsaStatus() {
        return asaStatus;
    }

    public void setAsaStatus(String asaStatus) {
        this.asaStatus = asaStatus;
    }

    public String getAnyContraindication() {
        return anyContraindication;
    }

    public void setAnyContraindication(String anyContraindication) {
        this.anyContraindication = anyContraindication;
    }

    public String getAnaesthesiaPlan() {
        return anaesthesiaPlan;
    }

    public void setAnaesthesiaPlan(String anaesthesiaPlan) {
        this.anaesthesiaPlan = anaesthesiaPlan;
    }

    public Boolean getReEvaluationDone() {
        return reEvaluationDone;
    }

    public void setReEvaluationDone(Boolean reEvaluationDone) {
        this.reEvaluationDone = reEvaluationDone;
    }

    public String getReEvaluationDr() {
        return reEvaluationDr;
    }

    public void setReEvaluationDr(String reEvaluationDr) {
        this.reEvaluationDr = reEvaluationDr;
    }

    public String getReEvaluationSign() {
        return reEvaluationSign;
    }

    public void setReEvaluationSign(String reEvaluationSign) {
        this.reEvaluationSign = reEvaluationSign;
    }

    public LocalDateTime getReEvaluationDate() {
        return reEvaluationDate;
    }

    public void setReEvaluationDate(LocalDateTime reEvaluationDate) {
        this.reEvaluationDate = reEvaluationDate;
    }

    public String getReEvaluationTime() {
        return reEvaluationTime;
    }

    public void setReEvaluationTime(String reEvaluationTime) {
        this.reEvaluationTime = reEvaluationTime;
    }

    public Boolean getSpecialNotesPremedication() {
        return specialNotesPremedication;
    }

    public void setSpecialNotesPremedication(Boolean specialNotesPremedication) {
        this.specialNotesPremedication = specialNotesPremedication;
    }

    public Boolean getSpecialNotesNilByMouth() {
        return specialNotesNilByMouth;
    }

    public void setSpecialNotesNilByMouth(Boolean specialNotesNilByMouth) {
        this.specialNotesNilByMouth = specialNotesNilByMouth;
    }

    public Boolean getSpecialNotesConsent() {
        return specialNotesConsent;
    }

    public void setSpecialNotesConsent(Boolean specialNotesConsent) {
        this.specialNotesConsent = specialNotesConsent;
    }

    public Boolean getSpecialNotesHighRiskConsent() {
        return specialNotesHighRiskConsent;
    }

    public void setSpecialNotesHighRiskConsent(Boolean specialNotesHighRiskConsent) {
        this.specialNotesHighRiskConsent = specialNotesHighRiskConsent;
    }

    public Boolean getSpecialNotesDeposit() {
        return specialNotesDeposit;
    }

    public void setSpecialNotesDeposit(Boolean specialNotesDeposit) {
        this.specialNotesDeposit = specialNotesDeposit;
    }

    public String getDoctorName() {
        return doctorName;
    }

    public void setDoctorName(String doctorName) {
        this.doctorName = doctorName;
    }

    public String getSignature() {
        return signature;
    }

    public void setSignature(String signature) {
        this.signature = signature;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }

    public void setCreatedAt(LocalDateTime createdAt) {
        this.createdAt = createdAt;
    }

    public LocalDateTime getUpdatedAt() {
        return updatedAt;
    }

    public void setUpdatedAt(LocalDateTime updatedAt) {
        this.updatedAt = updatedAt;
    }
}
