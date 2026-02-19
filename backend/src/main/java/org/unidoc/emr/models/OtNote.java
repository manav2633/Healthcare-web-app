package org.unidoc.emr.models;

import java.time.LocalDateTime;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "ot_notes")
public class OtNote {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "patient_id", nullable = false)
    private Long patientId;

    @Column(name = "doctor_id", nullable = false)
    private Long doctorId;

    @Column(name = "admission_id")
    private Long admissionId;

    // Patient Information
    @Column(name = "name")
    private String name;

    @Column(name = "age")
    private Integer age;

    @Column(name = "sex")
    private String sex;

    @Column(name = "ipd_no")
    private String ipdNo;

    @Column(name = "doo")
    private String doo;

    @Column(name = "doa")
    private String doa;

    @Column(name = "date")
    private LocalDateTime date;

    @Column(name = "duration_of_surgery")
    private String durationOfSurgery;

    @Column(name = "in_time")
    private String inTime;

    @Column(name = "out_time")
    private String outTime;

    @Column(name = "diagnosis", columnDefinition = "TEXT")
    private String diagnosis;

    // Surgery Section
    @Column(name = "surgery", columnDefinition = "TEXT")
    private String surgery;

    @Column(name = "surgeon_name")
    private String surgeonName;

    @Column(name = "assistant_surgeon")
    private String assistantSurgeon;

    @Column(name = "anaesthetic_name")
    private String anaestheticName;

    @Column(name = "type_of_anaesthesia")
    private String typeOfAnaesthesia;

    @Column(name = "position")
    private String position;

    @Column(name = "tourniquet")
    private String tourniquet;

    @Column(name = "nursing_assistant")
    private String nursingAssistant;

    @Column(name = "nursing_runners")
    private String nursingRunners;

    @Column(name = "under_c_arm_guidance")
    private String underCArmGuidance;

    @Column(name = "steps", columnDefinition = "TEXT")
    private String steps;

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

    public String getIpdNo() {
        return ipdNo;
    }

    public void setIpdNo(String ipdNo) {
        this.ipdNo = ipdNo;
    }

    public String getDoo() {
        return doo;
    }

    public void setDoo(String doo) {
        this.doo = doo;
    }

    public String getDoa() {
        return doa;
    }

    public void setDoa(String doa) {
        this.doa = doa;
    }

    public LocalDateTime getDate() {
        return date;
    }

    public void setDate(LocalDateTime date) {
        this.date = date;
    }

    public String getDurationOfSurgery() {
        return durationOfSurgery;
    }

    public void setDurationOfSurgery(String durationOfSurgery) {
        this.durationOfSurgery = durationOfSurgery;
    }

    public String getInTime() {
        return inTime;
    }

    public void setInTime(String inTime) {
        this.inTime = inTime;
    }

    public String getOutTime() {
        return outTime;
    }

    public void setOutTime(String outTime) {
        this.outTime = outTime;
    }

    public String getDiagnosis() {
        return diagnosis;
    }

    public void setDiagnosis(String diagnosis) {
        this.diagnosis = diagnosis;
    }

    public String getSurgery() {
        return surgery;
    }

    public void setSurgery(String surgery) {
        this.surgery = surgery;
    }

    public String getSurgeonName() {
        return surgeonName;
    }

    public void setSurgeonName(String surgeonName) {
        this.surgeonName = surgeonName;
    }

    public String getAssistantSurgeon() {
        return assistantSurgeon;
    }

    public void setAssistantSurgeon(String assistantSurgeon) {
        this.assistantSurgeon = assistantSurgeon;
    }

    public String getAnaestheticName() {
        return anaestheticName;
    }

    public void setAnaestheticName(String anaestheticName) {
        this.anaestheticName = anaestheticName;
    }

    public String getTypeOfAnaesthesia() {
        return typeOfAnaesthesia;
    }

    public void setTypeOfAnaesthesia(String typeOfAnaesthesia) {
        this.typeOfAnaesthesia = typeOfAnaesthesia;
    }

    public String getPosition() {
        return position;
    }

    public void setPosition(String position) {
        this.position = position;
    }

    public String getTourniquet() {
        return tourniquet;
    }

    public void setTourniquet(String tourniquet) {
        this.tourniquet = tourniquet;
    }

    public String getNursingAssistant() {
        return nursingAssistant;
    }

    public void setNursingAssistant(String nursingAssistant) {
        this.nursingAssistant = nursingAssistant;
    }

    public String getNursingRunners() {
        return nursingRunners;
    }

    public void setNursingRunners(String nursingRunners) {
        this.nursingRunners = nursingRunners;
    }

    public String getUnderCArmGuidance() {
        return underCArmGuidance;
    }

    public void setUnderCArmGuidance(String underCArmGuidance) {
        this.underCArmGuidance = underCArmGuidance;
    }

    public String getSteps() {
        return steps;
    }

    public void setSteps(String steps) {
        this.steps = steps;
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
