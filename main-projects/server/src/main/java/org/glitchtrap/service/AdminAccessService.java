package org.glitchtrap.service;

import org.glitchtrap.model.AdminStaff;
import org.glitchtrap.repository.AdminStaffRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Set;

/**
 * SATU-SATUNYA sumber kebenaran soal "siapa boleh masuk halaman Admin & role
 * apa yang dia punya" - dipakai UserController (buat nyisipin field `role`
 * ke response /user, dibaca frontend admin/Component.tsx) DAN semua endpoint
 * admin (buat ENFORCEMENT beneran di backend, bukan cuma UI hiding doang -
 * penting, soalnya kalau cuma dicek di frontend, orang bisa panggil API-nya
 * langsung buat bypass).
 * <p>
 * "owner" itu KONSEP KHUSUS - ditentukan dari cocok/tidaknya Discord ID
 * dengan admin.owner-id (env var), BUKAN row di tabel admin_staff - owner
 * SELALU punya akses penuh tanpa perlu di-assign manual.
 */
@Service
public class AdminAccessService {

    public static final List<String> VALID_ROLES = List.of("owner", "admin", "developer", "content_writer", "moderator", "analyst");
    private static final Set<String> ASSIGNABLE_ROLES = Set.of("admin", "developer", "content_writer", "moderator", "analyst");

    private final AdminStaffRepository adminStaffRepository;

    @Value("${admin.owner-id}")
    private String ownerId;

    public AdminAccessService(AdminStaffRepository adminStaffRepository) {
        this.adminStaffRepository = adminStaffRepository;
    }

    public boolean isOwner(String discordId) {
        return discordId != null && discordId.equals(ownerId);
    }

    public String getOwnerId() {
        return ownerId;
    }

    /** @return "owner" | role dari admin_staff | null (bukan staff sama sekali, nggak punya akses admin). */
    public String resolveRole(String discordId) {
        if (isOwner(discordId)) return "owner";
        return adminStaffRepository.findById(discordId).map(AdminStaff::getRole).orElse(null);
    }

    public boolean hasAdminAccess(String discordId) {
        return resolveRole(discordId) != null;
    }

    /** Cuma owner & admin yang boleh buka modul "Access Control & Role Promotion". */
    public boolean canManageStaff(String actorRole) {
        return "owner".equals(actorRole) || "admin".equals(actorRole);
    }

    /**
     * Aturan promote (SAMA PERSIS validasi yang sudah ada di frontend
     * handleAssignRole): owner boleh assign role APA PUN (kecuali "owner"
     * itu sendiri, karena owner bukan row admin_staff), admin CUMA boleh
     * assign developer/content_writer/moderator/analyst (TIDAK boleh
     * assign sesama admin, apalagi owner).
     */
    public boolean canPromoteToRole(String actorRole, String targetRole) {
        if (targetRole == null || !ASSIGNABLE_ROLES.contains(targetRole)) return false;
        if ("owner".equals(actorRole)) return true;
        if ("admin".equals(actorRole)) return !"admin".equals(targetRole);
        return false;
    }

    /**
     * Aturan revoke (SAMA PERSIS validasi frontend handleRevokeRole): owner
     * TIDAK BISA dicabut sama sekali (bukan row admin_staff, jadi otomatis
     * aman), admin TIDAK BISA cabut sesama admin, tapi BISA cabut role di
     * bawahnya.
     */
    public boolean canRevoke(String actorRole, String targetRole) {
        if ("owner".equals(targetRole)) return false;
        if ("owner".equals(actorRole)) return true;
        if ("admin".equals(actorRole)) return !"admin".equals(targetRole);
        return false;
    }
}
