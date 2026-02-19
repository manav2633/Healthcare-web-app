package org.unidoc.emr.controllers;

import java.util.Map;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.unidoc.emr.models.TemplateEntity;
import org.unidoc.emr.models.User;
import org.unidoc.emr.payloads.request.EncryptedRequest;
import org.unidoc.emr.payloads.request.LongId;
import org.unidoc.emr.payloads.response.EncryptedResponse;
import org.unidoc.emr.repositories.TemplateEntityRepository;
import org.unidoc.emr.utils.Json;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/templates")
public class TemplateEntityController {

    @Autowired
    private TemplateEntityRepository templateRepository;

    public record TemplatePayload(
            Long id,
            String templateName,
            String templateDescription,
            String templateType,
            Object templateContent,
            Object groups,
            Object versionHistory,
            String status) {
    }

    public record TemplateListItem(
            Long id,
            String templateName,
            String templateDescription,
            String templateType,
            Object groups,
            Integer versionHistoryCount,
            String status,
            Long tenantId,
            java.time.LocalDateTime createdAt,
            Long createdBy,
            java.time.LocalDateTime updatedAt,
            Long updatedBy) {
    }

    @PostMapping("/save")
    public EncryptedResponse saveTemplate(@RequestBody EncryptedRequest req, HttpServletRequest request)
            throws Exception {
        TemplatePayload body = Json.deserialize(TemplatePayload.class, req.data());
        var user = (User) request.getAttribute("user");

        TemplateEntity template;
        boolean isUpdate = body.id() != null;
        
        if (isUpdate) {
            template = templateRepository.findById(body.id())
                    .orElseThrow(() -> new RuntimeException("Template not found with id: " + body.id()));
            
            // Create version snapshot before updating
            java.util.List<java.util.Map<String, Object>> versionHistory;
            if (template.getVersionHistory() instanceof java.util.List) {
                versionHistory = new java.util.ArrayList<>((java.util.List) template.getVersionHistory());
            } else {
                versionHistory = new java.util.ArrayList<>();
            }
            
            // Add current state to version history
            java.util.Map<String, Object> versionSnapshot = new java.util.HashMap<>();
            versionSnapshot.put("version", versionHistory.size() + 1);
            versionSnapshot.put("templateName", template.getTemplateName());
            versionSnapshot.put("templateDescription", template.getTemplateDescription());
            versionSnapshot.put("templateType", template.getTemplateType());
            versionSnapshot.put("templateContent", template.getTemplateContent());
            versionSnapshot.put("groups", template.getGroups());
            versionSnapshot.put("status", template.getStatus());
            versionSnapshot.put("savedAt", java.time.LocalDateTime.now().toString());
            versionSnapshot.put("savedBy", user.getId());
            versionSnapshot.put("savedByName", user.getFirstName() + " " + user.getLastName());
            
            versionHistory.add(versionSnapshot);
            template.setVersionHistory(versionHistory);
        } else {
            template = new TemplateEntity();
            template.setTenantId(user.getTenant().getId());
            template.setCreatedBy(user.getId());
            template.setVersionHistory(new java.util.ArrayList<>());
        }

        template.setTemplateName(body.templateName());
        template.setTemplateDescription(body.templateDescription());
        template.setTemplateType(body.templateType());
        template.setTemplateContent(body.templateContent());
        template.setGroups(body.groups());
        template.setStatus(body.status() != null ? body.status() : "active");
        template.setUpdatedBy(user.getId());

        template = templateRepository.save(template);
        return new EncryptedResponse(Map.of("success", true, "template", template, "isUpdate", isUpdate));
    }

    @PostMapping("/list")
    public EncryptedResponse getAllTemplates(@Valid @RequestBody EncryptedRequest req, HttpServletRequest request)
            throws Exception {
        var user = (User) request.getAttribute("user");
        var templates = templateRepository.findByTenantId(user.getTenant().getId());
        
        var templateList = templates.stream().map(t -> {
            int versionCount = 0;
            if (t.getVersionHistory() != null) {
                if (t.getVersionHistory() instanceof java.util.List) {
                    versionCount = ((java.util.List<?>) t.getVersionHistory()).size();
                } else if (t.getVersionHistory() instanceof java.util.Map) {
                    versionCount = ((java.util.Map<?, ?>) t.getVersionHistory()).size();
                }
            }
            
            return new TemplateListItem(
                t.getId(),
                t.getTemplateName(),
                t.getTemplateDescription(),
                t.getTemplateType(),
                t.getGroups(),
                versionCount,
                t.getStatus(),
                t.getTenantId(),
                t.getCreatedAt(),
                t.getCreatedBy(),
                t.getUpdatedAt(),
                t.getUpdatedBy()
            );
        }).toList();
        
        return new EncryptedResponse(templateList);
    }

    @PostMapping("/list-active")
    public EncryptedResponse getActiveTemplates(@Valid @RequestBody EncryptedRequest req, HttpServletRequest request)
            throws Exception {
        var user = (User) request.getAttribute("user");
        var templates = templateRepository.findByTenantIdAndStatus(user.getTenant().getId(), "active");
        
        var templateList = templates.stream().map(t -> {
            int versionCount = 0;
            if (t.getVersionHistory() != null) {
                if (t.getVersionHistory() instanceof java.util.List) {
                    versionCount = ((java.util.List<?>) t.getVersionHistory()).size();
                } else if (t.getVersionHistory() instanceof java.util.Map) {
                    versionCount = ((java.util.Map<?, ?>) t.getVersionHistory()).size();
                }
            }
            
            return new TemplateListItem(
                t.getId(),
                t.getTemplateName(),
                t.getTemplateDescription(),
                t.getTemplateType(),
                t.getGroups(),
                versionCount,
                t.getStatus(),
                t.getTenantId(),
                t.getCreatedAt(),
                t.getCreatedBy(),
                t.getUpdatedAt(),
                t.getUpdatedBy()
            );
        }).toList();
        
        return new EncryptedResponse(templateList);
    }

    @PostMapping("/view")
    public EncryptedResponse viewTemplate(@RequestBody EncryptedRequest req, HttpServletRequest request)
            throws Exception {
        LongId body = Json.deserialize(LongId.class, req.data());
        var user = (User) request.getAttribute("user");
        var template = templateRepository.findByIdAndTenantId(body.id(), user.getTenant().getId())
                .orElseThrow(() -> new RuntimeException("Template not found with id: " + body.id()));
        return new EncryptedResponse(template);
    }



    @PostMapping("/delete")
    public EncryptedResponse deleteTemplate(@RequestBody EncryptedRequest req, HttpServletRequest request)
            throws Exception {
        LongId body = Json.deserialize(LongId.class, req.data());
        var user = (User) request.getAttribute("user");
        var template = templateRepository.findByIdAndTenantId(body.id(), user.getTenant().getId())
                .orElseThrow(() -> new RuntimeException("Template not found with id: " + body.id()));
        
        template.setStatus("deleted");
        template.setUpdatedBy(user.getId());
        templateRepository.save(template);
        
        return new EncryptedResponse("Template deleted successfully");
    }

    @PostMapping("/list-by-type")
    public EncryptedResponse getTemplatesByType(@RequestBody EncryptedRequest req, HttpServletRequest request)
            throws Exception {
        var body = Json.deserialize(Map.class, req.data());
        var user = (User) request.getAttribute("user");
        String templateType = (String) body.get("templateType");
        var templates = templateRepository.findByTenantId(user.getTenant().getId())
                .stream()
                .filter(t -> templateType.equals(t.getTemplateType()))
                .toList();
        
        var templateList = templates.stream().map(t -> {
            int versionCount = 0;
            if (t.getVersionHistory() != null) {
                if (t.getVersionHistory() instanceof java.util.List) {
                    versionCount = ((java.util.List<?>) t.getVersionHistory()).size();
                } else if (t.getVersionHistory() instanceof java.util.Map) {
                    versionCount = ((java.util.Map<?, ?>) t.getVersionHistory()).size();
                }
            }
            
            return new TemplateListItem(
                t.getId(),
                t.getTemplateName(),
                t.getTemplateDescription(),
                t.getTemplateType(),
                t.getGroups(),
                versionCount,
                t.getStatus(),
                t.getTenantId(),
                t.getCreatedAt(),
                t.getCreatedBy(),
                t.getUpdatedAt(),
                t.getUpdatedBy()
            );
        }).toList();
        
        return new EncryptedResponse(templateList);
    }

    @PostMapping("/activate")
    public EncryptedResponse activateTemplate(@RequestBody EncryptedRequest req, HttpServletRequest request)
            throws Exception {
        LongId body = Json.deserialize(LongId.class, req.data());
        var user = (User) request.getAttribute("user");
        var template = templateRepository.findByIdAndTenantId(body.id(), user.getTenant().getId())
                .orElseThrow(() -> new RuntimeException("Template not found with id: " + body.id()));
        
        template.setStatus("active");
        template.setUpdatedBy(user.getId());
        templateRepository.save(template);
        
        return new EncryptedResponse(Map.of("success", true, "message", "Template activated successfully"));
    }

    @PostMapping("/deactivate")
    public EncryptedResponse deactivateTemplate(@RequestBody EncryptedRequest req, HttpServletRequest request)
            throws Exception {
        LongId body = Json.deserialize(LongId.class, req.data());
        var user = (User) request.getAttribute("user");
        var template = templateRepository.findByIdAndTenantId(body.id(), user.getTenant().getId())
                .orElseThrow(() -> new RuntimeException("Template not found with id: " + body.id()));
        
        template.setStatus("inactive");
        template.setUpdatedBy(user.getId());
        templateRepository.save(template);
        
        return new EncryptedResponse(Map.of("success", true, "message", "Template deactivated successfully"));
    }

    @PostMapping("/duplicate")
    public EncryptedResponse duplicateTemplate(@RequestBody EncryptedRequest req, HttpServletRequest request)
            throws Exception {
        LongId body = Json.deserialize(LongId.class, req.data());
        var user = (User) request.getAttribute("user");
        var original = templateRepository.findByIdAndTenantId(body.id(), user.getTenant().getId())
                .orElseThrow(() -> new RuntimeException("Template not found with id: " + body.id()));
        
        TemplateEntity duplicate = new TemplateEntity();
        duplicate.setTemplateName(original.getTemplateName() + " (Copy)");
        duplicate.setTemplateDescription(original.getTemplateDescription());
        duplicate.setTemplateType(original.getTemplateType());
        duplicate.setTemplateContent(original.getTemplateContent());
        duplicate.setGroups(original.getGroups());
        duplicate.setVersionHistory(new java.util.ArrayList<>());
        duplicate.setStatus("inactive");
        duplicate.setTenantId(user.getTenant().getId());
        duplicate.setCreatedBy(user.getId());
        duplicate.setUpdatedBy(user.getId());
        
        duplicate = templateRepository.save(duplicate);
        return new EncryptedResponse(Map.of("success", true, "template", duplicate));
    }

    @PostMapping("/version-history")
    public EncryptedResponse getVersionHistory(@RequestBody EncryptedRequest req, HttpServletRequest request)
            throws Exception {
        LongId body = Json.deserialize(LongId.class, req.data());
        var user = (User) request.getAttribute("user");
        var template = templateRepository.findByIdAndTenantId(body.id(), user.getTenant().getId())
                .orElseThrow(() -> new RuntimeException("Template not found with id: " + body.id()));
        
        return new EncryptedResponse(Map.of(
            "success", true,
            "templateId", template.getId(),
            "templateName", template.getTemplateName(),
            "versionHistory", template.getVersionHistory() != null ? template.getVersionHistory() : new java.util.ArrayList<>()
        ));
    }

    @PostMapping("/restore-version")
    public EncryptedResponse restoreVersion(@RequestBody EncryptedRequest req, HttpServletRequest request)
            throws Exception {
        var body = Json.deserialize(Map.class, req.data());
        var user = (User) request.getAttribute("user");
        Long templateId = ((Number) body.get("templateId")).longValue();
        Integer versionNumber = ((Number) body.get("version")).intValue();
        
        var template = templateRepository.findByIdAndTenantId(templateId, user.getTenant().getId())
                .orElseThrow(() -> new RuntimeException("Template not found with id: " + templateId));
        
        if (template.getVersionHistory() == null || !(template.getVersionHistory() instanceof java.util.List)) {
            throw new RuntimeException("No version history available");
        }
        
        java.util.List<java.util.Map<String, Object>> versionHistory = (java.util.List) template.getVersionHistory();
        java.util.Map<String, Object> versionToRestore = versionHistory.stream()
            .filter(v -> versionNumber.equals(v.get("version")))
            .findFirst()
            .orElseThrow(() -> new RuntimeException("Version " + versionNumber + " not found"));
        
        // Save current state to version history before restoring
        java.util.Map<String, Object> currentSnapshot = new java.util.HashMap<>();
        currentSnapshot.put("version", versionHistory.size() + 1);
        currentSnapshot.put("templateName", template.getTemplateName());
        currentSnapshot.put("templateDescription", template.getTemplateDescription());
        currentSnapshot.put("templateType", template.getTemplateType());
        currentSnapshot.put("templateContent", template.getTemplateContent());
        currentSnapshot.put("groups", template.getGroups());
        currentSnapshot.put("status", template.getStatus());
        currentSnapshot.put("savedAt", java.time.LocalDateTime.now().toString());
        currentSnapshot.put("savedBy", user.getId());
        currentSnapshot.put("savedByName", user.getFirstName() + " " + user.getLastName());
        currentSnapshot.put("restoredFrom", versionNumber);
        
        versionHistory.add(currentSnapshot);
        
        // Restore from version
        template.setTemplateName((String) versionToRestore.get("templateName"));
        template.setTemplateDescription((String) versionToRestore.get("templateDescription"));
        template.setTemplateType((String) versionToRestore.get("templateType"));
        template.setTemplateContent(versionToRestore.get("templateContent"));
        template.setGroups(versionToRestore.get("groups"));
        template.setStatus((String) versionToRestore.get("status"));
        template.setVersionHistory(versionHistory);
        template.setUpdatedBy(user.getId());
        
        template = templateRepository.save(template);
        return new EncryptedResponse(Map.of(
            "success", true,
            "message", "Template restored to version " + versionNumber,
            "template", template
        ));
    }
}
