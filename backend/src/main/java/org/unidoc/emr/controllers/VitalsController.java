package org.unidoc.emr.controllers;

import jakarta.servlet.http.HttpServletRequest;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.*;
import org.unidoc.emr.models.User;
import org.unidoc.emr.models.VitalsMaster;
import org.unidoc.emr.payloads.request.EncryptedRequest;
import org.unidoc.emr.payloads.request.OmniReport;
import org.unidoc.emr.payloads.response.EncryptedResponse;
import org.unidoc.emr.repositories.UserRepository;
import org.unidoc.emr.repositories.VitalsMasterRepository;
import org.unidoc.emr.utils.Json;
import org.springframework.transaction.annotation.Transactional;

import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/vitals")
public class VitalsController {

    @Autowired
    private UserRepository userRepo;

    @Autowired
    private VitalsMasterRepository vitalsMasterRepo;

    public record VitalsPayload(
            Boolean bpMeasured,
            Boolean rbs,
            Boolean spo2,
            Boolean pr,
            Boolean rr,
            Boolean temp,
            Boolean height,
            Boolean weight,
            Boolean bmi) {
    }

    @PostMapping("/save")
    @Transactional
    public EncryptedResponse saveVitals(@RequestBody EncryptedRequest req, HttpServletRequest request)
            throws Exception {
        VitalsPayload body = Json.deserialize(VitalsPayload.class, req.data());
        User user = request.getAttribute("user") != null ? (User) request.getAttribute("user") : null;
        User currentUser = userRepo.findById(user.getId())
                .orElseThrow(() -> new RuntimeException("User not found"));

       
        Map<String, Object> vitalsConfig = new HashMap<>();
        vitalsConfig.put("bpMeasured", body.bpMeasured());
        vitalsConfig.put("rbs", body.rbs());
        vitalsConfig.put("spo2", body.spo2());
        vitalsConfig.put("pr", body.pr());
        vitalsConfig.put("rr", body.rr());
        vitalsConfig.put("temp", body.temp());
        vitalsConfig.put("height", body.height());
        vitalsConfig.put("weight", body.weight());
        vitalsConfig.put("bmi", body.bmi());

        currentUser.setVitalsConfig(vitalsConfig);
        userRepo.save(currentUser);

        return new EncryptedResponse(Map.of("message", "Vitals saved successfully"));
    }

    @PostMapping("/get")
    public EncryptedResponse getVitals(HttpServletRequest request) throws Exception {
        User user = request.getAttribute("user") != null ? (User) request.getAttribute("user") : null;
        User currentUser = userRepo.findById(user.getId())
                .orElseThrow(() -> new RuntimeException("User not found"));

        Map<String, Object> vitalsConfig = currentUser.getVitalsConfig();
        
       
        List<VitalsMaster> allVitals = vitalsMasterRepo.findAllActive();
        Map<String, Object> mergedConfig = new HashMap<>();

       
        for (VitalsMaster vital : allVitals) {
            mergedConfig.put(vital.getName(), vital.getIsDefaultEnabled());
        }

       
        if (vitalsConfig != null && !vitalsConfig.isEmpty()) {
            mergedConfig.putAll(vitalsConfig);
        }

        return new EncryptedResponse(mergedConfig);
    }

   
    @PostMapping("/master/list")
    public EncryptedResponse listVitalsMaster() throws Exception {
        List<VitalsMaster> vitals = vitalsMasterRepo.findAllActive();
        
        List<Map<String, Object>> result = vitals.stream().map(v -> {
            Map<String, Object> map = new HashMap<>();
            map.put("id", v.getId());
            map.put("name", v.getName());
            map.put("displayName", v.getDisplayName());
            map.put("isDefaultEnabled", v.getIsDefaultEnabled());
            map.put("displayOrder", v.getDisplayOrder());
            map.put("isActive", v.getIsActive());
            map.put("config", v.getConfig());
            return map;
        }).collect(Collectors.toList());

        return new EncryptedResponse(Map.of("success", true, "data", result));
    }

    public record VitalsMasterPayload(
            String name,
            String displayName,
            Boolean isDefaultEnabled,
            Integer displayOrder,
            Map<String, Object> config) {
    }

    @PostMapping("/master/save")
    @Transactional
    public EncryptedResponse saveVitalsMaster(@RequestBody EncryptedRequest req) throws Exception {
        VitalsMasterPayload body = Json.deserialize(VitalsMasterPayload.class, req.data());

        VitalsMaster vital = new VitalsMaster();
        vital.setName(body.name());
        vital.setDisplayName(body.displayName());
        vital.setIsDefaultEnabled(body.isDefaultEnabled() != null ? body.isDefaultEnabled() : false);
        vital.setDisplayOrder(body.displayOrder() != null ? body.displayOrder() : 0);
        vital.setConfig(body.config());
        vital.setIsActive(true);

        vitalsMasterRepo.save(vital);

        return new EncryptedResponse(Map.of("success", true, "message", "Vital master saved successfully"));
    }

    public record UpdateVitalsMasterPayload(
            Long id,
            String name,
            String displayName,
            Boolean isDefaultEnabled,
            Integer displayOrder,
            Boolean isActive,
            Map<String, Object> config) {
    }

    @PostMapping("/master/update")
    @Transactional
    public EncryptedResponse updateVitalsMaster(@RequestBody EncryptedRequest req) throws Exception {
        UpdateVitalsMasterPayload body = Json.deserialize(UpdateVitalsMasterPayload.class, req.data());

        VitalsMaster vital = vitalsMasterRepo.findById(body.id())
                .orElseThrow(() -> new RuntimeException("Vital master not found"));

        if (body.name() != null) vital.setName(body.name());
        if (body.displayName() != null) vital.setDisplayName(body.displayName());
        if (body.isDefaultEnabled() != null) vital.setIsDefaultEnabled(body.isDefaultEnabled());
        if (body.displayOrder() != null) vital.setDisplayOrder(body.displayOrder());
        if (body.isActive() != null) vital.setIsActive(body.isActive());
        if (body.config() != null) vital.setConfig(body.config());

        vitalsMasterRepo.save(vital);

        return new EncryptedResponse(Map.of("success", true, "message", "Vital master updated successfully"));
    }

    public record DeleteVitalsMasterPayload(Long id) {
    }

    @PostMapping("/master/delete")
    @Transactional
    public EncryptedResponse deleteVitalsMaster(@RequestBody EncryptedRequest req) throws Exception {
        DeleteVitalsMasterPayload body = Json.deserialize(DeleteVitalsMasterPayload.class, req.data());

        VitalsMaster vital = vitalsMasterRepo.findById(body.id())
                .orElseThrow(() -> new RuntimeException("Vital master not found"));

        vital.setIsActive(false);
        vitalsMasterRepo.save(vital);

        return new EncryptedResponse(Map.of("success", true, "message", "Vital master deleted successfully"));
    }

    @PostMapping("/master/report")
    public EncryptedResponse getVitalsMasterReport(@RequestBody EncryptedRequest req) throws Exception {
        OmniReport body = Json.deserialize(OmniReport.class, req.data());

        var pageable = body.pageable();
        var search = body.search();

        var res = vitalsMasterRepo.getVitalsMasterReport(search, pageable);

        return new EncryptedResponse(res);
    }
}

