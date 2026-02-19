package org.unidoc.emr.models;

import java.sql.Timestamp;

import jakarta.persistence.*;

@Entity
@Table(name = "vitals")

public class Vitals {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private Long userId;

    private String name;

    private boolean bpMeasured;
    private boolean rbs;
    private boolean spo2;
    private boolean pr;
    private boolean rr;
    private boolean temp;
    private boolean height;
    private boolean weight;
    private boolean bmi;

    @Column(updatable = false, insertable = false)
    private java.sql.Timestamp createdAt;

    @Column(updatable = false, insertable = false)
    private java.sql.Timestamp updatedAt;

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public String getName() {
        return name;
    }

    public void setName(String name) {
        this.name = name;
    }

    public boolean isBpMeasured() {
        return bpMeasured;
    }

    public void setBpMeasured(boolean bpMeasured) {
        this.bpMeasured = bpMeasured;
    }

    public boolean isRbs() {
        return rbs;
    }

    public void setRbs(boolean rbs) {
        this.rbs = rbs;
    }

    public boolean isSpo2() {
        return spo2;
    }

    public void setSpo2(boolean spo2) {
        this.spo2 = spo2;
    }

    public boolean isPr() {
        return pr;
    }

    public void setPr(boolean pr) {
        this.pr = pr;
    }

    public boolean isRr() {
        return rr;
    }

    public void setRr(boolean rr) {
        this.rr = rr;
    }

    public boolean isTemp() {
        return temp;
    }

    public void setTemp(boolean temp) {
        this.temp = temp;
    }

    public boolean isHeight() {
        return height;
    }

    public void setHeight(boolean height) {
        this.height = height;
    }

    public boolean isWeight() {
        return weight;
    }

    public void setWeight(boolean weight) {
        this.weight = weight;
    }

    public boolean isBmi() {
        return bmi;
    }

    public void setBmi(boolean bmi) {
        this.bmi = bmi;
    }

    public Timestamp getCreatedAt() {
        return createdAt;
    }

    public void setCreatedAt(Timestamp createdAt) {
        this.createdAt = createdAt;
    }

    public Timestamp getUpdatedAt() {
        return updatedAt;
    }

    public void setUpdatedAt(Timestamp updatedAt) {
        this.updatedAt = updatedAt;
    }

    public Long getUserId() {
        return userId;
    }

    public void setUserId(Long userId) {
        this.userId = userId;
    }

}
