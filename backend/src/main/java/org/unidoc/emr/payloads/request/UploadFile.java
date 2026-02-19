package org.unidoc.emr.payloads.request;

public record UploadFile(String base64, String filePath, String fileName,
        String uuid) {
}
