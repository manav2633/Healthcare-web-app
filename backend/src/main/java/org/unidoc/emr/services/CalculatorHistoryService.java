package org.unidoc.emr.services;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.unidoc.emr.models.CalculationHistory;
import org.unidoc.emr.models.CalculatorDefinition;
import org.unidoc.emr.models.ScoreResponse;
import org.unidoc.emr.repositories.CalculationHistoryRepository;
import org.unidoc.emr.repositories.CalculatorDefinitionRepository;

import java.util.List;

@Service
public class CalculatorHistoryService {

    @Autowired
    private CalculationHistoryRepository calculationHistoryRepository;

    @Autowired
    private CalculatorDefinitionRepository calculatorDefinitionRepository;

    @Autowired
    private ObjectMapper objectMapper;

    public void saveCalculation(String calculatorCode, Long patientId, Long userId,
            ScoreResponse response, Object requestData) {
        try {
            // Find calculator definition
            CalculatorDefinition calculator = calculatorDefinitionRepository
                    .findByCalculatorCode(calculatorCode)
                    .orElseGet(() -> {
                        // Create dummy definition if not exists to prevent crash (or handle error)
                        // In real app, we should probably throw exception or rely on Flyway seeded data
                        // For now, let's log or assume it exists.
                        // To include logging we'd need Slf4j, let's just default to null/error
                        return null;
                    });

            if (calculator == null) {
                System.err.println("Calculator definition not found for code: " + calculatorCode);
                return;
            }

            // Create calculation history
            CalculationHistory history = new CalculationHistory();
            history.setCalculator(calculator);
            history.setPatientId(patientId);
            history.setUserId(userId);
            history.setCalculatedScore(response.getScore());
            history.setScoreCategory(response.getCategory());
            history.setInterpretation(response.getInterpretation());
            history.setRiskLevel(response.getRiskLevel());

            // Store input data as JSON string
            history.setInputData(objectMapper.writeValueAsString(requestData));

            // Save to database
            calculationHistoryRepository.save(history);
        } catch (Exception e) {
            e.printStackTrace();
            // Don't block the response if saving history fails
        }
    }

    public List<CalculationHistory> getPatientHistory(Long patientId) {
        return calculationHistoryRepository.findByPatientIdAndIsDeletedFalseOrderByCalculationDateDesc(patientId);
    }

    public List<CalculationHistory> getAllHistory() {
        return calculationHistoryRepository.findAll();
    }
}
