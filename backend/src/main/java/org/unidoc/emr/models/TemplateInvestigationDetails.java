package org.unidoc.emr.models;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "template_investigation_details")
public class TemplateInvestigationDetails {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "template_id")
    private Long templateId;

    @Column(name = "investigation_name")
    private String investigationName;

    private String notes;

    public TemplateInvestigationDetails() {
    }

    public TemplateInvestigationDetails(Long templateId, String investigationName, String notes) {
        this.templateId = templateId;
        this.investigationName = investigationName;
        this.notes = notes;
    }

    public TemplateInvestigationDetails(Long templateId, String investigationName) {
        this.templateId = templateId;
        this.investigationName = investigationName;

    }

    public Long getId() {
        return id;
    }

    public Long getTemplateId() {
        return templateId;
    }

    public void setTemplateId(Long templateId) {
        this.templateId = templateId;
    }

    public String getInvestigationName() {
        return investigationName;
    }

    public void setInvestigationName(String investigationName) {
        this.investigationName = investigationName;
    }

    public String getNotes() {
        return notes;
    }

    public void setNotes(String notes) {
        this.notes = notes;
    }
}
