package org.glitchtrap.controller;

import org.glitchtrap.model.FailureResponse;
import org.glitchtrap.security.DiscordAuthenticationToken;
import org.glitchtrap.service.AdminAccessService;
import org.glitchtrap.service.DatabaseAdminService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.Set;

/**
 * Halaman /admin/database - dibatasi ke owner & admin SAJA (sama kayak
 * pembatasan link modul "Database Management" di admin/Component.tsx:
 * `{(activeRole === "owner" || activeRole === "admin") && ...}`) - developer/
 * content_writer/moderator/analyst TIDAK boleh, karena ini akses baca
 * langsung ke seluruh isi database (termasuk data guild orang lain).
 */
@RestController
@RequestMapping("api/v1/admin/database")
public class DatabaseAdminController {

    private static final Set<String> CAN_ACCESS = Set.of("owner", "admin");

    private final AdminAccessService adminAccessService;
    private final DatabaseAdminService databaseAdminService;

    public DatabaseAdminController(AdminAccessService adminAccessService, DatabaseAdminService databaseAdminService) {
        this.adminAccessService = adminAccessService;
        this.databaseAdminService = databaseAdminService;
    }

    @GetMapping("tables")
    public ResponseEntity<?> listTables(Authentication authentication) {
        if (!isAllowed(authentication)) return forbidden();
        return ResponseEntity.ok(databaseAdminService.listTables());
    }

    @GetMapping("tables/{tableName}")
    public ResponseEntity<?> getTableRows(Authentication authentication,
                                           @PathVariable("tableName") String tableName,
                                           @RequestParam(defaultValue = "0") int page,
                                           @RequestParam(defaultValue = "25") int size) {
        if (!isAllowed(authentication)) return forbidden();

        DatabaseAdminService.TableRows result = databaseAdminService.getRows(tableName, page, size);
        if (result == null) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(new FailureResponse(HttpStatus.NOT_FOUND, "Tabel tidak dikenal/tidak diizinkan."));
        }
        return ResponseEntity.ok(result);
    }

    private boolean isAllowed(Authentication authentication) {
        DiscordAuthenticationToken auth = (DiscordAuthenticationToken) authentication;
        String role = adminAccessService.resolveRole(auth.getDiscordUserId());
        return role != null && CAN_ACCESS.contains(role);
    }

    private ResponseEntity<?> forbidden() {
        return ResponseEntity.status(HttpStatus.FORBIDDEN).body(new FailureResponse(HttpStatus.FORBIDDEN, "You're not allowed in this territory!"));
    }
}
