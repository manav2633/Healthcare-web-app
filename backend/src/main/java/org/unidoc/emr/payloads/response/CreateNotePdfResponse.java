package org.unidoc.emr.payloads.response;

public class CreateNotePdfResponse {

    private final String pdfBase64;
    private final String fileName;
    private final String message;
    private final String publicViewLink;

    public CreateNotePdfResponse(String pdfBase64, String fileName, String publicViewLink) {
        this.pdfBase64 = pdfBase64;
        this.fileName = fileName;
        this.publicViewLink = publicViewLink;
        this.message = "Consultation note created and PDF generated successfully";
    }

    // Getters
    public String getPdfBase64() {
        return pdfBase64;
    }

    public String getFileName() {
        return fileName;
    }

    public String getMessage() {
        return message;
    }

    public String getPublicViewLink() {
        return publicViewLink;
    }
}