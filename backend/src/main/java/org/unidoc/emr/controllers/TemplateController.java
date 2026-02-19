package org.unidoc.emr.controllers;

import java.util.List;
import java.util.Map;
import java.util.HashMap;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.PageImpl;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.unidoc.emr.models.TemplateAdviceDetails;
import org.unidoc.emr.models.TemplateInvestigationDetails;
import org.unidoc.emr.models.TemplateMaster;
import org.unidoc.emr.models.TemplateMedicationDetails;
import org.unidoc.emr.models.PrebuiltAdviceTemplate;
import org.unidoc.emr.models.User;
import org.unidoc.emr.payloads.request.EncryptedRequest;
import org.unidoc.emr.payloads.request.LongId;
import org.unidoc.emr.payloads.request.OmniReport;
import org.unidoc.emr.payloads.response.EncryptedResponse;
import org.unidoc.emr.repositories.TemplateAdviceRepository;
import org.unidoc.emr.repositories.TemplateInvestigationRepository;
import org.unidoc.emr.repositories.TemplateMasterRepository;
import org.unidoc.emr.repositories.TemplateMedicationRepository;
import org.unidoc.emr.repositories.PrebuiltAdviceTemplateRepository;
import org.unidoc.emr.utils.Json;
import com.fasterxml.jackson.annotation.JsonProperty;
import com.fasterxml.jackson.annotation.JsonAlias;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;

@RestController
@RequestMapping("/templates")
public class TemplateController {

    @Autowired
    private TemplateMasterRepository templateRepo;
    @Autowired
    private TemplateInvestigationRepository invRepo;
    @Autowired
    private TemplateMedicationRepository medRepo;
    @Autowired
    private TemplateAdviceRepository advRepo;
    @Autowired
    private PrebuiltAdviceTemplateRepository prebuiltAdviceRepo;

    public record InvestigationPayload(String investigationName, String notes) {
    }

    public record MedicationPayload(
            @JsonProperty("id") Long id,
            @JsonProperty("templateId") Long templateId,
            @JsonProperty("medicineName") String medicineName,
            @JsonProperty("dosage") String dosage,
            @JsonProperty("duration") String duration,
            @JsonProperty("when") String when,
            @JsonProperty("remark") String remark,
            @JsonProperty("form") String form,
            @JsonProperty("strength") String strength,
            @JsonProperty("compositionDisplay") @JsonAlias("composition_display") String compositionDisplay,
            @JsonProperty("medicineId") @JsonAlias("medicine_id") Long medicineId,
            @JsonProperty("medicationVarientId") @JsonAlias("medication_varient_id") Long medicationVarientId,
            @JsonProperty("medicationVarientKey") @JsonAlias("medication_varient_key") String medicationVarientKey,
            @JsonProperty("formId") @JsonAlias("form_id") Long formId,
            @JsonProperty("strengthId") @JsonAlias("strength_id") Long strengthId,
            @JsonProperty("route") String route,
            @JsonProperty("instructions") String instructions) {
    }

    public record AdvicePayload(String adviceText) {
    }

    public record TemplatePayload(Long id, String name, String type, String description,
            List<String> investigations,
            List<MedicationPayload> medications,
            List<AdvicePayload> advice) {
    }

    @PostMapping("/add")
    public EncryptedResponse createTemplate(@RequestBody EncryptedRequest req, HttpServletRequest request)
            throws Exception {
        TemplatePayload body = Json.deserialize(TemplatePayload.class, req.data());
        var currentUser = (User) request.getAttribute("user");

        var template = new TemplateMaster();
        template.setName(body.name());
        template.setType(body.type());
        template.setDescription(body.description());
        if (currentUser != null) {
            template.setUserId(currentUser.getId());
            if (currentUser.getTenant() == null || currentUser.getTenant().getId() == null) {
                throw new IllegalArgumentException("Tenant is required but missing for current user");
            }
            if (currentUser.getBranch() == null || currentUser.getBranch().getId() == null) {
                throw new IllegalArgumentException("Branch is required but missing for current user");
            }
        }
        template.setTenant(currentUser.getTenant().getId());
        template.setBranch(currentUser.getBranch().getId());
        templateRepo.save(template);

        if ("INVESTIGATION".equalsIgnoreCase(body.type()) && body.investigations() != null) {
            for (String investigation : body.investigations()) {
                invRepo.save(new TemplateInvestigationDetails(template.getId(), investigation));
            }
        }

        if ("MEDICATION".equalsIgnoreCase(body.type()) && body.medications() != null) {
            for (var m : body.medications()) {
                var medication = new TemplateMedicationDetails();
                medication.setTemplateId(template.getId());
                medication.setMedicineId(m.medicineId());
                medication.setMedicineName(m.medicineName());
                medication.setMedicationVarientId(m.medicationVarientId());
                medication.setMedicationVarientKey(m.medicationVarientKey());
                medication.setForm(m.form());
                medication.setFormId(m.formId());
                medication.setStrength(m.strength());
                medication.setStrengthId(m.strengthId());
                medication.setCompositionDisplay(m.compositionDisplay());
                medication.setDosage(m.dosage());
                medication.setDuration(m.duration());
                medication.setWhen(m.when());
                medication.setRemark(m.remark());
                medication.setRoute(m.route());
                medication.setInstructions(m.instructions());
                medRepo.save(medication);
            }
        }

        if ("ADVICE".equalsIgnoreCase(body.type()) && body.advice() != null) {
            for (var a : body.advice()) {
                advRepo.save(new TemplateAdviceDetails(template.getId(), a.adviceText()));
            }
        }

        return new EncryptedResponse(template);
    }

    @PostMapping("/create")
    public EncryptedResponse create(@RequestBody EncryptedRequest req, HttpServletRequest request)
            throws Exception {
        TemplatePayload body = Json.deserialize(TemplatePayload.class, req.data());
        var currentUser = (User) request.getAttribute("user");

        var template = new TemplateMaster();
        template.setName(body.name());
        template.setType(body.type());
        template.setDescription(body.description());
        if (currentUser != null) {
            template.setUserId(currentUser.getId());
            if (currentUser.getTenant() == null || currentUser.getTenant().getId() == null) {
                throw new IllegalArgumentException("Tenant is required but missing for current user");
            }
            if (currentUser.getBranch() == null || currentUser.getBranch().getId() == null) {
                throw new IllegalArgumentException("Branch is required but missing for current user");
            }
        }
        template.setTenant(currentUser.getTenant().getId());
        template.setBranch(currentUser.getBranch().getId());
        templateRepo.save(template);
        if ("INVESTIGATION".equalsIgnoreCase(body.type()) && body.investigations() != null) {
            for (String investigation : body.investigations()) {
                invRepo.save(new TemplateInvestigationDetails(template.getId(), investigation));
            }
        }

        if ("MEDICATION".equalsIgnoreCase(body.type()) && body.medications() != null) {
            for (var m : body.medications()) {
                var medication = new TemplateMedicationDetails();
                medication.setTemplateId(template.getId());
                medication.setMedicineId(m.medicineId());
                medication.setMedicineName(m.medicineName());
                medication.setMedicationVarientId(m.medicationVarientId());
                medication.setMedicationVarientKey(m.medicationVarientKey());
                medication.setForm(m.form());
                medication.setFormId(m.formId());
                medication.setStrength(m.strength());
                medication.setStrengthId(m.strengthId());
                medication.setCompositionDisplay(m.compositionDisplay());
                medication.setDosage(m.dosage());
                medication.setDuration(m.duration());
                medication.setWhen(m.when());
                medication.setRemark(m.remark());
                medication.setRoute(m.route());
                medication.setInstructions(m.instructions());
                medRepo.save(medication);
            }
        }

        if ("ADVICE".equalsIgnoreCase(body.type()) && body.advice() != null) {
            for (var a : body.advice()) {
                advRepo.save(new TemplateAdviceDetails(template.getId(), a.adviceText()));
            }
        }

        return new EncryptedResponse(Map.of(
                "success", true,
                "message", "Template created successfully",
                "data", template));
    }

    @Transactional
    @PostMapping("/delete")
    public EncryptedResponse deleteTemplate(@RequestBody EncryptedRequest req, HttpServletRequest request)
            throws Exception {
        LongId body = Json.deserialize(LongId.class, req.data());
        Long id = body.id();
        invRepo.deleteByTemplateId(id);
        medRepo.deleteByTemplateId(id);
        advRepo.deleteByTemplateId(id);
        templateRepo.deleteById(id);

        return new EncryptedResponse("Template deleted");
    }

    @PostMapping("/templates-report")
    public EncryptedResponse getTemplatesReport(
            @Valid @RequestBody EncryptedRequest req, HttpServletRequest request)
            throws Exception {
        var body = Json.deserialize(OmniReport.class, req.data());
        var user = (User) request.getAttribute("user");

        var pageable = body.pageable();
        var search = body.search();
        String type = null;

        if (body.custom() != null)
            type = (String) body.custom().get("type");

        Long userId = user != null ? user.getId() : null;
        var res = templateRepo.getTemplatesReport(search, type, userId, pageable);

        var enrichedContent = res.getContent().stream().map(template -> {

            Map<String, Object> mutableTemplate = new HashMap<>(template);

            Long templateId = ((Number) template.get("id")).longValue();
            String templateType = (String) template.get("type");

            if ("INVESTIGATION".equalsIgnoreCase(templateType)) {
                var investigations = invRepo.findByTemplateId(templateId);
                mutableTemplate.put("investigations", investigations);
            } else if ("MEDICATION".equalsIgnoreCase(templateType)) {
                var medications = medRepo.findByTemplateId(templateId);
                mutableTemplate.put("medications", medications);
            } else if ("ADVICE".equalsIgnoreCase(templateType)) {
                var advice = advRepo.findByTemplateId(templateId);
                mutableTemplate.put("advice", advice);
            }

            return mutableTemplate;
        }).toList();

        var enrichedPage = new PageImpl<>(
                enrichedContent,
                res.getPageable(),
                res.getTotalElements());

        return new EncryptedResponse(enrichedPage);
    }

    @PostMapping("/get-user's-templates")
    public EncryptedResponse getUsersTemplates(HttpServletRequest request) throws Exception {
        var user = (User) request.getAttribute("user");
        Long userId = user != null ? user.getId() : null;
        List<Map<String, Object>> res = templateRepo.getUsersTemplates(userId);
        return new EncryptedResponse(res);
    }

    public record TemplatesByTypePayload(String type) {
    }

    @PostMapping("/get-by-type")
    public EncryptedResponse getTemplatesByType(@RequestBody EncryptedRequest req, HttpServletRequest request)
            throws Exception {
        TemplatesByTypePayload body = Json.deserialize(TemplatesByTypePayload.class, req.data());
        var user = (User) request.getAttribute("user");
        Long userId = user != null ? user.getId() : null;

        List<TemplateMaster> templates;
        if (body.type() != null && !body.type().isEmpty()) {
            templates = templateRepo.findByTypeAndUserId(body.type(), userId);
        } else {
            templates = templateRepo.findByUserId(userId);
        }

        return new EncryptedResponse(templates);
    }

    @PostMapping("/view")
    public EncryptedResponse viewTemplate(@RequestBody EncryptedRequest req, HttpServletRequest request)
            throws Exception {
        LongId body = Json.deserialize(LongId.class, req.data());
        Long id = body.id();

        var template = templateRepo.findById(id).orElseThrow();
        var response = new HashMap<String, Object>();
        response.put("id", template.getId());
        response.put("name", template.getName());
        response.put("type", template.getType());
        response.put("description", template.getDescription());

        if ("INVESTIGATION".equalsIgnoreCase(template.getType())) {
            var investigations = invRepo.findByTemplateId(id);
            response.put("investigations", investigations);
        } else if ("MEDICATION".equalsIgnoreCase(template.getType())) {
            var medications = medRepo.findByTemplateId(id);
            response.put("medications", medications);
        } else if ("ADVICE".equalsIgnoreCase(template.getType())) {
            var advice = advRepo.findByTemplateId(id);
            response.put("advice", advice);
        }

        return new EncryptedResponse(response);
    }

    @PostMapping("/get-template-by-id")
    public EncryptedResponse getTemplateById(@RequestBody EncryptedRequest req, HttpServletRequest request)
            throws Exception {
        LongId body = Json.deserialize(LongId.class, req.data());
        Long id = body.id();

        var template = templateRepo.findById(id).orElseThrow();
        var response = new HashMap<String, Object>();
        response.put("id", template.getId());
        response.put("name", template.getName());
        response.put("type", template.getType());
        response.put("description", template.getDescription());

        if ("INVESTIGATION".equalsIgnoreCase(template.getType())) {
            var investigations = invRepo.findByTemplateId(id);
            response.put("investigations", investigations);
        } else if ("MEDICATION".equalsIgnoreCase(template.getType())) {
            var medications = medRepo.findByTemplateId(id);
            response.put("medications", medications);
        } else if ("ADVICE".equalsIgnoreCase(template.getType())) {
            var advice = advRepo.findByTemplateId(id);
            response.put("advice", advice);
        }

        return new EncryptedResponse(Map.of(
                "success", true,
                "data", response));
    }

    @Transactional
    @PostMapping("/edit")
    public EncryptedResponse updateTemplate(@RequestBody EncryptedRequest req, HttpServletRequest request)
            throws Exception {
        TemplatePayload body = Json.deserialize(TemplatePayload.class, req.data());

        var template = templateRepo.findById(body.id())
                .orElseThrow(() -> new RuntimeException("Template not found with id: " + body.id()));
        template.setName(body.name());
        template.setDescription(body.description());
        template.setType(body.type());

        template = templateRepo.saveAndFlush(template);

        invRepo.deleteByTemplateId(template.getId());
        medRepo.deleteByTemplateId(template.getId());
        advRepo.deleteByTemplateId(template.getId());

        if ("INVESTIGATION".equalsIgnoreCase(template.getType()) && body.investigations() != null) {
            for (String investigation : body.investigations()) {
                var invDetail = new TemplateInvestigationDetails(template.getId(), investigation);
                invRepo.save(invDetail);
            }
        }

        if ("MEDICATION".equalsIgnoreCase(template.getType()) && body.medications() != null) {
            for (var m : body.medications()) {
                var medication = new TemplateMedicationDetails();
                medication.setTemplateId(template.getId());
                medication.setMedicineId(m.medicineId());
                medication.setMedicineName(m.medicineName());
                medication.setMedicationVarientId(m.medicationVarientId());
                medication.setMedicationVarientKey(m.medicationVarientKey());
                medication.setForm(m.form());
                medication.setFormId(m.formId());
                medication.setStrength(m.strength());
                medication.setStrengthId(m.strengthId());
                medication.setCompositionDisplay(m.compositionDisplay());
                medication.setDosage(m.dosage());
                medication.setDuration(m.duration());
                medication.setWhen(m.when());
                medication.setRemark(m.remark());
                medication.setRoute(m.route());
                medication.setInstructions(m.instructions());
                medRepo.save(medication);
            }
        }

        if ("ADVICE".equalsIgnoreCase(template.getType()) && body.advice() != null) {
            for (var a : body.advice()) {
                var advDetail = new TemplateAdviceDetails(template.getId(), a.adviceText());
                advRepo.save(advDetail);
            }
        }

        templateRepo.flush();
        invRepo.flush();
        medRepo.flush();
        advRepo.flush();

        return new EncryptedResponse(template);
    }

    @Transactional
    @PostMapping("/update")
    public EncryptedResponse update(@RequestBody EncryptedRequest req, HttpServletRequest request)
            throws Exception {
        TemplatePayload body = Json.deserialize(TemplatePayload.class, req.data());

        var template = templateRepo.findById(body.id())
                .orElseThrow(() -> new RuntimeException("Template not found with id: " + body.id()));
        template.setName(body.name());
        template.setDescription(body.description());
        template.setType(body.type());

        template = templateRepo.saveAndFlush(template);

        invRepo.deleteByTemplateId(template.getId());
        medRepo.deleteByTemplateId(template.getId());
        advRepo.deleteByTemplateId(template.getId());

        if ("INVESTIGATION".equalsIgnoreCase(template.getType()) && body.investigations() != null) {
            for (String investigation : body.investigations()) {
                var invDetail = new TemplateInvestigationDetails(template.getId(), investigation);
                invRepo.save(invDetail);
            }
        }

        if ("MEDICATION".equalsIgnoreCase(template.getType()) && body.medications() != null) {
            for (var m : body.medications()) {
                var medication = new TemplateMedicationDetails();
                medication.setTemplateId(template.getId());
                medication.setMedicineId(m.medicineId());
                medication.setMedicineName(m.medicineName());
                medication.setMedicationVarientId(m.medicationVarientId());
                medication.setMedicationVarientKey(m.medicationVarientKey());
                medication.setForm(m.form());
                medication.setFormId(m.formId());
                medication.setStrength(m.strength());
                medication.setStrengthId(m.strengthId());
                medication.setCompositionDisplay(m.compositionDisplay());
                medication.setDosage(m.dosage());
                medication.setDuration(m.duration());
                medication.setWhen(m.when());
                medication.setRemark(m.remark());
                medication.setRoute(m.route());
                medication.setInstructions(m.instructions());
                medRepo.save(medication);
            }
        }

        if ("ADVICE".equalsIgnoreCase(template.getType()) && body.advice() != null) {
            for (var a : body.advice()) {
                var advDetail = new TemplateAdviceDetails(template.getId(), a.adviceText());
                advRepo.save(advDetail);
            }
        }

        templateRepo.flush();
        invRepo.flush();
        medRepo.flush();
        advRepo.flush();

        return new EncryptedResponse(Map.of(
                "success", true,
                "message", "Template updated successfully",
                "data", template));
    }

    @PostMapping("/prebuilt-advice-report")
    public EncryptedResponse getPrebuiltAdviceReport(
            @Valid @RequestBody EncryptedRequest req)
            throws Exception {
        var body = Json.deserialize(OmniReport.class, req.data());

        var pageable = body.pageable();
        var search = body.search();
        String category = null;

        if (body.custom() != null)
            category = (String) body.custom().get("category");

        int offset = pageable.getPageNumber() * pageable.getPageSize();
        var data = prebuiltAdviceRepo.getPrebuiltAdviceReport(
                search,
                category,
                pageable.getPageSize(),
                offset);
        var totalElements = prebuiltAdviceRepo.getPrebuiltAdviceReportCount(search, category);
        var totalPages = (int) Math.ceil((double) totalElements / pageable.getPageSize());

        var response = Map.of(
                "content", data,
                "totalElements", totalElements,
                "totalPages", totalPages);

        return new EncryptedResponse(response);
    }

    public record SaveSelectedAdvicePayload(
            List<Long> selectedTemplateIds) {
    }

    @PostMapping("/save-selected-advice")
    public EncryptedResponse saveSelectedAdvice(
            @RequestBody EncryptedRequest req,
            HttpServletRequest request)
            throws Exception {
        SaveSelectedAdvicePayload body = Json.deserialize(SaveSelectedAdvicePayload.class, req.data());
        var user = (User) request.getAttribute("user");

        int createdCount = 0;

        if (body.selectedTemplateIds() != null && !body.selectedTemplateIds().isEmpty()) {
            for (Long templateId : body.selectedTemplateIds()) {
                var prebuiltTemplate = prebuiltAdviceRepo.findByIdWithItems(templateId);
                if (prebuiltTemplate != null) {

                    var template = new TemplateMaster();
                    template.setName(prebuiltTemplate.getTemplateName());
                    template.setType("ADVICE");
                    template.setDescription(prebuiltTemplate.getDescription());
                    if (user != null) {
                        template.setUserId(user.getId());
                        if (user != null) {
                            template.setUserId(user.getId());
                            if (user.getTenant() == null || user.getTenant().getId() == null) {
                                throw new IllegalArgumentException("Tenant is required but missing for current user");
                            }
                            if (user.getBranch() == null || user.getBranch().getId() == null) {
                                throw new IllegalArgumentException("Branch is required but missing for current user");
                            }
                        }
                    }
                    template.setTenant(user.getTenant().getId());
                    template.setBranch(user.getBranch().getId());
                    template = templateRepo.save(template);

                    if (prebuiltTemplate.getItems() != null) {
                        for (var item : prebuiltTemplate.getItems()) {
                            var adviceDetail = new TemplateAdviceDetails(
                                    template.getId(),
                                    item.getAdviceText());
                            advRepo.save(adviceDetail);
                        }
                    }
                    createdCount++;
                }
            }
        }

        return new EncryptedResponse(Map.of(
                "success", true,
                "message", createdCount + " advice template(s) created successfully",
                "count", createdCount));
    }
}
