package org.unidoc.emr.models;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "super_template_mapping")
public class SuperTemplateMapping {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "super_template_id")
    private Long superTemplateId;

    @Column(name = "template_id")
    private Long templateId;

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public Long getSuperTemplateId() {
        return superTemplateId;
    }

    public void setSuperTemplateId(Long superTemplateId) {
        this.superTemplateId = superTemplateId;
    }

    public Long getTemplateId() {
        return templateId;
    }

    public void setTemplateId(Long templateId) {
        this.templateId = templateId;
    }

    public SuperTemplateMapping(Long templateId, Long superTemplateId) {
        this.templateId = templateId;
        this.superTemplateId = superTemplateId;
    }

    
    public SuperTemplateMapping() {
    }
}
