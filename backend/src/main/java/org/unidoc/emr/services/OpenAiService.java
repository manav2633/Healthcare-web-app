package org.unidoc.emr.services;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.core.type.TypeReference;

@Service
public class OpenAiService {

    @Value("${openai.api.key}")
    private String apiKey;

    private static final String OPENAI_API_URL = "https://api.openai.com/v1/chat/completions";
    private final HttpClient httpClient = HttpClient.newHttpClient();
    private final ObjectMapper objectMapper = new ObjectMapper();

    public Map<String, Object> ask(String prompt) throws Exception {
        Map<String, Object> requestBody = new HashMap<>();
        requestBody.put("model", "gpt-3.5-turbo");

        Map<String, String> message = new HashMap<>();
        message.put("role", "user");
        message.put("content", prompt);

        requestBody.put("messages", List.of(message));
        requestBody.put("max_tokens", 1000);
        requestBody.put("temperature", 0.7);

        String jsonBody = objectMapper.writeValueAsString(requestBody);

        HttpRequest request = HttpRequest.newBuilder()
                .uri(URI.create(OPENAI_API_URL))
                .header("Content-Type", "application/json")
                .header("Authorization", "Bearer " + apiKey)
                .POST(HttpRequest.BodyPublishers.ofString(jsonBody))
                .build();

        HttpResponse<String> response = httpClient.send(request, HttpResponse.BodyHandlers.ofString());

        if (response.statusCode() != 200) {
            throw new RuntimeException("OpenAI API returned status code: " + response.statusCode());
        }

        return objectMapper.readValue(response.body(), new TypeReference<Map<String, Object>>() {
        });
    }

    public String generateSummary(String consultationData) throws Exception {
        String prompt = """
                Generate a structured medical summary from the following patient data.
                Format the response in a clean, readable format with the following sections as applicable:

                1. Patient Details: Include name, age, gender, blood group
                2. Past Medical History: List chronic conditions and medical history
                3. Past Surgical History: Any surgical procedures mentioned
                4. Active Problems: Current health issues or symptoms
                5. Medications: Current medications with dosage
                6. Investigations: Tests and their results if available
                7. Vaccinations: Vaccination history
                8. Family History: Relevant family medical history
                9. Past Admission Data: Hospital admissions with dates, reasons, and duration
                10. Consultations: List of consultations with doctors/departments
                11. Advices: Medical advice and recommendations

                Important instructions:
                - Do NOT include chief complaints or clinical report data
                - Use "---" as section separators
                - If information is missing, mention it briefly (e.g., "Blood group information is missing")
                - Keep each point concise and clear
                - Use bullet points or numbered lists within sections
                - Format medications as: Drug name dose (frequency)
                - Include dates where available
                - If no consultation history exists, focus on available patient details

                Patient Data:
                """ + consultationData + """

                Generate the summary now:
                """;

        Map<String, Object> response = ask(prompt);

        @SuppressWarnings("unchecked")
        List<Map<String, Object>> choices = (List<Map<String, Object>>) response.get("choices");
        if (choices != null && !choices.isEmpty()) {
            @SuppressWarnings("unchecked")
            Map<String, Object> message = (Map<String, Object>) choices.get(0).get("message");
            String content = (String) message.get("content");

            // Clean up the response if needed
            if (content != null && !content.trim().isEmpty()) {
                return content.trim();
            }
        }

        // Fallback response if AI fails
        return generateFallbackSummary(consultationData);
    }

    // Fallback method in case AI service fails
    private String generateFallbackSummary(String consultationData) {
        // Parse the basic patient info from the data and return a minimal summary
        if (consultationData.contains("PATIENT INFORMATION")) {
            return "Patient Details: " + extractBasicInfo(consultationData) +
                    "\n---\nNo additional medical history available.";
        }
        return "Unable to generate summary. Please try again later.";
    }

    private String extractBasicInfo(String data) {
        // Simple extraction logic for fallback
        StringBuilder info = new StringBuilder();
        String[] lines = data.split("\n");
        for (String line : lines) {
            if (line.startsWith("Name:") || line.startsWith("Age:") ||
                    line.startsWith("Gender:") || line.startsWith("Blood Group:")) {
                info.append(line).append(". ");
            }
        }
        return info.toString();
    }

    public String translate(String text, String targetLanguage) {
        try {
            if (text == null || text.isEmpty())
                return text;

            String prompt = "Translate the following medical text to " + targetLanguage
                    + ". Keep medical terms accurate. Return only the translated text, do not add any conversational text.\n\n"
                    + text;

            Map<String, Object> response = ask(prompt);

            @SuppressWarnings("unchecked")
            List<Map<String, Object>> choices = (List<Map<String, Object>>) response.get("choices");
            if (choices != null && !choices.isEmpty()) {
                @SuppressWarnings("unchecked")
                Map<String, Object> message = (Map<String, Object>) choices.get(0).get("message");
                String content = (String) message.get("content");

                if (content != null && !content.trim().isEmpty()) {
                    return content.trim();
                }
            }
        } catch (Exception e) {
            System.err.println("Translation failed: " + e.getMessage());
        }
        return text;
    }
}
