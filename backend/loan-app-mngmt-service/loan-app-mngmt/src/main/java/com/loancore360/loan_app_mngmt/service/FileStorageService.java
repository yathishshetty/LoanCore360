package com.loancore360.loan_app_mngmt.service;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.File;
import java.io.IOException;
import java.nio.file.Paths;
import java.util.UUID;

@Service
public class FileStorageService {

    @Value("${file.upload-dir}")
    private String uploadDir;

    public String storeFile(MultipartFile file) {

        try {

            if (file == null || file.isEmpty()) {
                throw new IllegalArgumentException("loanDocument is required and cannot be empty");
            }


            // Get project root directory
            String projectPath = System.getProperty("user.dir");

            // Create full upload path
            File directory = Paths.get(projectPath, uploadDir).toFile();

            if (!directory.exists()) {
                directory.mkdirs();
            }

            String fileName = UUID.randomUUID() + "_" + file.getOriginalFilename();

            File destination = new File(directory, fileName);

            file.transferTo(destination);

            return destination.getAbsolutePath();

        } catch (IOException e) {
            throw new RuntimeException("File upload failed", e);
        }

    }
}
