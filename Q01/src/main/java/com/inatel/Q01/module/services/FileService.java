package com.inatel.Q01.module.services;

import com.inatel.Q01.module.models.File;
import com.inatel.Q01.module.repositories.FileRepository;
import io.minio.*;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.io.InputStream;
import java.util.UUID;

@Service
public class FileService {
    private final MinioClient minioClient;
    private final FileRepository fileRepository;

    @Value("${minio.bucket-name}")
    private String bucketName;

    public FileService(MinioClient minioClient, FileRepository fileRepository) {
        this.minioClient = minioClient;
        this.fileRepository = fileRepository;
    }

    private void createBucketIfNotExist() throws Exception {
        boolean found = minioClient.bucketExists(BucketExistsArgs.builder().bucket(bucketName).build());
        if (!found) {
            minioClient.makeBucket(MakeBucketArgs.builder().bucket(bucketName).build());
        }
    }

    @Transactional(rollbackFor = Exception.class)
    public File uploadFile(MultipartFile multipartFile) throws Exception {
        createBucketIfNotExist();

        String filename = multipartFile.getOriginalFilename();
        String contentType = multipartFile.getContentType();

        // 1. Save in database first to let Hibernate generate the UUID (avoids ObjectOptimisticLockingFailureException)
        File file = new File();
        file.setFilename(filename);
        file.setContentType(contentType);
        file = fileRepository.save(file);

        UUID fileId = file.getId();

        // 2. Save in MinIO using the generated UUID
        try (InputStream inputStream = multipartFile.getInputStream()) {
            minioClient.putObject(
                    PutObjectArgs.builder()
                            .bucket(bucketName)
                            .object(fileId.toString())
                            .stream(inputStream, multipartFile.getSize(), -1)
                            .contentType(contentType)
                            .build()
            );
        } catch (Exception e) {
            fileRepository.deleteById(fileId);
            throw e;
        }

        return file;
    }

    public File getMetadata(UUID id) {
        return fileRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Arquivo não encontrado no banco de dados"));
    }

    public InputStream downloadFile(UUID id) throws Exception {
        return minioClient.getObject(
                GetObjectArgs.builder()
                        .bucket(bucketName)
                        .object(id.toString())
                        .build()
        );
    }

    public void deleteFile(UUID id) throws Exception {
        // Delete from MinIO
        minioClient.removeObject(
                RemoveObjectArgs.builder()
                        .bucket(bucketName)
                        .object(id.toString())
                        .build()
        );
        // Delete from DB
        fileRepository.deleteById(id);
    }
}
