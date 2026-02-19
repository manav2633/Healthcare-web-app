package org.unidoc.emr.controllers;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

@RestController
@RequestMapping("/feedback")
public class FeedbackController {

    // In-memory storage for demo purposes
    // In production, you would use a database repository
    private final List<FeedbackSubmission> feedbackStorage = new ArrayList<>();

    /**
     * Submit feedback from doctors
     * 
     * @param request Feedback request containing all form data
     * @return Success response with feedback ID
     */
    @PostMapping("/submit")
    public ResponseEntity<FeedbackResponse> submitFeedback(@Valid @RequestBody FeedbackRequest request) {
        try {
            // Create feedback submission with timestamp
            FeedbackSubmission submission = new FeedbackSubmission(
                    generateFeedbackId(),
                    request.email(),
                    request.usefulFeatures(),
                    request.navigationEase(),
                    request.bugsEncountered(),
                    request.bugsDescription(),
                    request.improvements(),
                    request.recommendationRating(),
                    LocalDateTime.now());

            // Store feedback (in production, save to database)
            feedbackStorage.add(submission);

            // Return success response
            return ResponseEntity.ok(new FeedbackResponse(
                    true,
                    "Thank you for your feedback! Your response has been recorded successfully.",
                    submission.feedbackId(),
                    submission.submittedAt()));

        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(new FeedbackResponse(
                            false,
                            "An error occurred while submitting your feedback. Please try again.",
                            null,
                            null));
        }
    }

    /**
     * Get all feedback submissions (for admin/analytics purposes)
     * 
     * @return List of all feedback submissions
     */
    @GetMapping("/all")
    public ResponseEntity<FeedbackListResponse> getAllFeedback() {
        return ResponseEntity.ok(new FeedbackListResponse(
                feedbackStorage.size(),
                feedbackStorage));
    }

    /**
     * Get feedback form structure
     * 
     * @return Form configuration with all fields and options
     */
    @GetMapping("/form-structure")
    public ResponseEntity<FeedbackFormStructure> getFormStructure() {
        List<FeatureOption> features = List.of(
                new FeatureOption("voice_to_text", "📝 Voice-to-text transcription for notes"),
                new FeatureOption("ai_data_separation",
                        "🧠 AI-powered data separation (auto-detect vitals, meds, etc.)"),
                new FeatureOption("cds_tool", "🧪 CDS Tool (Clinical Decision Support)"),
                new FeatureOption("ai_summary", "⚡ AI-generated summary within seconds"),
                new FeatureOption("super_templates", "📦 Super Templates for fast documentation"),
                new FeatureOption("mobile_first", "📱 Mobile-first design (usable during patient consults)"),
                new FeatureOption("hp_notes", "📖 H&P Notes (History & Physical examination documentation)"));

        List<BugOption> bugOptions = List.of(
                new BugOption("no_issues", "No, everything worked smoothly"),
                new BugOption("minor_issues", "Yes, minor issues (didn't affect usage)"),
                new BugOption("major_issues", "Yes, major issues (affected my workflow)"),
                new BugOption("not_sure", "I'm not sure"));

        FeedbackFormStructure structure = new FeedbackFormStructure(
                "Feedback for UNIDOC-Doctors",
                "Hi, there! Thank you for taking the opportunity to give a feedback on our performance. This will hugely help us develop new features and improve.",
                features,
                bugOptions,
                1, // min navigation ease rating
                5, // max navigation ease rating
                1, // min recommendation rating
                5 // max recommendation rating
        );

        return ResponseEntity.ok(structure);
    }

    /**
     * Generate unique feedback ID
     */
    private String generateFeedbackId() {
        return "FB-" + System.currentTimeMillis() + "-" + (feedbackStorage.size() + 1);
    }

    /**
     * Request DTO for feedback submission
     */
    public record FeedbackRequest(
            @NotBlank(message = "Email is required") @Email(message = "Invalid email format") String email,

            List<String> usefulFeatures,

            @NotNull(message = "Navigation ease rating is required") @Min(value = 1, message = "Rating must be between 1 and 5") @Max(value = 5, message = "Rating must be between 1 and 5") Integer navigationEase,

            @NotBlank(message = "Bugs encountered field is required") String bugsEncountered,

            String bugsDescription,

            String improvements,

            @NotNull(message = "Recommendation rating is required") @Min(value = 1, message = "Rating must be between 1 and 5") @Max(value = 5, message = "Rating must be between 1 and 5") Integer recommendationRating) {
    }

    /**
     * Response DTO for feedback submission
     */
    public record FeedbackResponse(
            boolean success,
            String message,
            String feedbackId,
            LocalDateTime submittedAt) {
    }

    /**
     * Feedback submission entity (stored in memory/database)
     */
    public record FeedbackSubmission(
            String feedbackId,
            String email,
            List<String> usefulFeatures,
            Integer navigationEase,
            String bugsEncountered,
            String bugsDescription,
            String improvements,
            Integer recommendationRating,
            LocalDateTime submittedAt) {
    }

    /**
     * Response DTO for getting all feedback
     */
    public record FeedbackListResponse(
            int totalFeedback,
            List<FeedbackSubmission> feedbacks) {
    }

    /**
     * Form structure response
     */
    public record FeedbackFormStructure(
            String title,
            String description,
            List<FeatureOption> featureOptions,
            List<BugOption> bugOptions,
            int minNavigationRating,
            int maxNavigationRating,
            int minRecommendationRating,
            int maxRecommendationRating) {
    }

    /**
     * Feature option for checkbox
     */
    public record FeatureOption(
            String id,
            String label) {
    }

    /**
     * Bug option for radio button
     */
    public record BugOption(
            String id,
            String label) {
    }
}
