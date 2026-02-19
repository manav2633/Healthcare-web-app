package org.unidoc.emr.controllers;

import java.util.List;
import java.util.Map;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.unidoc.emr.models.PhysicalExamination;
import org.unidoc.emr.payloads.request.EncryptedRequest;
import org.unidoc.emr.payloads.response.EncryptedResponse;
import org.unidoc.emr.repositories.PhysicalExaminationRepository;
import org.unidoc.emr.utils.Json;

@RestController
@RequestMapping("/physical-examination")
public class PhysicalExaminationController {

    @Autowired
    private PhysicalExaminationRepository repo;

    @PostMapping("/save")
    public EncryptedResponse savePhysicalExam(@RequestBody EncryptedRequest req) throws Exception {
        Map<String, Object> body = Json.deserialize(Map.class, req.data());
        Long userId = ((Number) body.get("userId")).longValue();
        Map<String, Object> data = (Map<String, Object>) body.get("data");

        var existing = repo.findByUserIdAndActiveTrue(userId).orElse(null);
        PhysicalExamination entity = (existing != null) ? existing : new PhysicalExamination();

        entity.setUserId(userId);
        entity.setAccess(data);
        entity.setActive(true);

        repo.save(entity);
        return new EncryptedResponse("Saved successfully");
    }

    @PostMapping("/get")
    public EncryptedResponse getPhysicalExam(@RequestBody EncryptedRequest req) throws Exception {
        Map<String, Object> body = Json.deserialize(Map.class, req.data());
        Long userId = ((Number) body.get("userId")).longValue();

        var existing = repo.findByUserIdAndActiveTrue(userId).orElse(null);

        if (existing == null) {

            Map<String, Object> defaultAccess = Map.of(
                    "pulmonary", Map.of("enabled", false, "findings", List.of()),
                    "cardiovascular", Map.of("enabled", false, "findings", List.of()),
                    "neurological", Map.of("enabled", false, "findings", List.of()),
                    "abdominal", Map.of("enabled", false, "findings", List.of()));

            PhysicalExamination newRecord = new PhysicalExamination();
            newRecord.setUserId(userId);
            newRecord.setAccess(defaultAccess);
            newRecord.setActive(true);
            repo.save(newRecord);
            existing = newRecord;
        }

        return new EncryptedResponse(existing);
    }

    @PostMapping("/deactivate")
    public EncryptedResponse deactivate(@RequestBody EncryptedRequest req) throws Exception {
        Map<String, Object> body = Json.deserialize(Map.class, req.data());
        Long userId = ((Number) body.get("userId")).longValue();

        var existing = repo.findByUserIdAndActiveTrue(userId).orElse(null);
        if (existing != null) {
            existing.setActive(false);
            repo.save(existing);
        }

        return new EncryptedResponse("Deactivated successfully");
    }
}
