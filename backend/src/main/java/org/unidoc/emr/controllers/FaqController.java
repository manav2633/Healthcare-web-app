package org.unidoc.emr.controllers;

import java.util.ArrayList;
import java.util.List;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/faq")
public class FaqController {

    /**
     * Get Frequently Asked Questions
     * 
     * @return FAQ list with questions and answers
     */
    @GetMapping("/questions")
    public FaqResponse getFaqs() {
        List<FaqItem> faqs = new ArrayList<>();

        // What is EHR?
        faqs.add(new FaqItem(
                "What is EHR?",
                "EHR stands for electronic health records. It is a digitally accessible version of your health records including demographics, clinical summary, medical history, allergies, medications and more.",
                1,
                "ehr"));

        // Why do I need an EHR?
        faqs.add(new FaqItem(
                "Why do I need an EHR?",
                "Having an EHR in one platform allows you to have your health records stored and allows you to go paperless while consulting doctors online or offline. It also makes you feel involved with your health management plan. Having a comprehensive EHR allows doctor to doctor referral hassle free without the need to explain your health journey over and over to each doctor. Your diagnostics reports are linked with your EHR so you do not need to worry about obtaining results and storing them in physical files.",
                2,
                "ehr"));

        // How do I get assigned with the doctor?
        faqs.add(new FaqItem(
                "How do I get assigned with the doctor?",
                "You will get connected with our team of primary care doctors when you request tele-consultation for your health concern. Our doctors will manage your condition over the phone and order investigations, medications, book offline appointment or refer to a superspecialist if need be.",
                3,
                "appointments"));

        // Can I access inpatient hospital services or urgent care through the app?
        faqs.add(new FaqItem(
                "Can I access inpatient hospital services or urgent care through the app?",
                "No. We currently offer only outpatient clinic visits. For urgent care, we would recommend you to the nearest hospital for further management.",
                4,
                "services"));

        // Can I find a doctor of my preference and book offline appointment on the app?
        faqs.add(new FaqItem(
                "Can I find a doctor of my preference and book offline appointment on the app?",
                "We allow booking appointments with doctors who are within the app network so your health records can be seen by the doctor who can order necessary investigations before seeing you in person.",
                5,
                "appointments"));

        // Is my data kept safe and confidential?
        faqs.add(new FaqItem(
                "Is my data kept safe and confidential?",
                "Your data is completely safe within our platform. We ensure robust cybersecurity and best AES 256 bit encryption to protect your data. No one including your doctor can download or screenshot your data. Your consent is required while sharing your health records with your family members or other hospital systems.",
                6,
                "security"));

        // How is Unidoc different than other tele-consultation platforms?
        faqs.add(new FaqItem(
                "How is Unidoc different than other tele-consultation platforms?",
                "We provide unified healthcare solutions by integrating various elements of healthcare. Our fundamental feature is EHR that is created and verified by doctors to create a comprehensive report that can be used by other doctors while treating your condition. Unlike other platforms, our team is mainly made up of doctors who understand the intricacies of health data management and know the missing links in the current health ecosystem.",
                7,
                "general"));

        // What are the prices for your services and how do I make a payment?
        faqs.add(new FaqItem(
                "What are the prices for your services and how do I make a payment?",
                "We are currently offering digital records created and maintained by doctors for free. Our routine teleconsults are priced at INR 299 and instant consults at INR 399. The price for referral services vary on case by case basis and the charges are discussed before booking your appointment with the superspecialist. We accept UPI payment methods, credit and debit card.",
                8,
                "pricing"));

        return new FaqResponse(
                "Frequently Asked Questions",
                "Unidoc Healthcare - Common Questions and Answers",
                "Find answers to commonly asked questions about our services",
                faqs);
    }

    /**
     * Get FAQ categories
     * 
     * @return List of FAQ categories
     */
    @GetMapping("/categories")
    public FaqCategoriesResponse getCategories() {
        List<FaqCategory> categories = new ArrayList<>();

        categories.add(new FaqCategory(
                "ehr",
                "Electronic Health Records",
                "Questions about EHR and digital health records",
                1));

        categories.add(new FaqCategory(
                "appointments",
                "Appointments & Consultations",
                "Questions about booking appointments and doctor assignments",
                2));

        categories.add(new FaqCategory(
                "services",
                "Services",
                "Questions about available services and features",
                3));

        categories.add(new FaqCategory(
                "security",
                "Security & Privacy",
                "Questions about data security and confidentiality",
                4));

        categories.add(new FaqCategory(
                "general",
                "General Information",
                "General questions about Unidoc Healthcare",
                5));

        categories.add(new FaqCategory(
                "pricing",
                "Pricing & Payments",
                "Questions about pricing and payment methods",
                6));

        return new FaqCategoriesResponse(
                "FAQ Categories",
                categories);
    }

    /**
     * Response DTO for FAQ
     */
    public record FaqResponse(
            String title,
            String subtitle,
            String description,
            List<FaqItem> faqs) {
    }

    /**
     * Individual FAQ item
     */
    public record FaqItem(
            String question,
            String answer,
            int order,
            String category) {
    }

    /**
     * Response DTO for FAQ Categories
     */
    public record FaqCategoriesResponse(
            String title,
            List<FaqCategory> categories) {
    }

    /**
     * FAQ Category
     */
    public record FaqCategory(
            String id,
            String name,
            String description,
            int order) {
    }
}
