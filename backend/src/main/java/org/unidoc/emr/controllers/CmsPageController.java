package org.unidoc.emr.controllers;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import org.unidoc.emr.models.CmsPage;
import org.unidoc.emr.models.User;
import org.unidoc.emr.payloads.request.EncryptedRequest;
import org.unidoc.emr.payloads.request.LongId;
import org.unidoc.emr.payloads.request.OmniReport;
import org.unidoc.emr.payloads.response.EncryptedResponse;
import org.unidoc.emr.repositories.CmsPageRepository;
import org.unidoc.emr.utils.Json;

import java.util.Map;

@RestController
@RequestMapping("/cms")
public class CmsPageController {

    @Autowired
    private CmsPageRepository cmsPageRepo;

    // Payload for create/update
    public record CmsPagePayload(
            Long id,
            String name,
            String code,
            String description,
            String content, // HTML from TipTap
            Boolean isActive,
            String platformType // "1", "2", "3"
    ) {
    }

    // === CREATE / SAVE ===
    @PostMapping("/save")
    public EncryptedResponse save(@Valid @RequestBody EncryptedRequest req, HttpServletRequest request)
            throws Exception {
        CmsPagePayload body = Json.deserialize(CmsPagePayload.class, req.data());
        User user = (User) request.getAttribute("user");

        CmsPage page;
        boolean isNew = body.id() == null;

        if (!isNew) {
            page = cmsPageRepo.findById(body.id())
                    .orElseThrow(() -> new RuntimeException("CmsPage not found with id: " + body.id()));
        } else {
            page = new CmsPage();
            if (user != null) {
                page.setCreatedBy(Math.toIntExact(user.getId()));
            }
        }

        page.setName(body.name());
        page.setCode(body.code());
        page.setDescription(body.description());
        page.setContent(body.content());
        page.setIsActive(body.isActive() != null ? body.isActive() : true);

        // Convert string to integer for platformType
        Integer platformTypeInt = 3; // Default to 3 (Both)
        if (body.platformType() != null) {
            try {
                platformTypeInt = Integer.valueOf(body.platformType());
            } catch (NumberFormatException e) {
                // If invalid format, default to 3
                platformTypeInt = 3;
            }
        }
        page.setPlatformType(platformTypeInt);

        if (user != null) {
            page.setUpdatedBy(Math.toIntExact(user.getId()));
        }

        page = cmsPageRepo.save(page);
        return new EncryptedResponse(Map.of("success", true, "cmsPage", page));
    }

    // Update view method to return platformType as string:
    @PostMapping("/view")
    public EncryptedResponse view(@Valid @RequestBody EncryptedRequest req, HttpServletRequest request)
            throws Exception {
        LongId body = Json.deserialize(LongId.class, req.data());
        CmsPage page = cmsPageRepo.findById(body.id())
                .orElseThrow(() -> new RuntimeException("CmsPage not found with id: " + body.id()));

        // Use Map.ofEntries for more than 10 entries
        Map<String, Object> response = Map.ofEntries(
                Map.entry("id", page.getId()),
                Map.entry("name", page.getName()),
                Map.entry("code", page.getCode()),
                Map.entry("description", page.getDescription()),
                Map.entry("content", page.getContent()),
                Map.entry("isActive", page.getIsActive()),
                Map.entry("platformType", page.getPlatformType().toString()), // Convert Integer to String
                Map.entry("createdAt", page.getCreatedAt()),
                Map.entry("updatedAt", page.getUpdatedAt()),
                Map.entry("createdBy", page.getCreatedBy()),
                Map.entry("updatedBy", page.getUpdatedBy()));

        return new EncryptedResponse(response);
    }

    // === UPDATE ===
    @PostMapping("/update")
    public EncryptedResponse update(@Valid @RequestBody EncryptedRequest req, HttpServletRequest request)
            throws Exception {
        CmsPagePayload body = Json.deserialize(CmsPagePayload.class, req.data());

        // Validate that id is provided for update
        if (body.id() == null) {
            throw new RuntimeException("id is required for update");
        }

        User user = (User) request.getAttribute("user");

        // Find existing page
        CmsPage page = cmsPageRepo.findById(body.id())
                .orElseThrow(() -> new RuntimeException("CmsPage not found with id: " + body.id()));

        // Update fields
        page.setName(body.name());
        page.setCode(body.code());
        page.setDescription(body.description());
        page.setContent(body.content());
        page.setIsActive(body.isActive() != null ? body.isActive() : true);

        // Convert string to integer for platformType
        Integer platformTypeInt = 3; // Default to 3 (Both)
        if (body.platformType() != null) {
            try {
                platformTypeInt = Integer.valueOf(body.platformType());
            } catch (NumberFormatException e) {
                // If invalid format, default to 3
                platformTypeInt = 3;
            }
        }
        page.setPlatformType(platformTypeInt);

        // Update user info
        if (user != null) {
            page.setUpdatedBy(Math.toIntExact(user.getId()));
        }

        // Save updates
        page = cmsPageRepo.save(page);

        return new EncryptedResponse(Map.of("success", true, "cmsPage", page));
    }

    // === LIST - NOW USING OmniReport EXACTLY LIKE APPOINTMENT REPORT ===
    @PostMapping("/list") // This should handle POST /api/cms/list
    public EncryptedResponse list(@Valid @RequestBody EncryptedRequest req, HttpServletRequest request)
            throws Exception {
        var body = Json.deserialize(OmniReport.class, req.data());

        String search = body.search();

        // Extract custom filters - handle the nested custom object
        Map<String, Object> custom = body.custom();

        String code = null;
        String platformType = null;
        Boolean isActive = null;

        if (custom != null) {
            // Check if custom contains another "custom" object
            Object customObj = custom.get("custom");

            if (customObj instanceof Map) {
                // Handle nested custom object
                @SuppressWarnings("unchecked")
                Map<String, Object> innerCustom = (Map<String, Object>) customObj;

                // Extract code if present
                if (innerCustom.get("code") != null) {
                    code = innerCustom.get("code").toString();
                }

                // Existing platformType extraction
                if (innerCustom.get("platformType") != null) {
                    platformType = innerCustom.get("platformType").toString();
                }

                // Existing isActive extraction
                if (innerCustom.get("isActive") != null) {
                    String val = innerCustom.get("isActive").toString();
                    if ("true".equalsIgnoreCase(val)) {
                        isActive = true;
                    } else if ("false".equalsIgnoreCase(val)) {
                        isActive = false;
                    }
                }
            } else {
                // Handle direct custom properties (fallback)
                if (custom.get("code") != null) {
                    code = custom.get("code").toString();
                }

                if (custom.get("platformType") != null) {
                    platformType = custom.get("platformType").toString();
                }

                if (custom.get("isActive") != null) {
                    String val = custom.get("isActive").toString();
                    if ("true".equalsIgnoreCase(val)) {
                        isActive = true;
                    } else if ("false".equalsIgnoreCase(val)) {
                        isActive = false;
                    }
                }
            }
        }

        // Build pageable
        Pageable pageable = PageRequest.of(
                body.pageable().getPageNumber(),
                body.pageable().getPageSize());

        // Call repository - pass null for code if not provided
        var result = cmsPageRepo.getCmsPagesReport(
                search,
                code,
                platformType,
                isActive,
                pageable);

        return new EncryptedResponse(result);
    }

    // === DELETE ===
    @Transactional
    @PostMapping("/delete")
    public EncryptedResponse delete(@Valid @RequestBody EncryptedRequest req, HttpServletRequest request)
            throws Exception {
        LongId body = Json.deserialize(LongId.class, req.data());
        cmsPageRepo.deleteById(body.id());
        return new EncryptedResponse("Cms page deleted successfully");
    }

    @Transactional(readOnly = true)
    @PostMapping("/get-by-code")
    public EncryptedResponse getByCode(@Valid @RequestBody EncryptedRequest req, HttpServletRequest request)
            throws Exception {

        @SuppressWarnings("unchecked")
        Map<String, Object> body = Json.deserialize(Map.class, req.data());

        Object codeObj = body.get("code");
        String code = codeObj != null ? codeObj.toString().trim() : null;

        if (code == null || code.isEmpty()) {
            throw new RuntimeException("code is required");
        }

        CmsPage page = cmsPageRepo.findByCodeIgnoreCase(code)
                .orElseThrow(() -> new RuntimeException("Cms page not found with code: " + code));

        return new EncryptedResponse(Map.of(
                "success", true,
                "cmsPage", page));
    }
}