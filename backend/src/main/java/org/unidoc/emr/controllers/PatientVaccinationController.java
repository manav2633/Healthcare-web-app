package org.unidoc.emr.controllers;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import org.unidoc.emr.models.User;
import org.unidoc.emr.models.PatientVaccination;
import org.unidoc.emr.models.PatientVaccinationSummary;
import org.unidoc.emr.models.VaccinationMaster;
import org.unidoc.emr.payloads.request.EncryptedRequest;
import org.unidoc.emr.payloads.request.LongId;
import org.unidoc.emr.payloads.request.OmniReport;
import org.unidoc.emr.payloads.response.EncryptedResponse;
import org.unidoc.emr.repositories.PatientVaccinationRepository;
import org.unidoc.emr.repositories.PatientVaccinationSummaryRepository;
import org.unidoc.emr.repositories.VaccinationMasterRepository;
import org.unidoc.emr.utils.Json;
import org.unidoc.emr.repositories.UserRepository; // ADD THIS

import java.time.LocalDate;
import java.time.Period;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/patient-vaccination")
public class PatientVaccinationController {

    @Autowired
    private PatientVaccinationRepository patientVaccinationRepo;

    @Autowired
    private PatientVaccinationSummaryRepository summaryRepo;

    @Autowired
    private VaccinationMasterRepository vaccinationMasterRepo;

    @Autowired
    private UserRepository userRepo; // ADD THIS

    public record PatientVaccinationPayload(
            Long id,
            Long patientId,
            Long vaccinationId,
            Integer doseNumber,
            String vaccinationDate,
            String batchNumber,
            Long administeredBy,
            Long facilityId,
            String adverseEvent,
            Boolean isActive) {
    }

    // === 1. CREATE (AUTO-UPDATES SUMMARY) ===
    @PostMapping("/create")
    public EncryptedResponse create(@Valid @RequestBody EncryptedRequest req, HttpServletRequest request)
            throws Exception {
        PatientVaccinationPayload body = Json.deserialize(PatientVaccinationPayload.class, req.data());
        User user = (User) request.getAttribute("user");

        PatientVaccination patientVaccination = new PatientVaccination();
        patientVaccination.setPatientId(body.patientId());
        patientVaccination.setVaccinationId(body.vaccinationId());
        patientVaccination.setDoseNumber(body.doseNumber());

        if (body.vaccinationDate() != null) {
            patientVaccination.setVaccinationDate(LocalDate.parse(body.vaccinationDate()));
        }

        patientVaccination.setBatchNumber(body.batchNumber());
        patientVaccination.setAdministeredBy(body.administeredBy());
        patientVaccination.setFacilityId(body.facilityId());
        patientVaccination.setAdverseEvent(body.adverseEvent());
        patientVaccination.setIsActive(body.isActive() != null ? body.isActive() : true);

        if (user != null) {
            patientVaccination.setCreatedBy(user.getId());
            patientVaccination.setUpdatedBy(user.getId());
        }

        patientVaccination = patientVaccinationRepo.save(patientVaccination);

        // AUTO-UPDATE SUMMARY
        updatePatientSummary(body.patientId(), user);

        return new EncryptedResponse(Map.of("success", true, "patientVaccination", patientVaccination));
    }

    // === 2. LIST ===
    @PostMapping("/list")
    public EncryptedResponse list(@Valid @RequestBody EncryptedRequest req, HttpServletRequest request)
            throws Exception {

        @SuppressWarnings("unchecked")
        Map<String, Object> jsonMap = Json.deserialize(Map.class, req.data());

        // Extract search
        String search = (String) jsonMap.getOrDefault("search", "");

        // Extract custom
        @SuppressWarnings("unchecked")
        Map<String, Object> custom = (Map<String, Object>) jsonMap.get("custom");

        String patientId = null;
        String vaccinationId = null;
        String categoryId = null;
        Boolean isActive = null;

        // Normalize filters: handle nested {"custom": {...}} or flat custom
        Map<String, Object> effectiveFilters = custom;
        if (custom != null && custom.get("custom") instanceof Map) {
            @SuppressWarnings("unchecked")
            Map<String, Object> inner = (Map<String, Object>) custom.get("custom");
            effectiveFilters = inner;
        }

        if (effectiveFilters != null) {
            if (effectiveFilters.get("patientId") != null)
                patientId = effectiveFilters.get("patientId").toString();
            if (effectiveFilters.get("vaccinationId") != null)
                vaccinationId = effectiveFilters.get("vaccinationId").toString();
            if (effectiveFilters.get("categoryId") != null)
                categoryId = effectiveFilters.get("categoryId").toString();
            if (effectiveFilters.get("isActive") != null) {
                String val = effectiveFilters.get("isActive").toString();
                isActive = "true".equalsIgnoreCase(val) ? true : ("false".equalsIgnoreCase(val) ? false : null);
            }
        }

        // Extract pageable safely
        int pageNumber = 0;
        int pageSize = 20;

        Object pageableObj = jsonMap.get("pageable");
        if (pageableObj instanceof Map<?, ?> pageableMap) {
            Object pn = pageableMap.get("pageNumber");
            Object ps = pageableMap.get("pageSize");
            if (pn instanceof Number)
                pageNumber = ((Number) pn).intValue();
            if (ps instanceof Number)
                pageSize = ((Number) ps).intValue();
        }

        Pageable pageable = PageRequest.of(pageNumber, pageSize);

        // NEW LOGIC: If patientId is provided, return full vaccination schedule
        if (patientId != null && !patientId.isEmpty()) {
            try {
                Long patientIdLong = Long.parseLong(patientId);

                // Fetch patient details from User table
                User patient = userRepo.findById(patientIdLong).orElse(null);

                if (patient != null && patient.getDateOfBirth() != null) {
                    // Get patient's gender
                    String patientGender = patient.getGender();
                    if (patientGender == null || patientGender.trim().isEmpty()) {
                        patientGender = "ALL";
                    }
                    System.out.println("patient patient getId" + patient.getId());
                    System.out.println("patient patientGender" + patient.getGender());
                    // Calculate patient's age in months
                    LocalDate dateOfBirth = patient.getDateOfBirth();
                    LocalDate currentDate = LocalDate.now();
                    Period period = Period.between(dateOfBirth, currentDate);
                    int patientAgeMonths = (period.getYears() * 12) + period.getMonths();
                    System.out.println("patientAgeMonths" + patientAgeMonths);

                    // Get full vaccination schedule with status
                    List<Map<String, Object>> schedule = patientVaccinationRepo.getPatientVaccinationSchedule(
                            patientIdLong,
                            patientAgeMonths,
                            patientGender.toUpperCase(),
                            search,
                            categoryId,
                            isActive);

                    return new EncryptedResponse(Map.of(
                            "success", true,
                            "patientInfo", Map.of(
                                    "patientId", patientIdLong,
                                    "patientName",
                                    (patient.getFirstName() != null ? patient.getFirstName() : "") + " " +
                                            (patient.getLastName() != null ? patient.getLastName() : ""),
                                    "gender", patientGender,
                                    "dateOfBirth", dateOfBirth.toString(),
                                    "ageMonths", patientAgeMonths,
                                    "ageYears", period.getYears()),
                            "schedule", schedule,
                            "totalRecords", schedule.size()));
                }
            } catch (NumberFormatException e) {
                // Fall through to regular query if patientId is invalid
            }
        }

        // EXISTING LOGIC: Regular patient vaccination report (for backward
        // compatibility)
        var result = patientVaccinationRepo.getPatientVaccinationReport(
                search, patientId, vaccinationId, categoryId, isActive, pageable);

        return new EncryptedResponse(result);
    }

    // === 3. VIEW (INCLUDES SUMMARY) ===
    @PostMapping("/view")
    public EncryptedResponse view(@Valid @RequestBody EncryptedRequest req, HttpServletRequest request)
            throws Exception {
        LongId body = Json.deserialize(LongId.class, req.data());
        PatientVaccination patientVaccination = patientVaccinationRepo.findById(body.id())
                .orElseThrow(() -> new RuntimeException("PatientVaccination not found with id: " + body.id()));

        // Get summary for this patient
        PatientVaccinationSummary summary = summaryRepo.findByPatientId(patientVaccination.getPatientId())
                .orElse(null);

        return new EncryptedResponse(Map.of(
                "patientVaccination", patientVaccination,
                "summary", summary != null ? summary : Map.of()));
    }

    // === 4. UPDATE (AUTO-UPDATES SUMMARY) ===
    @PostMapping("/update")
    public EncryptedResponse update(@Valid @RequestBody EncryptedRequest req, HttpServletRequest request)
            throws Exception {
        PatientVaccinationPayload body = Json.deserialize(PatientVaccinationPayload.class, req.data());

        if (body.id() == null) {
            throw new RuntimeException("id is required for update");
        }

        User user = (User) request.getAttribute("user");
        PatientVaccination patientVaccination = patientVaccinationRepo.findById(body.id())
                .orElseThrow(() -> new RuntimeException("PatientVaccination not found with id: " + body.id()));

        patientVaccination.setPatientId(body.patientId());
        patientVaccination.setVaccinationId(body.vaccinationId());
        patientVaccination.setDoseNumber(body.doseNumber());

        if (body.vaccinationDate() != null) {
            patientVaccination.setVaccinationDate(LocalDate.parse(body.vaccinationDate()));
        }

        patientVaccination.setBatchNumber(body.batchNumber());
        patientVaccination.setAdministeredBy(body.administeredBy());
        patientVaccination.setFacilityId(body.facilityId());
        patientVaccination.setAdverseEvent(body.adverseEvent());
        patientVaccination.setIsActive(body.isActive() != null ? body.isActive() : true);

        if (user != null) {
            patientVaccination.setUpdatedBy(user.getId());
        }

        patientVaccination = patientVaccinationRepo.save(patientVaccination);

        // AUTO-UPDATE SUMMARY
        updatePatientSummary(body.patientId(), user);

        return new EncryptedResponse(Map.of("success", true, "patientVaccination", patientVaccination));
    }

    // === 5. DELETE (AUTO-UPDATES SUMMARY) ===
    @Transactional
    @PostMapping("/delete")
    public EncryptedResponse delete(@Valid @RequestBody EncryptedRequest req, HttpServletRequest request)
            throws Exception {
        LongId body = Json.deserialize(LongId.class, req.data());

        PatientVaccination patientVaccination = patientVaccinationRepo.findById(body.id())
                .orElseThrow(() -> new RuntimeException("PatientVaccination not found with id: " + body.id()));

        Long patientId = patientVaccination.getPatientId();
        User user = (User) request.getAttribute("user");

        patientVaccination.setIsActive(false);
        patientVaccinationRepo.save(patientVaccination);

        // AUTO-UPDATE SUMMARY
        updatePatientSummary(patientId, user);

        return new EncryptedResponse(Map.of("success", true, "message", "Patient vaccination deleted successfully"));
    }

    // === HELPER METHOD TO AUTO-UPDATE SUMMARY ===
    private void updatePatientSummary(Long patientId, User user) {
        if (patientId == null)
            return;

        // Get all active vaccinations for this patient
        List<PatientVaccination> vaccinations = patientVaccinationRepo.findAll().stream()
                .filter(v -> v.getPatientId().equals(patientId) && v.getIsActive())
                .toList();

        int completedDoses = vaccinations.size();

        // Calculate total required doses from vaccination master
        int totalRequired = 0;
        for (PatientVaccination v : vaccinations) {
            VaccinationMaster master = vaccinationMasterRepo.findById(v.getVaccinationId()).orElse(null);
            if (master != null) {
                totalRequired += master.getDefaultTotalDoses();
            }
        }

        // Find last vaccination date
        LocalDate lastDate = vaccinations.stream()
                .map(PatientVaccination::getVaccinationDate)
                .max(LocalDate::compareTo)
                .orElse(null);

        // Calculate next due date (simple: last date + 30 days, or customize based on
        // dose_gap_days)
        LocalDate nextDue = lastDate != null ? lastDate.plusDays(30) : null;

        // Update or create summary
        PatientVaccinationSummary summary = summaryRepo.findByPatientId(patientId).orElse(null);

        if (summary == null) {
            summary = new PatientVaccinationSummary();
            summary.setPatientId(patientId);
            if (user != null) {
                summary.setCreatedBy(user.getId());
            }
        }

        summary.setTotalRequiredDoses(totalRequired);
        summary.setCompletedDoses(completedDoses);
        summary.setLastVaccinationDate(lastDate);
        summary.setNextDueDate(nextDue);

        if (user != null) {
            summary.setUpdatedBy(user.getId());
        }

        summaryRepo.save(summary);
    }
}