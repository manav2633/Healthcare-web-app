package org.unidoc.emr.controllers;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import org.unidoc.emr.models.User;
import org.unidoc.emr.models.VaccinationCategory;
import org.unidoc.emr.models.VaccinationMaster;
import org.unidoc.emr.payloads.request.EncryptedRequest;
import org.unidoc.emr.payloads.request.LongId;
import org.unidoc.emr.payloads.request.OmniReport;
import org.unidoc.emr.payloads.response.EncryptedResponse;
import org.unidoc.emr.repositories.VaccinationCategoryRepository;
import org.unidoc.emr.repositories.VaccinationMasterRepository;
import org.unidoc.emr.utils.Json;

import java.util.Map;

@RestController
@RequestMapping("/vaccination")
public class VaccinationManagementController {

    @Autowired
    private VaccinationCategoryRepository vaccinationCategoryRepo;

    @Autowired
    private VaccinationMasterRepository vaccinationMasterRepo;

    // ============================================
    // VACCINATION CATEGORY ENDPOINTS (5)
    // ============================================

    public record VaccinationCategoryPayload(
            Long id,
            String categoryCode,
            String categoryName,
            Integer minAgeMonths,
            Integer maxAgeMonths,
            Integer sortOrder,
            Boolean isActive) {
    }

    // === 1. CATEGORY CREATE ===
    @PostMapping("/category/create")
    public EncryptedResponse categoryCreate(@Valid @RequestBody EncryptedRequest req, HttpServletRequest request)
            throws Exception {
        VaccinationCategoryPayload body = Json.deserialize(VaccinationCategoryPayload.class, req.data());
        User user = (User) request.getAttribute("user");

        VaccinationCategory category = new VaccinationCategory();
        category.setCategoryCode(body.categoryCode());
        category.setCategoryName(body.categoryName());
        category.setMinAgeMonths(body.minAgeMonths());
        category.setMaxAgeMonths(body.maxAgeMonths());
        category.setSortOrder(body.sortOrder());
        category.setIsActive(body.isActive() != null ? body.isActive() : true);

        if (user != null) {
            category.setCreatedBy(user.getId());
            category.setUpdatedBy(user.getId());
        }

        category = vaccinationCategoryRepo.save(category);
        return new EncryptedResponse(Map.of("success", true, "vaccinationCategory", category));
    }

    // === 2. CATEGORY LIST ===
    @PostMapping("/category/list")
    public EncryptedResponse categoryList(
            @Valid @RequestBody EncryptedRequest req,
            HttpServletRequest request) throws Exception {

        @SuppressWarnings("unchecked")
        Map<String, Object> jsonMap = Json.deserialize(Map.class, req.data());

        // Extract search
        String search = (String) jsonMap.getOrDefault("search", "");

        // Extract custom
        @SuppressWarnings("unchecked")
        Map<String, Object> custom = (Map<String, Object>) jsonMap.get("custom");

        // Normalize filters: handle both flat custom and nested {"custom": {...}}
        Map<String, Object> effectiveFilters = custom;
        if (custom != null && custom.get("custom") instanceof Map) {
            @SuppressWarnings("unchecked")
            Map<String, Object> inner = (Map<String, Object>) custom.get("custom");
            effectiveFilters = inner;
        }

        // Extract isActive
        Boolean isActive = null;
        if (effectiveFilters != null && effectiveFilters.get("isActive") != null) {
            String val = effectiveFilters.get("isActive").toString();
            if ("true".equalsIgnoreCase(val)) {
                isActive = true;
            } else if ("false".equalsIgnoreCase(val)) {
                isActive = false;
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

        var result = vaccinationCategoryRepo.getVaccinationCategoryReport(
                search, isActive, pageable);

        return new EncryptedResponse(result);
    }

    // === 3. CATEGORY VIEW ===
    @PostMapping("/category/view")
    public EncryptedResponse categoryView(@Valid @RequestBody EncryptedRequest req, HttpServletRequest request)
            throws Exception {
        LongId body = Json.deserialize(LongId.class, req.data());
        VaccinationCategory category = vaccinationCategoryRepo.findById(body.id())
                .orElseThrow(() -> new RuntimeException("VaccinationCategory not found with id: " + body.id()));
        return new EncryptedResponse(category);
    }

    // === 4. CATEGORY UPDATE ===
    @PostMapping("/category/update")
    public EncryptedResponse categoryUpdate(@Valid @RequestBody EncryptedRequest req, HttpServletRequest request)
            throws Exception {
        VaccinationCategoryPayload body = Json.deserialize(VaccinationCategoryPayload.class, req.data());

        if (body.id() == null) {
            throw new RuntimeException("id is required for update");
        }

        User user = (User) request.getAttribute("user");
        VaccinationCategory category = vaccinationCategoryRepo.findById(body.id())
                .orElseThrow(() -> new RuntimeException("VaccinationCategory not found with id: " + body.id()));

        category.setCategoryCode(body.categoryCode());
        category.setCategoryName(body.categoryName());
        category.setMinAgeMonths(body.minAgeMonths());
        category.setMaxAgeMonths(body.maxAgeMonths());
        category.setSortOrder(body.sortOrder());
        category.setIsActive(body.isActive() != null ? body.isActive() : true);

        if (user != null) {
            category.setUpdatedBy(user.getId());
        }

        category = vaccinationCategoryRepo.save(category);
        return new EncryptedResponse(Map.of("success", true, "vaccinationCategory", category));
    }

    // === 5. CATEGORY DELETE ===
    @Transactional
    @PostMapping("/category/delete")
    public EncryptedResponse categoryDelete(@Valid @RequestBody EncryptedRequest req, HttpServletRequest request)
            throws Exception {
        LongId body = Json.deserialize(LongId.class, req.data());
        VaccinationCategory category = vaccinationCategoryRepo.findById(body.id())
                .orElseThrow(() -> new RuntimeException("VaccinationCategory not found with id: " + body.id()));

        category.setIsActive(false);
        vaccinationCategoryRepo.save(category);
        return new EncryptedResponse(Map.of("success", true, "message", "Vaccination category deleted successfully"));
    }

    // ============================================
    // VACCINATION MASTER ENDPOINTS (5)
    // ============================================

    public record VaccinationMasterPayload(
            Long id,
            Long categoryId,
            String vaccineName,
            String gender,
            Integer defaultTotalDoses,
            Integer doseGapDays,
            Integer scheduleYear,
            Boolean isMandatory,
            Boolean isActive,
            String notes) {
    }

    // === 6. MASTER CREATE ===
    @PostMapping("/master/create")
    public EncryptedResponse masterCreate(@Valid @RequestBody EncryptedRequest req, HttpServletRequest request)
            throws Exception {
        VaccinationMasterPayload body = Json.deserialize(VaccinationMasterPayload.class, req.data());
        User user = (User) request.getAttribute("user");

        VaccinationMaster vaccination = new VaccinationMaster();
        vaccination.setCategoryId(body.categoryId());
        vaccination.setVaccineName(body.vaccineName());
        vaccination.setGender(body.gender() != null ? body.gender() : "ALL");
        vaccination.setDefaultTotalDoses(body.defaultTotalDoses());
        vaccination.setDoseGapDays(body.doseGapDays());
        vaccination.setScheduleYear(body.scheduleYear());
        vaccination.setIsMandatory(body.isMandatory() != null ? body.isMandatory() : true);
        vaccination.setIsActive(body.isActive() != null ? body.isActive() : true);
        vaccination.setNotes(body.notes());

        if (user != null) {
            vaccination.setCreatedBy(user.getId());
            vaccination.setUpdatedBy(user.getId());
        }

        vaccination = vaccinationMasterRepo.save(vaccination);
        return new EncryptedResponse(Map.of("success", true, "vaccinationMaster", vaccination));
    }

    // === 7. MASTER LIST WITH ADVANCED FILTERING (CORRECTED & WORKING) ===
    @PostMapping("/master/list")
    public EncryptedResponse masterList(@Valid @RequestBody EncryptedRequest req, HttpServletRequest request)
            throws Exception {

        @SuppressWarnings("unchecked")
        Map<String, Object> jsonMap = Json.deserialize(Map.class, req.data());

        // Extract search
        String search = (String) jsonMap.getOrDefault("search", "");

        // Extract custom
        @SuppressWarnings("unchecked")
        Map<String, Object> custom = (Map<String, Object>) jsonMap.get("custom");

        String categoryId = null;
        String gender = null;
        Integer patientAgeMonths = null;
        Boolean isMandatory = null;
        Boolean isActive = null;

        // Normalize filters: handle nested {"custom": {...}} or flat
        Map<String, Object> effectiveFilters = custom;
        if (custom != null && custom.get("custom") instanceof Map) {
            @SuppressWarnings("unchecked")
            Map<String, Object> inner = (Map<String, Object>) custom.get("custom");
            effectiveFilters = inner;
        }

        if (effectiveFilters != null) {
            if (effectiveFilters.get("categoryId") != null)
                categoryId = effectiveFilters.get("categoryId").toString();
            if (effectiveFilters.get("gender") != null)
                gender = effectiveFilters.get("gender").toString();
            if (effectiveFilters.get("patientAgeMonths") != null) {
                try {
                    patientAgeMonths = Integer.valueOf(effectiveFilters.get("patientAgeMonths").toString());
                } catch (NumberFormatException ignored) {
                }
            }
            if (effectiveFilters.get("isMandatory") != null) {
                String val = effectiveFilters.get("isMandatory").toString();
                isMandatory = "true".equalsIgnoreCase(val) ? true : ("false".equalsIgnoreCase(val) ? false : null);
            }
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

        var result = vaccinationMasterRepo.getVaccinationMasterReport(
                search, categoryId, gender, patientAgeMonths, isMandatory, isActive, pageable);

        return new EncryptedResponse(result);
    }

    // === 8. MASTER VIEW ===
    @PostMapping("/master/view")
    public EncryptedResponse masterView(@Valid @RequestBody EncryptedRequest req, HttpServletRequest request)
            throws Exception {
        LongId body = Json.deserialize(LongId.class, req.data());
        VaccinationMaster vaccination = vaccinationMasterRepo.findById(body.id())
                .orElseThrow(() -> new RuntimeException("VaccinationMaster not found with id: " + body.id()));
        return new EncryptedResponse(vaccination);
    }

    // === 9. MASTER UPDATE ===
    @PostMapping("/master/update")
    public EncryptedResponse masterUpdate(@Valid @RequestBody EncryptedRequest req, HttpServletRequest request)
            throws Exception {
        VaccinationMasterPayload body = Json.deserialize(VaccinationMasterPayload.class, req.data());

        if (body.id() == null) {
            throw new RuntimeException("id is required for update");
        }

        User user = (User) request.getAttribute("user");
        VaccinationMaster vaccination = vaccinationMasterRepo.findById(body.id())
                .orElseThrow(() -> new RuntimeException("VaccinationMaster not found with id: " + body.id()));

        vaccination.setCategoryId(body.categoryId());
        vaccination.setVaccineName(body.vaccineName());
        vaccination.setGender(body.gender() != null ? body.gender() : "ALL");
        vaccination.setDefaultTotalDoses(body.defaultTotalDoses());
        vaccination.setDoseGapDays(body.doseGapDays());
        vaccination.setScheduleYear(body.scheduleYear());
        vaccination.setIsMandatory(body.isMandatory() != null ? body.isMandatory() : true);
        vaccination.setIsActive(body.isActive() != null ? body.isActive() : true);
        vaccination.setNotes(body.notes());

        if (user != null) {
            vaccination.setUpdatedBy(user.getId());
        }

        vaccination = vaccinationMasterRepo.save(vaccination);
        return new EncryptedResponse(Map.of("success", true, "vaccinationMaster", vaccination));
    }

    // === 10. MASTER DELETE ===
    @Transactional
    @PostMapping("/master/delete")
    public EncryptedResponse masterDelete(@Valid @RequestBody EncryptedRequest req, HttpServletRequest request)
            throws Exception {
        LongId body = Json.deserialize(LongId.class, req.data());
        VaccinationMaster vaccination = vaccinationMasterRepo.findById(body.id())
                .orElseThrow(() -> new RuntimeException("VaccinationMaster not found with id: " + body.id()));

        vaccination.setIsActive(false);
        vaccinationMasterRepo.save(vaccination);
        return new EncryptedResponse(Map.of("success", true, "message", "Vaccination master deleted successfully"));
    }
}