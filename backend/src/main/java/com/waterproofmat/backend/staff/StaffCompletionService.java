package com.waterproofmat.backend.staff;

import com.waterproofmat.backend.domain.Reservation;
import com.waterproofmat.backend.domain.ReservationEvent;
import com.waterproofmat.backend.domain.ReservationPhoto;
import com.waterproofmat.backend.domain.StaffScheduleLink;
import com.waterproofmat.backend.repo.ReservationEventRepository;
import com.waterproofmat.backend.repo.ReservationPhotoRepository;
import com.waterproofmat.backend.repo.ReservationRepository;
import com.waterproofmat.backend.repo.StaffScheduleLinkRepository;
import com.waterproofmat.backend.repo.UserRepository;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardOpenOption;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

@Service
public class StaffCompletionService {
    public record PhotoData(byte[] bytes, String contentType) {
    }

    private static final long MAX_PHOTO_BYTES = 5L * 1024 * 1024;
    private final Path storageRoot;
    private final StaffScheduleLinkRepository links;
    private final UserRepository users;
    private final ReservationRepository reservations;
    private final ReservationPhotoRepository photos;
    private final ReservationEventRepository events;

    public StaffCompletionService(@Value("${app.photos.storage-path:./data/photos}") String storagePath,
            StaffScheduleLinkRepository links, UserRepository users, ReservationRepository reservations,
            ReservationPhotoRepository photos, ReservationEventRepository events) {
        this.storageRoot = Path.of(storagePath).toAbsolutePath().normalize();
        this.links = links;
        this.users = users;
        this.reservations = reservations;
        this.photos = photos;
        this.events = events;
    }

    public Long staffId(String code) {
        if (!code.matches("ST-[0-9A-F]{16}([0-9A-F]{16})?"))
            throw new ResponseStatusException(HttpStatus.NOT_FOUND);
        StaffScheduleLink link = links.findByEmployeeCodeAndActiveTrue(code)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));
        return users.findById(link.staffUserId)
                .filter(user -> "STAFF".equals(user.role) && "ACTIVE".equals(user.status))
                .map(user -> user.id).orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));
    }

    @Transactional
    public Reservation complete(String code, Long reservationId, String memo, List<MultipartFile> uploads) {
        Long staffId = staffId(code);
        Reservation reservation = reservations.findLockedById(reservationId)
                .filter(job -> staffId.equals(job.assignedStaffId))
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));
        if (!List.of("ASSIGNED", "IN_PROGRESS").contains(reservation.status))
            throw new ResponseStatusException(HttpStatus.CONFLICT, "This job cannot be completed");
        if (uploads == null || uploads.isEmpty() || uploads.size() > 5)
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "One to five photos are required");
        String cleanMemo = memo == null ? null : memo.trim();
        if (cleanMemo != null && cleanMemo.length() > 500)
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Memo must be at most 500 characters");
        List<PreparedPhoto> prepared = new ArrayList<>();
        for (MultipartFile upload : uploads)
            prepared.add(prepare(upload));

        List<Path> written = new ArrayList<>();
        try {
            Files.createDirectories(storageRoot);
            for (PreparedPhoto preparedPhoto : prepared) {
                String key = UUID.randomUUID() + preparedPhoto.extension();
                Path file = storageRoot.resolve(key).normalize();
                Files.write(file, preparedPhoto.bytes(), StandardOpenOption.CREATE_NEW);
                written.add(file);
                ReservationPhoto photo = new ReservationPhoto();
                photo.reservationId = reservation.id;
                photo.uploadedByStaffId = staffId;
                photo.storageKey = key;
                photo.originalFilename = preparedPhoto.name();
                photo.contentType = preparedPhoto.contentType();
                photo.byteSize = (long) preparedPhoto.bytes().length;
                photos.save(photo);
            }
            String previous = reservation.status;
            reservation.status = "COMPLETED";
            ReservationEvent event = new ReservationEvent();
            event.reservationId = reservation.id;
            event.actorUserId = staffId;
            event.actorType = "STAFF";
            event.eventType = "COMPLETED";
            event.fromStatus = previous;
            event.toStatus = "COMPLETED";
            event.memo = cleanMemo;
            events.save(event);
            reservations.saveAndFlush(reservation);
            photos.flush();
            events.flush();
            TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
                @Override
                public void afterCompletion(int status) {
                    if (status != STATUS_COMMITTED)
                        cleanup(written);
                }
            });
            return reservation;
        } catch (IOException cause) {
            cleanup(written);
            throw new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR, "Could not store photos", cause);
        } catch (RuntimeException cause) {
            cleanup(written);
            throw cause;
        }
    }

    @Transactional(readOnly = true)
    public PhotoData readPhoto(Long reservationId, Long photoId) {
        ReservationPhoto photo = photos.findByIdAndReservationId(photoId, reservationId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));
        Path file = storageRoot.resolve(photo.storageKey).normalize();
        if (!file.startsWith(storageRoot))
            throw new ResponseStatusException(HttpStatus.NOT_FOUND);
        try {
            return new PhotoData(Files.readAllBytes(file), photo.contentType);
        } catch (IOException cause) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Photo not found", cause);
        }
    }

    private record PreparedPhoto(byte[] bytes, String contentType, String extension, String name) {
    }

    private PreparedPhoto prepare(MultipartFile upload) {
        if (upload.isEmpty() || upload.getSize() > MAX_PHOTO_BYTES)
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Each photo must be between 1 byte and 5 MB");
        try {
            byte[] bytes = upload.getBytes();
            String type = upload.getContentType();
            boolean png = bytes.length >= 8 && (bytes[0] & 0xff) == 0x89 && bytes[1] == 'P'
                    && bytes[2] == 'N' && bytes[3] == 'G' && bytes[4] == 0x0d && bytes[5] == 0x0a
                    && bytes[6] == 0x1a && bytes[7] == 0x0a;
            boolean jpeg = bytes.length >= 4 && (bytes[0] & 0xff) == 0xff && (bytes[1] & 0xff) == 0xd8
                    && (bytes[2] & 0xff) == 0xff && (bytes[bytes.length - 2] & 0xff) == 0xff
                    && (bytes[bytes.length - 1] & 0xff) == 0xd9;
            if (!(png && "image/png".equals(type)) && !(jpeg && "image/jpeg".equals(type)))
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Only PNG or JPEG photos are supported");
            String name = upload.getOriginalFilename() == null ? "photo" : upload.getOriginalFilename();
            name = name.replace('\\', '/');
            name = name.substring(name.lastIndexOf('/') + 1).replaceAll("[\\p{Cntrl}]", "_");
            if (name.isBlank())
                name = "photo";
            if (name.length() > 255)
                name = name.substring(name.length() - 255);
            return new PreparedPhoto(bytes, png ? "image/png" : "image/jpeg", png ? ".png" : ".jpg", name);
        } catch (IOException cause) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Could not read photo", cause);
        }
    }

    private void cleanup(List<Path> files) {
        for (Path file : files) {
            try {
                Files.deleteIfExists(file);
            } catch (IOException ignored) {
            }
        }
    }
}
