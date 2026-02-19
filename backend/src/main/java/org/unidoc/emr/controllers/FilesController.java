package org.unidoc.emr.controllers;

import java.io.InputStream;

import org.apache.commons.io.IOUtils;
import org.apache.commons.lang3.StringUtils;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.servlet.mvc.method.annotation.StreamingResponseBody;
import org.unidoc.emr.crypto.Crypto;
import org.unidoc.emr.exceptions.BadRequestException;
import org.unidoc.emr.exceptions.NotFoundException;
import org.unidoc.emr.services.FileService;

import jakarta.servlet.http.HttpServletResponse;

@RestController
@RequestMapping("/files")
public class FilesController {

  @Value("${fileServerPath}")
  String fileServerPath;

  @Autowired
  FileService fileService;

  @GetMapping("/get-file-by-path")
  public void getPhotoByPath(@RequestParam String path, HttpServletResponse response)
      throws Exception {
    if (StringUtils.isBlank(path)) {
      throw new BadRequestException("Invalid path.");
    }
    try {
      String decryptedPath = crypto.decrypt(path);
      if (StringUtils.isBlank(decryptedPath)
          || !decryptedPath.startsWith(fileServerPath)) {
        throw new BadRequestException("Invalid path.");
      }
      String extension = decryptedPath.substring(decryptedPath.lastIndexOf(".") + 1);
      response.setStatus(200);
      response.setContentType(determineContentType(extension));
      try (InputStream inputStream = fileService.downloadFile(decryptedPath)) {
        IOUtils.copy(inputStream, response.getOutputStream());
      }
    } catch (Exception ex) {
      throw new NotFoundException("Requested resource not found.");
    }
  }

  @GetMapping("/cdn")
  public ResponseEntity<StreamingResponseBody> getFileFromCdn(@RequestParam String path,
      HttpServletResponse response)
      throws Exception {
    if (StringUtils.isBlank(path) || path.contains("..")) {
      throw new BadRequestException("Invalid path.");
    }
    try {
      String extension = path.substring(path.lastIndexOf(".") + 1);
      var contentType = determineContentType(extension);
      response.setContentType(contentType);
      var completePath = fileServerPath.substring(0, fileServerPath.lastIndexOf("/")) + "/cdn/" + path;
      StreamingResponseBody stream = outputStream -> {
        try (InputStream inputStream = fileService.downloadFile(completePath)) {
          IOUtils.copy(inputStream, outputStream);
        }
      };
      return ResponseEntity
          .ok()
          .header("Cache-Control", "max-age=86400")
          .contentType(MediaType.parseMediaType(contentType))
          .body(stream);
    } catch (Exception ex) {
      throw new NotFoundException("Requested resource not found.");
    }
  }

  String determineContentType(String extension) {
    if (StringUtils.isBlank(extension)) {
      return null;
    }

    extension = extension.toLowerCase();

    return switch (extension) {
      case "mp4", "webm" -> "video/%s".formatted(extension);
      case "jpg", "jpeg", "png", "webp" -> "image/%s".formatted(extension);
      case "pdf" -> "application/%s".formatted(extension);
      default -> null;
    };
  }

  private static final Crypto crypto = new Crypto();

}
