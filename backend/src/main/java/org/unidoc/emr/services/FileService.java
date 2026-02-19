package org.unidoc.emr.services;

import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.util.Set;

import javax.imageio.ImageIO;

import org.apache.commons.io.FileUtils;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import jakarta.annotation.PostConstruct;
import software.amazon.awssdk.auth.credentials.DefaultCredentialsProvider;
import software.amazon.awssdk.awscore.exception.AwsServiceException;
import software.amazon.awssdk.core.ResponseInputStream;
import software.amazon.awssdk.core.exception.SdkClientException;
import software.amazon.awssdk.core.sync.RequestBody;
import software.amazon.awssdk.services.s3.S3Client;
import software.amazon.awssdk.services.s3.model.DeleteObjectRequest;
import software.amazon.awssdk.services.s3.model.DeleteObjectResponse;
import software.amazon.awssdk.services.s3.model.GetObjectRequest;
import software.amazon.awssdk.services.s3.model.GetObjectResponse;
import software.amazon.awssdk.services.s3.model.PutObjectRequest;
import software.amazon.awssdk.services.s3.model.PutObjectResponse;
import software.amazon.awssdk.services.s3.model.S3Exception;

@Service
public class FileService {

  @Value("${aws.s3.bucket}")
  private String s3bucketName;

  @Value("${spring.profiles.active}")
  private String activeProfile;

  S3Client s3Client;

  @PostConstruct
  public void initClient() {
    if (!"dev".equals(activeProfile)) {
      this.s3Client = S3Client.builder()
          .credentialsProvider(DefaultCredentialsProvider.create())
          .build();
    }
  }

  public boolean uploadFile(String fileNameWithPath, byte[] fileBytes)
      throws S3Exception, AwsServiceException, SdkClientException, IOException {
    var extension = fileNameWithPath.substring(fileNameWithPath.lastIndexOf(".") + 1).toLowerCase();
    var isImage = Set.of("png", "jpg", "jpeg").contains(extension);

    
    if ("dev".equals(activeProfile)) {
      File file = new File(fileNameWithPath);
      try (OutputStream stream = FileUtils.openOutputStream(file)) {
        if (isImage) {
          var byteInputStream = new ByteArrayInputStream(fileBytes);
          var image = ImageIO.read(byteInputStream);
          ImageIO.write(image, extension, stream);
        } else {
          stream.write(fileBytes);
        }
      }
      return true;
    }

    
    byte[] modifiedFileBytes = null;
    if (isImage) {
      var byteInputStream = new ByteArrayInputStream(fileBytes);
      var image = ImageIO.read(byteInputStream);
      var baos = new ByteArrayOutputStream();
      ImageIO.write(image, extension, baos);
      modifiedFileBytes = baos.toByteArray();
    }
    PutObjectRequest request = PutObjectRequest.builder()
        .bucket(s3bucketName)
        .key(fileNameWithPath)
        .build();
    PutObjectResponse response = s3Client.putObject(request,
        RequestBody.fromBytes(isImage ? modifiedFileBytes : fileBytes));
    return response != null;
  }

  public InputStream downloadFile(String fileName) throws IOException {
    
    if ("dev".equals(activeProfile)) {
      return FileUtils.openInputStream(new File(fileName));
    }

    
    GetObjectRequest object = GetObjectRequest.builder()
        .bucket(s3bucketName)
        .key(fileName)
        .build();
    ResponseInputStream<GetObjectResponse> inputStream = s3Client.getObject(object);
    return inputStream;
  }

  public boolean deleteFile(String fileNameWithPath)
      throws S3Exception, AwsServiceException, SdkClientException, IOException {
    if ("dev".equals(activeProfile)) {
      FileUtils.delete(new File(fileNameWithPath));
      return true;
    }

    DeleteObjectRequest deleteRequest = DeleteObjectRequest.builder()
        .bucket(s3bucketName)
        .key(fileNameWithPath)
        .build();

    DeleteObjectResponse deleteResponse = s3Client.deleteObject(deleteRequest);
    return deleteResponse != null;
  }

}
