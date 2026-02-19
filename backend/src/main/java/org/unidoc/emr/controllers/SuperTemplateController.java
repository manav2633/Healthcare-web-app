package org.unidoc.emr.controllers;

import java.util.List;
import java.util.Map;
import java.util.HashMap;
import java.util.ArrayList;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.PageImpl;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.unidoc.emr.models.*;
import org.unidoc.emr.payloads.request.EncryptedRequest;
import org.unidoc.emr.payloads.request.OmniReport;
import org.unidoc.emr.payloads.request.LongId;
import org.unidoc.emr.payloads.response.EncryptedResponse;
import org.unidoc.emr.repositories.*;
import org.unidoc.emr.utils.Json;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;

@RestController
@RequestMapping("/super-templates")
public class SuperTemplateController {

    @Autowired
    private SuperTemplateMasterRepository masterRepo;

    @Autowired
    private SuperTemplateMappingRepository mappingRepo;

    public record SuperTemplatePayload(
            Long id,
            String name,
            String description,
            List<Long> templateIds) {
    }

    @Transactional
    @PostMapping("/add")
    public EncryptedResponse createSuperTemplate(@RequestBody EncryptedRequest req, HttpServletRequest request)
            throws Exception {

        SuperTemplatePayload body = Json.deserialize(SuperTemplatePayload.class, req.data());
        var user = (User) request.getAttribute("user");

        var master = new SuperTemplateMaster();

        master.setName(body.name());
        master.setDescription(body.description());
        if (user != null) {
            master.setUserId(user.getId());
            if (user.getTenant() == null || user.getTenant().getId() == null) {
                throw new IllegalArgumentException("Tenant is required but missing for current user");
            }
            if (user.getBranch() == null || user.getBranch().getId() == null) {
                throw new IllegalArgumentException("Branch is required but missing for current user");
            }
        }
        master.setTenant(user.getTenant().getId());
        master.setBranch(user.getBranch().getId());
        masterRepo.save(master);

        if (body.templateIds() != null) {
            for (Long tid : body.templateIds()) {
                mappingRepo.save(new SuperTemplateMapping(tid, master.getId()));
            }
        }

        return new EncryptedResponse(master);
    }

    @PostMapping("/list")
    public EncryptedResponse getAllSuperTemplates(HttpServletRequest request) throws Exception {
        var user = (User) request.getAttribute("user");
        Long userId = user != null ? user.getId() : null;
        List<SuperTemplateMaster> templates = masterRepo.findByUserId(userId);
        return new EncryptedResponse(templates);
    }

    @PostMapping("/super-templates-report")
    public EncryptedResponse getSuperTemplatesReport(@Valid @RequestBody EncryptedRequest req,
            HttpServletRequest request) throws Exception {
        var body = Json.deserialize(OmniReport.class, req.data());
        var user = (User) request.getAttribute("user");
        var pageable = body.pageable();
        var search = body.search();

        Long userId = user != null ? user.getId() : null;
        var res = masterRepo.getSuperTemplatesReport(search, userId, pageable);

        var enrichedContent = res.getContent().stream().map(superTemplate -> {

            Map<String, Object> mutableSuperTemplate = new HashMap<>(superTemplate);

            Long superTemplateId = ((Number) superTemplate.get("id")).longValue();

            var mappings = mappingRepo.findBySuperTemplateId(superTemplateId);

            List<Map<String, Object>> investigations = new ArrayList<>();
            List<Map<String, Object>> medications = new ArrayList<>();
            List<Map<String, Object>> advice = new ArrayList<>();

            for (SuperTemplateMapping mapping : mappings) {
                var template = templateRepo.findById(mapping.getTemplateId()).orElse(null);
                if (template != null) {
                    Map<String, Object> templateData = new HashMap<>();
                    templateData.put("id", template.getId());
                    templateData.put("name", template.getName());
                    templateData.put("type", template.getType());

                    if ("INVESTIGATION".equalsIgnoreCase(template.getType())) {
                        var invList = invRepo.findByTemplateId(template.getId());
                        templateData.put("investigations", invList);
                        investigations.add(templateData);
                    } else if ("MEDICATION".equalsIgnoreCase(template.getType())) {
                        var medList = medRepo.findByTemplateId(template.getId());
                        templateData.put("medications", medList);
                        medications.add(templateData);
                    } else if ("ADVICE".equalsIgnoreCase(template.getType())) {
                        var advList = advRepo.findByTemplateId(template.getId());
                        templateData.put("advice", advList);
                        advice.add(templateData);
                    }
                }
            }

            mutableSuperTemplate.put("investigations", investigations);
            mutableSuperTemplate.put("medications", medications);
            mutableSuperTemplate.put("advice", advice);

            mutableSuperTemplate.put("investigationCount", investigations.size());
            mutableSuperTemplate.put("medicationCount", medications.size());
            mutableSuperTemplate.put("adviceCount", advice.size());

            return mutableSuperTemplate;
        }).toList();

        var enrichedPage = new PageImpl<>(
                enrichedContent,
                res.getPageable(),
                res.getTotalElements());

        return new EncryptedResponse(enrichedPage);
    }

    @PostMapping("/detail")
    public EncryptedResponse getSuperTemplateDetail(@RequestBody EncryptedRequest req, HttpServletRequest request)
            throws Exception {
        LongId body = Json.deserialize(LongId.class, req.data());
        Long id = body.id();
        var user = (User) request.getAttribute("user");

        Long userId = user != null ? user.getId() : null;

        // === SECURITY CHECK: Only fetch if owned by the current user ===
        SuperTemplateMaster superTemplate = masterRepo.findByIdAndUserId(id, userId)
                .orElseThrow(() -> new RuntimeException("Super template not found or access denied"));

        var mappings = mappingRepo.findBySuperTemplateId(id);

        Map<String, Object> response = new HashMap<>();
        response.put("id", superTemplate.getId());
        response.put("name", superTemplate.getName());
        response.put("description", superTemplate.getDescription());

        List<Long> templateIds = new ArrayList<>();
        List<Map<String, Object>> investigations = new ArrayList<>();
        List<Map<String, Object>> medications = new ArrayList<>();
        List<Map<String, Object>> advice = new ArrayList<>();

        for (SuperTemplateMapping mapping : mappings) {
            templateIds.add(mapping.getTemplateId());
            var template = templateRepo.findById(mapping.getTemplateId()).orElse(null);
            if (template != null) {
                Map<String, Object> templateData = new HashMap<>();
                templateData.put("id", template.getId());
                templateData.put("name", template.getName());
                templateData.put("type", template.getType());
                templateData.put("description", template.getDescription());

                if ("INVESTIGATION".equalsIgnoreCase(template.getType())) {
                    templateData.put("investigations", invRepo.findByTemplateId(template.getId()));
                    investigations.add(templateData);
                } else if ("MEDICATION".equalsIgnoreCase(template.getType())) {
                    templateData.put("medications", medRepo.findByTemplateId(template.getId()));
                    medications.add(templateData);
                } else if ("ADVICE".equalsIgnoreCase(template.getType())) {
                    templateData.put("advice", advRepo.findByTemplateId(template.getId()));
                    advice.add(templateData);
                }
            }
        }

        response.put("templateIds", templateIds);
        response.put("investigations", investigations);
        response.put("medications", medications);
        response.put("advice", advice);

        return new EncryptedResponse(response);
    }

    @PostMapping("/view")
    public EncryptedResponse viewSuperTemplate(@RequestBody EncryptedRequest req, HttpServletRequest request)
            throws Exception {
        return getSuperTemplateDetail(req, request);
    }

    @Autowired
    private TemplateMasterRepository templateRepo;

    @Autowired
    private TemplateInvestigationRepository invRepo;

    @Autowired
    private TemplateMedicationRepository medRepo;

    @Autowired
    private TemplateAdviceRepository advRepo;

    @Transactional
    @PostMapping("/edit")
    public EncryptedResponse editSuperTemplate(@RequestBody EncryptedRequest req, HttpServletRequest request)
            throws Exception {

        SuperTemplatePayload body = Json.deserialize(SuperTemplatePayload.class, req.data());

        if (body.id() == null) {
            throw new RuntimeException("Super template ID is required for editing");
        }

        if (body.name() == null || body.name().trim().isEmpty()) {
            throw new RuntimeException("Super template name is required");
        }

        var master = masterRepo.findById(body.id())
                .orElseThrow(() -> new RuntimeException("Super template not found"));

        master.setName(body.name());
        master.setDescription(body.description());
        masterRepo.save(master);

        mappingRepo.deleteBySuperTemplateId(master.getId());

        if (body.templateIds() != null) {
            for (Long tid : body.templateIds()) {
                mappingRepo.save(new SuperTemplateMapping(tid, master.getId()));
            }
        }

        return new EncryptedResponse(master);
    }

    @Transactional
    @PostMapping("/delete")
    public EncryptedResponse deleteSuperTemplate(@RequestBody EncryptedRequest req, HttpServletRequest request)
            throws Exception {
        LongId body = Json.deserialize(LongId.class, req.data());
        Long id = body.id();

        if (!masterRepo.existsById(id)) {
            throw new RuntimeException("Super template not found with id: " + id);
        }

        mappingRepo.deleteBySuperTemplateId(id);

        masterRepo.deleteById(id);

        return new EncryptedResponse("Super template deleted successfully");
    }
}
