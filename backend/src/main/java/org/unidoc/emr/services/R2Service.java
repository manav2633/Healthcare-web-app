package org.unidoc.emr.services;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;
import software.amazon.awssdk.core.sync.RequestBody;
import software.amazon.awssdk.services.s3.S3Client;
import software.amazon.awssdk.services.s3.model.*;
import software.amazon.awssdk.services.s3.presigner.S3Presigner;
import software.amazon.awssdk.services.s3.presigner.model.GetObjectPresignRequest;
import software.amazon.awssdk.services.s3.presigner.model.PresignedGetObjectRequest;

import java.io.IOException;
import java.security.MessageDigest;
import java.time.Duration;
import java.util.*;

@Service
public class R2Service {

    private final S3Client r2Client;
    private final S3Presigner s3Presigner;

    @Value("${cloudflare.r2.bucket-name}")
    private String bucketName;

    public R2Service(S3Client r2Client, S3Presigner s3Presigner) {
        this.r2Client = r2Client;
        this.s3Presigner = s3Presigner;
    }

    public List<Map<String, Object>> uploadMultiple(
            MultipartFile[] files,
            String folderName,
            List<String> allowedTypes,
            long maxFileSize,
            int maxFiles) throws IOException {

        if (files.length > maxFiles) {
            throw new RuntimeException("Maximum " + maxFiles + " files allowed");
        }

        List<Map<String, Object>> results = new ArrayList<>();
        UUID groupId = UUID.randomUUID();

        for (MultipartFile file : files) {
            validateFile(file, allowedTypes, maxFileSize);
            Map<String, Object> result = uploadSingle(file, folderName, groupId);
            results.add(result);
        }

        return results;
    }

    private Map<String, Object> uploadSingle(MultipartFile file, String folderName, UUID groupId) throws IOException {
        String filename = UUID.randomUUID() + "_" + file.getOriginalFilename();
        String key = folderName + "/" + filename;

        PutObjectRequest putRequest = PutObjectRequest.builder()
                .bucket(bucketName)
                .key(key)
                .contentType(file.getContentType())
                .contentLength(file.getSize())
                .build();

        r2Client.putObject(putRequest, RequestBody.fromBytes(file.getBytes()));

        String fileHash = calculateHash(file.getBytes());

        Map<String, Object> result = new HashMap<>();
        result.put("fileUrl", key); // Store ONLY the key, not full URL
        result.put("filename", file.getOriginalFilename());
        result.put("fileSize", file.getSize());
        result.put("mimeType", file.getContentType());
        result.put("fileHash", fileHash);
        result.put("documentGroupId", groupId);

        return result;
    }

    // Generate presigned URL valid for 1 hour
    public String getPresignedUrl(String key) {
        return getPresignedUrl(key, Duration.ofHours(1));
    }

    // Generate presigned URL with custom expiration
    public String getPresignedUrl(String key, Duration duration) {
        GetObjectRequest getObjectRequest = GetObjectRequest.builder()
                .bucket(bucketName)
                .key(key)
                .responseContentDisposition("attachment") // Add this line - forces download
                .build();

        GetObjectPresignRequest presignRequest = GetObjectPresignRequest.builder()
                .signatureDuration(duration)
                .getObjectRequest(getObjectRequest)
                .build();

        PresignedGetObjectRequest presignedRequest = s3Presigner.presignGetObject(presignRequest);
        return presignedRequest.url().toString();
    }

    public String getPresignedUrlForView(String key, Duration duration) {
        GetObjectRequest getObjectRequest = GetObjectRequest.builder()
                .bucket(bucketName)
                .key(key)
                .responseContentDisposition("inline") // This allows viewing in browser
                .build();

        GetObjectPresignRequest presignRequest = GetObjectPresignRequest.builder()
                .signatureDuration(duration)
                .getObjectRequest(getObjectRequest)
                .build();

        PresignedGetObjectRequest presignedRequest = s3Presigner.presignGetObject(presignRequest);
        return presignedRequest.url().toString();
    } // DIRECT Browser view

    // Batch generate presigned URLs
    public List<String> getPresignedUrls(List<String> keys, Duration duration) {
        List<String> urls = new ArrayList<>();
        for (String key : keys) {
            urls.add(getPresignedUrl(key, duration));
        }
        return urls;
    }

    public void delete(String key) {
        DeleteObjectRequest deleteRequest = DeleteObjectRequest.builder()
                .bucket(bucketName)
                .key(key)
                .build();

        r2Client.deleteObject(deleteRequest);
    }

    private void validateFile(MultipartFile file, List<String> allowedTypes, long maxFileSize) {
        if (file.isEmpty()) {
            throw new RuntimeException("File is empty");
        }

        if (file.getSize() > maxFileSize) {
            throw new RuntimeException("File size exceeds " + (maxFileSize / 1048576) + "MB limit");
        }

        if (!allowedTypes.contains(file.getContentType())) {
            throw new RuntimeException("File type not allowed: " + file.getContentType());
        }
    }

    private String calculateHash(byte[] data) {
        try {
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            byte[] hash = digest.digest(data);
            return Base64.getEncoder().encodeToString(hash);
        } catch (Exception e) {
            return null;
        }
    }
}