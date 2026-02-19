package org.unidoc.emr.controllers;

import jakarta.validation.Valid;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.unidoc.emr.models.ScoreResponse;
import org.unidoc.emr.payloads.request.calculators.*;
import org.unidoc.emr.services.MedicalCalculatorService;
import org.unidoc.emr.services.CalculatorHistoryService;
import org.unidoc.emr.models.User;
import org.unidoc.emr.models.CalculationHistory;
import jakarta.servlet.http.HttpServletRequest;
import java.util.List;

@RestController
@RequestMapping("/api/calculators")
@CrossOrigin(origins = "*", maxAge = 3600)
public class MedicalCalculatorController {

    @Autowired
    private MedicalCalculatorService calculatorService;

    @Autowired
    private CalculatorHistoryService historyService;

    @GetMapping("/history/patient/{patientId}")
    public ResponseEntity<List<CalculationHistory>> getPatientHistory(@PathVariable Long patientId) {
        return ResponseEntity.ok(historyService.getPatientHistory(patientId));
    }

    /**
     * Health check endpoint
     * 
     * @return Status message
     */
    @GetMapping("/health")
    public ResponseEntity<String> healthCheck() {
        return ResponseEntity.ok("Medical Calculator API is running");
    }

    /**
     * Calculate NIHSS (National Institutes of Health Stroke Scale)
     * POST /api/calculators/nihss
     * 
     * @param request NIHSS parameters
     * @return ScoreResponse with score, category, interpretation, and risk level
     */
    @PostMapping("/nihss")
    public ResponseEntity<ScoreResponse> calculateNIHSS(@Valid @RequestBody NIHSSRequest request,
            @RequestParam(required = false) Long patientId,
            HttpServletRequest httpServletRequest) {
        try {
            ScoreResponse response = calculatorService.calculateNIHSS(request);

            User user = (User) httpServletRequest.getAttribute("user");
            Long userId = user != null ? user.getId() : null;

            if (patientId != null || userId != null) {
                historyService.saveCalculation("NIHSS", patientId, userId, response, request);
            }

            return ResponseEntity.ok(response);
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(new ScoreResponse("Error", "Calculation Failed", e.getMessage(), "ERROR"));
        }
    }

    /**
     * Calculate CHA₂DS₂-VASc Score for stroke risk in atrial fibrillation
     * POST /api/calculators/cha2ds2-vasc
     * 
     * @param request CHA₂DS₂-VASc parameters
     * @return ScoreResponse with score, category, interpretation, and risk level
     */
    @PostMapping("/cha2ds2-vasc")
    public ResponseEntity<ScoreResponse> calculateCHA2DS2VASc(@Valid @RequestBody CHA2DS2VAScRequest request,
            @RequestParam(required = false) Long patientId,
            HttpServletRequest httpServletRequest) {
        try {
            ScoreResponse response = calculatorService.calculateCHA2DS2VASc(request);

            User user = (User) httpServletRequest.getAttribute("user");
            Long userId = user != null ? user.getId() : null;

            if (patientId != null || userId != null) {
                historyService.saveCalculation("CHA2DS2_VASC", patientId, userId, response, request);
            }

            return ResponseEntity.ok(response);
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(new ScoreResponse("Error", "Calculation Failed", e.getMessage(), "ERROR"));
        }
    }

    /**
     * Calculate HAS-BLED Score for bleeding risk on anticoagulation
     * POST /api/calculators/has-bled
     * 
     * @param request HAS-BLED parameters
     * @return ScoreResponse with score, category, interpretation, and risk level
     */
    @PostMapping("/has-bled")
    public ResponseEntity<ScoreResponse> calculateHASBLED(@Valid @RequestBody HASBLEDRequest request,
            @RequestParam(required = false) Long patientId,
            HttpServletRequest httpServletRequest) {
        try {
            ScoreResponse response = calculatorService.calculateHASBLED(request);

            User user = (User) httpServletRequest.getAttribute("user");
            Long userId = user != null ? user.getId() : null;

            if (patientId != null || userId != null) {
                historyService.saveCalculation("HAS_BLED", patientId, userId, response, request);
            }

            return ResponseEntity.ok(response);
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(new ScoreResponse("Error", "Calculation Failed", e.getMessage(), "ERROR"));
        }
    }

    /**
     * Calculate Wells Score for DVT probability
     * POST /api/calculators/wells-dvt
     * 
     * @param request Wells DVT parameters
     * @return ScoreResponse with score, category, interpretation, and risk level
     */
    @PostMapping("/wells-dvt")
    public ResponseEntity<ScoreResponse> calculateWellsDVT(@Valid @RequestBody WellsDVTRequest request,
            @RequestParam(required = false) Long patientId,
            HttpServletRequest httpServletRequest) {
        try {
            ScoreResponse response = calculatorService.calculateWellsDVT(request);

            User user = (User) httpServletRequest.getAttribute("user");
            Long userId = user != null ? user.getId() : null;

            if (patientId != null || userId != null) {
                historyService.saveCalculation("WELLS_DVT", patientId, userId, response, request);
            }

            return ResponseEntity.ok(response);
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(new ScoreResponse("Error", "Calculation Failed", e.getMessage(), "ERROR"));
        }
    }

    /**
     * Calculate qSOFA (Quick SOFA) Score for sepsis assessment
     * POST /api/calculators/qsofa
     * 
     * @param request qSOFA parameters
     * @return ScoreResponse with score, category, interpretation, and risk level
     */
    @PostMapping("/qsofa")
    public ResponseEntity<ScoreResponse> calculateQSOFA(@Valid @RequestBody QSOFARequest request,
            @RequestParam(required = false) Long patientId,
            HttpServletRequest httpServletRequest) {
        try {
            ScoreResponse response = calculatorService.calculateQSOFA(request);

            User user = (User) httpServletRequest.getAttribute("user");
            Long userId = user != null ? user.getId() : null;

            if (patientId != null || userId != null) {
                historyService.saveCalculation("QSOFA", patientId, userId, response, request);
            }

            return ResponseEntity.ok(response);
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(new ScoreResponse("Error", "Calculation Failed", e.getMessage(), "ERROR"));
        }
    }

    /**
     * Calculate SOFA (Sequential Organ Failure Assessment) Score
     * POST /api/calculators/sofa
     * 
     * @param request SOFA parameters
     * @return ScoreResponse with score, category, interpretation, and risk level
     */
    @PostMapping("/sofa")
    public ResponseEntity<ScoreResponse> calculateSOFA(@Valid @RequestBody SOFARequest request,
            @RequestParam(required = false) Long patientId,
            HttpServletRequest httpServletRequest) {
        try {
            ScoreResponse response = calculatorService.calculateSOFA(request);

            User user = (User) httpServletRequest.getAttribute("user");
            Long userId = user != null ? user.getId() : null;

            if (patientId != null || userId != null) {
                historyService.saveCalculation("SOFA", patientId, userId, response, request);
            }

            return ResponseEntity.ok(response);
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(new ScoreResponse("Error", "Calculation Failed", e.getMessage(), "ERROR"));
        }
    }

    /**
     * Calculate GCS (Glasgow Coma Scale)
     * POST /api/calculators/gcs
     * 
     * @param request GCS parameters
     * @return ScoreResponse with score, category, interpretation, and risk level
     */
    @PostMapping("/gcs")
    public ResponseEntity<ScoreResponse> calculateGCS(@Valid @RequestBody GCSRequest request,
            @RequestParam(required = false) Long patientId,
            HttpServletRequest httpServletRequest) {
        try {
            ScoreResponse response = calculatorService.calculateGCS(request);

            User user = (User) httpServletRequest.getAttribute("user");
            Long userId = user != null ? user.getId() : null;

            if (patientId != null || userId != null) {
                historyService.saveCalculation("GCS", patientId, userId, response, request);
            }

            return ResponseEntity.ok(response);
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(new ScoreResponse("Error", "Calculation Failed", e.getMessage(), "ERROR"));
        }
    }

    /**
     * Calculate CURB-65 Score for pneumonia severity
     * POST /api/calculators/curb65
     * 
     * @param request CURB-65 parameters
     * @return ScoreResponse with score, category, interpretation, and risk level
     */
    @PostMapping("/curb65")
    public ResponseEntity<ScoreResponse> calculateCURB65(@Valid @RequestBody CURB65Request request,
            @RequestParam(required = false) Long patientId,
            HttpServletRequest httpServletRequest) {
        try {
            ScoreResponse response = calculatorService.calculateCURB65(request);

            User user = (User) httpServletRequest.getAttribute("user");
            Long userId = user != null ? user.getId() : null;

            if (patientId != null || userId != null) {
                historyService.saveCalculation("CURB65", patientId, userId, response, request);
            }

            return ResponseEntity.ok(response);
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(new ScoreResponse("Error", "Calculation Failed", e.getMessage(), "ERROR"));
        }
    }

    /**
     * Calculate APGAR Score for newborn assessment
     * POST /api/calculators/apgar
     * 
     * @param request APGAR parameters
     * @return ScoreResponse with score, category, interpretation, and risk level
     */
    @PostMapping("/apgar")
    public ResponseEntity<ScoreResponse> calculateAPGAR(@Valid @RequestBody APGARRequest request,
            @RequestParam(required = false) Long patientId,
            HttpServletRequest httpServletRequest) {
        try {
            ScoreResponse response = calculatorService.calculateAPGAR(request);

            User user = (User) httpServletRequest.getAttribute("user");
            Long userId = user != null ? user.getId() : null;

            if (patientId != null || userId != null) {
                historyService.saveCalculation("APGAR", patientId, userId, response, request);
            }

            return ResponseEntity.ok(response);
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(new ScoreResponse("Error", "Calculation Failed", e.getMessage(), "ERROR"));
        }
    }

    /**
     * Calculate Framingham Risk Score for 10-year cardiovascular risk
     * POST /api/calculators/framingham
     * 
     * @param request Framingham parameters
     * @return ScoreResponse with score, category, interpretation, and risk level
     */
    @PostMapping("/framingham")
    public ResponseEntity<ScoreResponse> calculateFramingham(@Valid @RequestBody FraminghamRequest request,
            @RequestParam(required = false) Long patientId,
            HttpServletRequest httpServletRequest) {
        try {
            ScoreResponse response = calculatorService.calculateFramingham(request);

            User user = (User) httpServletRequest.getAttribute("user");
            Long userId = user != null ? user.getId() : null;

            if (patientId != null || userId != null) {
                historyService.saveCalculation("FRAMINGHAM", patientId, userId, response, request);
            }

            return ResponseEntity.ok(response);
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(new ScoreResponse("Error", "Calculation Failed", e.getMessage(), "ERROR"));
        }
    }

    /**
     * Calculate PERC (Pulmonary Embolism Rule-out Criteria)
     * POST /api/calculators/perc
     * 
     * @param request PERC parameters
     * @return ScoreResponse with score, category, interpretation, and risk level
     */
    @PostMapping("/perc")
    public ResponseEntity<ScoreResponse> calculatePERC(@Valid @RequestBody PERCRequest request,
            @RequestParam(required = false) Long patientId,
            HttpServletRequest httpServletRequest) {
        try {
            ScoreResponse response = calculatorService.calculatePERC(request);

            User user = (User) httpServletRequest.getAttribute("user");
            Long userId = user != null ? user.getId() : null;

            if (patientId != null || userId != null) {
                historyService.saveCalculation("PERC", patientId, userId, response, request);
            }

            return ResponseEntity.ok(response);
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(new ScoreResponse("Error", "Calculation Failed", e.getMessage(), "ERROR"));
        }
    }
}
