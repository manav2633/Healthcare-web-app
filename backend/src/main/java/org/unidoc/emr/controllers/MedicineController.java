package org.unidoc.emr.controllers;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.unidoc.emr.models.Medicine;
import org.unidoc.emr.payloads.request.EncryptedRequest;
import org.unidoc.emr.payloads.request.LongId;
import org.unidoc.emr.payloads.request.OmniReport;
import org.unidoc.emr.payloads.response.EncryptedResponse;
import org.unidoc.emr.repositories.MedicineRepository;
import org.unidoc.emr.utils.Json;
import java.util.stream.Collectors;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;

@RestController
@RequestMapping("/medicines")
public class MedicineController {

        @Autowired
        private MedicineRepository medicineRepo;

        // Payload record for save/update
        public record MedicinePayload(
                        Long medicineId,
                        String medicineName,
                        String form,
                        Boolean isDiscontinued,
                        String manufacturerName,
                        String type,
                        String packSizeLabel,
                        String shortComposition1,
                        String shortComposition2,
                        String comparisonMedicineName) {
        }

        // New payload record for V2 medicine save with variants
        public record MedicineVariantPayload(
                        Long medicineId,
                        String name,
                        String genericName,
                        Long formId,
                        Long strengthId,
                        List<Long> compositionIds, // Changed to List<Long>
                        Integer packSize,
                        Double defaultMrp,
                        String variantSearchKey,
                        Integer rankOrder,
                        Long ownerTenantId) {
        }

        // POST /ipd/medicines/save → create or update
        @PostMapping("/save")
        public EncryptedResponse saveMedicine(@RequestBody EncryptedRequest req, HttpServletRequest request)
                        throws Exception {
                MedicinePayload body = Json.deserialize(MedicinePayload.class, req.data());

                Medicine medicine;
                if (body.medicineId() != null) {
                        medicine = medicineRepo.findById(body.medicineId())
                                        .orElseThrow(() -> new RuntimeException(
                                                        "Medicine not found with id: " + body.medicineId()));
                } else {
                        medicine = new Medicine();
                }

                medicine.setMedicineName(body.medicineName());
                medicine.setForm(body.form());
                medicine.setIsDiscontinued(body.isDiscontinued());
                medicine.setManufacturerName(body.manufacturerName());
                medicine.setType(body.type());
                medicine.setPackSizeLabel(body.packSizeLabel());
                medicine.setShortComposition1(body.shortComposition1());
                medicine.setShortComposition2(body.shortComposition2());
                medicine.setComparisonMedicineName(body.comparisonMedicineName());

                medicine = medicineRepo.save(medicine);
                return new EncryptedResponse(Map.of("success", true, "medicine", medicine));
        }

        // POST /ipd/medicines/delete
        @PostMapping("/delete")
        public EncryptedResponse deleteMedicine(@RequestBody EncryptedRequest req, HttpServletRequest request)
                        throws Exception {
                LongId body = Json.deserialize(LongId.class, req.data());
                medicineRepo.deleteById(body.id());
                return new EncryptedResponse("Medicine deleted successfully");
        }

        // POST /ipd/medicines/list → paginated search
        @PostMapping("/list")
        public EncryptedResponse getMedicines(@Valid @RequestBody EncryptedRequest req) throws Exception {
                var body = Json.deserialize(OmniReport.class, req.data());
                var pageable = body.pageable();
                var search = body.search();

                var result = medicineRepo.getMedicinesReport(search, pageable);
                return new EncryptedResponse(result);
        }

        // POST /ipd/medicines/view → get by id
        @PostMapping("/view")
        public EncryptedResponse viewMedicine(@RequestBody EncryptedRequest req, HttpServletRequest request)
                        throws Exception {
                LongId body = Json.deserialize(LongId.class, req.data());
                var medicine = medicineRepo.findById(body.id())
                                .orElseThrow(() -> new RuntimeException("Medicine not found with id: " + body.id()));
                return new EncryptedResponse(medicine);
        }

        @PostMapping("/save-medicine-v2")
        public EncryptedResponse saveMedicineV2(@RequestBody EncryptedRequest req, HttpServletRequest request)
                        throws Exception {
                record SaveMedicinePayload(
                                Long medicineId,
                                String name,
                                String genericName,
                                Long formId,
                                Long strengthId,
                                List<Long> compositionIds,
                                Integer packSize,
                                Double defaultMrp,
                                String variantSearchKey,
                                Integer rankOrder,
                                Long ownerTenantId) {
                }

                var body = Json.deserialize(SaveMedicinePayload.class, req.data());

                try {
                        // Filter out nulls from compositionIds
                        Long[] compositionIdsArray = body.compositionIds() != null
                                        ? body.compositionIds().stream()
                                                        .filter(id -> id != null)
                                                        .toArray(Long[]::new)
                                        : new Long[0];

                        Map<String, Object> result;

                        if (body.medicineId() != null && body.medicineId() > 0) {
                                // Update variant for existing medicine
                                result = medicineRepo.saveMedicineVariantCompleteV2(
                                                body.medicineId(),
                                                body.formId(),
                                                body.strengthId(),
                                                compositionIdsArray,
                                                body.packSize(),
                                                body.defaultMrp(),
                                                body.variantSearchKey(),
                                                body.rankOrder(),
                                                body.ownerTenantId());
                        } else {
                                // Create new medicine with variant
                                result = medicineRepo.saveMedicineAndVariantCompleteV2(
                                                body.name(),
                                                body.genericName(),
                                                body.formId(),
                                                body.strengthId(),
                                                compositionIdsArray,
                                                body.packSize(),
                                                body.defaultMrp(),
                                                body.variantSearchKey(),
                                                body.rankOrder(),
                                                body.ownerTenantId());
                        }

                        return new EncryptedResponse(Map.of(
                                        "success", true,
                                        "message", "Medicine saved successfully",
                                        "data", result));
                } catch (Exception e) {
                        e.printStackTrace();
                        return new EncryptedResponse(Map.of(
                                        "success", false,
                                        "message", e.getMessage()));
                }
        }

        // NEW ENDPOINT 2: POST /medicines/search-medicine-with-variant
        @PostMapping("/search-medicine-with-variant")
        public EncryptedResponse searchMedicineWithVariant(@Valid @RequestBody EncryptedRequest req,
                        HttpServletRequest request) throws Exception {

                // Added medicineVariantId to the payload record
                record SearchMedicinePayload(String search, Integer limit, Long tenantId, Long medicineVariantId) {
                }

                var body = Json.deserialize(SearchMedicinePayload.class, req.data());

                // Pass the optional ID to the repository
                var result = medicineRepo.searchMedicinesWithAllVariants(
                                body.search(),
                                body.limit(),
                                body.medicineVariantId());

                return new EncryptedResponse(Map.of(
                                "success", true,
                                "results", result,
                                "total", result.size()));
        }

        // Controller Methods

        @PostMapping("/get-forms")
        public EncryptedResponse getForms(@RequestBody EncryptedRequest req, HttpServletRequest request)
                        throws Exception {
                record GetFormsPayload(String search, Integer limit) {
                }
                var body = Json.deserialize(GetFormsPayload.class, req.data());

                var result = medicineRepo.getForms(body.search(), body.limit());

                return new EncryptedResponse(Map.of(
                                "success", true,
                                "results", result,
                                "total", result.size()));
        }

        @PostMapping("/create-form")
        public EncryptedResponse createForm(@RequestBody EncryptedRequest req, HttpServletRequest request)
                        throws Exception {
                record CreateFormPayload(String name, String displayName, String code) {
                }
                var body = Json.deserialize(CreateFormPayload.class, req.data());

                if (body.name() == null || body.name().trim().isEmpty()) {
                        return new EncryptedResponse(Map.of("success", false, "message", "Name is required"));
                }

                try {
                        Long formId = medicineRepo.createForm(body.name(), body.displayName(), body.code());
                        return new EncryptedResponse(Map.of(
                                        "success", true,
                                        "message", "Form created successfully",
                                        "formId", formId));
                } catch (Exception e) {
                        return new EncryptedResponse(Map.of("success", false, "message", e.getMessage()));
                }
        }

        @PostMapping("/get-strengths")
        public EncryptedResponse getStrengths(@RequestBody EncryptedRequest req, HttpServletRequest request)
                        throws Exception {
                record GetStrengthsPayload(String search, Integer limit) {
                }
                var body = Json.deserialize(GetStrengthsPayload.class, req.data());

                var result = medicineRepo.getStrengths(body.search(), body.limit());

                return new EncryptedResponse(Map.of(
                                "success", true,
                                "results", result,
                                "total", result.size()));
        }

        @PostMapping("/create-strength")
        public EncryptedResponse createStrength(@RequestBody EncryptedRequest req, HttpServletRequest request)
                        throws Exception {
                record CreateStrengthPayload(String name, String unit, String displayName, String code) {
                }
                var body = Json.deserialize(CreateStrengthPayload.class, req.data());

                if (body.name() == null || body.name().trim().isEmpty()) {
                        return new EncryptedResponse(Map.of("success", false, "message", "Name is required"));
                }

                try {
                        Long strengthId = medicineRepo.createStrength(
                                        body.name(),
                                        body.unit(),
                                        body.displayName(),
                                        body.code());
                        return new EncryptedResponse(Map.of(
                                        "success", true,
                                        "message", "Strength created successfully",
                                        "strengthId", strengthId));
                } catch (Exception e) {
                        return new EncryptedResponse(Map.of("success", false, "message", e.getMessage()));
                }
        }

        @PostMapping("/get-compositions")
        public EncryptedResponse getCompositions(@RequestBody EncryptedRequest req, HttpServletRequest request)
                        throws Exception {
                record GetCompositionsPayload(String search, Integer limit, Integer offset) {
                }
                var body = Json.deserialize(GetCompositionsPayload.class, req.data());

                var result = medicineRepo.getCompositions(
                                body.search(),
                                body.limit() != null ? body.limit() : 20,
                                body.offset() != null ? body.offset() : 0);

                return new EncryptedResponse(Map.of(
                                "success", true,
                                "results", result,
                                "total", result.size()));
        }

        @PostMapping("/create-compositions")
        public EncryptedResponse createCompositions(@RequestBody EncryptedRequest req, HttpServletRequest request)
                        throws Exception {
                record CompositionItem(String name, String value) {
                }
                record CreateCompositionsPayload(List<CompositionItem> compositions) {
                }

                var body = Json.deserialize(CreateCompositionsPayload.class, req.data());

                if (body.compositions() == null || body.compositions().isEmpty()) {
                        return new EncryptedResponse(Map.of("success", false, "message", "Compositions are required"));
                }

                try {
                        List<Map<String, String>> compositionsMap = body.compositions().stream()
                                        .map(item -> {
                                                Map<String, String> map = new HashMap<>();
                                                map.put("name", item.name());
                                                map.put("value", item.value() != null ? item.value() : "");
                                                return map;
                                        })
                                        .collect(Collectors.toList());

                        var result = medicineRepo.createCompositionsWithGroup(compositionsMap);

                        String compositionIds = result.get("composition_ids") != null
                                        ? result.get("composition_ids").toString()
                                        : null;
                        Object groupCompositionId = result.get("group_composition_id");

                        Map<String, Object> response = new HashMap<>();
                        response.put("success", true);
                        response.put("message", "Compositions created successfully");
                        response.put("compositionIds", compositionIds);
                        response.put("groupCompositionId", groupCompositionId);

                        return new EncryptedResponse(response);
                } catch (Exception e) {
                        e.printStackTrace(); // Log the full error
                        return new EncryptedResponse(Map.of("success", false, "message", e.getMessage()));
                }
        }

        @PostMapping("/get-medicine-variants-by-id")
        public EncryptedResponse getMedicineVariantsById(@Valid @RequestBody EncryptedRequest req,
                        HttpServletRequest request) throws Exception {

                record GetMedicineVariantsPayload(Long medicineId) {
                }

                var body = Json.deserialize(GetMedicineVariantsPayload.class, req.data());

                if (body.medicineId() == null) {
                        return new EncryptedResponse(Map.of(
                                        "success", false,
                                        "message", "Medicine ID is required"));
                }

                var result = medicineRepo.getMedicineVariantsById(body.medicineId());

                return new EncryptedResponse(Map.of(
                                "success", true,
                                "data", result));
        }
}
