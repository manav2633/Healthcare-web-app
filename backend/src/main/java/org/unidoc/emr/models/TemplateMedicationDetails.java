package org.unidoc.emr.models;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "template_medication_details")
public class TemplateMedicationDetails {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "template_id")
    private Long templateId;

    @Column(name = "medicine_id")
    private Long medicineId;

    @Column(name = "medicine_name")
    private String medicineName;

    @Column(name = "medication_varient_id")
    private Long medicationVarientId;

    @Column(name = "medication_varient_key")
    private String medicationVarientKey;

    @Column(name = "form")
    private String form;

    @Column(name = "form_id")
    private Long formId;

    @Column(name = "strength")
    private String strength;

    @Column(name = "strength_id")
    private Long strengthId;

    @Column(name = "composition_display")
    private String compositionDisplay;

    @Column(name = "dosage")
    private String dosage;

    @Column(name = "duration")
    private String duration;

    @Column(name = "when_to_take")
    private String when;

    @Column(name = "remark")
    private String remark;

    @Column(name = "route")
    private String route;

    @Column(name = "instructions")
    private String instructions;

    // Default Constructor
    public TemplateMedicationDetails() {
    }

    // Constructor with all fields
    public TemplateMedicationDetails(Long templateId, Long medicineId, String medicineName,
            Long medicationVarientId, String medicationVarientKey, String form, Long formId,
            String strength, Long strengthId, String compositionDisplay, String dosage,
            String duration, String when, String remark, String route, String instructions) {
        this.templateId = templateId;
        this.medicineId = medicineId;
        this.medicineName = medicineName;
        this.medicationVarientId = medicationVarientId;
        this.medicationVarientKey = medicationVarientKey;
        this.form = form;
        this.formId = formId;
        this.strength = strength;
        this.strengthId = strengthId;
        this.compositionDisplay = compositionDisplay;
        this.dosage = dosage;
        this.duration = duration;
        this.when = when;
        this.remark = remark;
        this.route = route;
        this.instructions = instructions;
    }

    // Constructor with essential fields
    public TemplateMedicationDetails(Long templateId, Long medicineId, String medicineName,
            Long medicationVarientId, String medicationVarientKey, String form, Long formId,
            String strength, Long strengthId, String dosage, String duration, String when) {
        this.templateId = templateId;
        this.medicineId = medicineId;
        this.medicineName = medicineName;
        this.medicationVarientId = medicationVarientId;
        this.medicationVarientKey = medicationVarientKey;
        this.form = form;
        this.formId = formId;
        this.strength = strength;
        this.strengthId = strengthId;
        this.dosage = dosage;
        this.duration = duration;
        this.when = when;
    }

    // Legacy Constructor (for backward compatibility)
    public TemplateMedicationDetails(Long templateId, String medicineName, String dosage,
            String duration, String route, String instructions) {
        this.templateId = templateId;
        this.medicineName = medicineName;
        this.dosage = dosage;
        this.duration = duration;
        this.route = route;
        this.instructions = instructions;
    }

    // Getters and Setters
    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public Long getTemplateId() {
        return templateId;
    }

    public void setTemplateId(Long templateId) {
        this.templateId = templateId;
    }

    public Long getMedicineId() {
        return medicineId;
    }

    public void setMedicineId(Long medicineId) {
        this.medicineId = medicineId;
    }

    public String getMedicineName() {
        return medicineName;
    }

    public void setMedicineName(String medicineName) {
        this.medicineName = medicineName;
    }

    public Long getMedicationVarientId() {
        return medicationVarientId;
    }

    public void setMedicationVarientId(Long medicationVarientId) {
        this.medicationVarientId = medicationVarientId;
    }

    public String getMedicationVarientKey() {
        return medicationVarientKey;
    }

    public void setMedicationVarientKey(String medicationVarientKey) {
        this.medicationVarientKey = medicationVarientKey;
    }

    public String getForm() {
        return form;
    }

    public void setForm(String form) {
        this.form = form;
    }

    public Long getFormId() {
        return formId;
    }

    public void setFormId(Long formId) {
        this.formId = formId;
    }

    public String getStrength() {
        return strength;
    }

    public void setStrength(String strength) {
        this.strength = strength;
    }

    public Long getStrengthId() {
        return strengthId;
    }

    public void setStrengthId(Long strengthId) {
        this.strengthId = strengthId;
    }

    public String getCompositionDisplay() {
        return compositionDisplay;
    }

    public void setCompositionDisplay(String compositionDisplay) {
        this.compositionDisplay = compositionDisplay;
    }

    public String getDosage() {
        return dosage;
    }

    public void setDosage(String dosage) {
        this.dosage = dosage;
    }

    public String getDuration() {
        return duration;
    }

    public void setDuration(String duration) {
        this.duration = duration;
    }

    public String getWhen() {
        return when;
    }

    public void setWhen(String when) {
        this.when = when;
    }

    public String getRemark() {
        return remark;
    }

    public void setRemark(String remark) {
        this.remark = remark;
    }

    public String getRoute() {
        return route;
    }

    public void setRoute(String route) {
        this.route = route;
    }

    public String getInstructions() {
        return instructions;
    }

    public void setInstructions(String instructions) {
        this.instructions = instructions;
    }
}