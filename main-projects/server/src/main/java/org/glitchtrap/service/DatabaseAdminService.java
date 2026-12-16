package org.glitchtrap.service;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;

import java.util.*;

/**
 * Browser database READ-ONLY generik buat halaman /admin/database - "ikutin
 * kedinamisan database" artinya kolom apa pun yang ada di tabel langsung
 * kebaca & ditampilkan apa adanya (Map<String,Object> per baris), TANPA
 * perlu DTO/mapping manual per tabel - nambah kolom baru ke tabel manapun
 * di allow-list bakal otomatis muncul di halaman ini tanpa perlu ubah kode.
 * <p>
 * PENTING soal keamanan: nama tabel TIDAK BISA di-parametrize lewat
 * PreparedStatement (placeholder cuma buat VALUE, bukan identifier kayak
 * nama tabel/kolom) - jadi nama tabel WAJIB divalidasi ketat lewat
 * allow-list (ALLOWED_TABLES) SEBELUM dipakai nyusun query, supaya nggak
 * ada celah SQL injection lewat parameter nama tabel.
 */
@Service
public class DatabaseAdminService {

    /** table_name -> label buat ditampilkan di UI. Sengaja allow-list manual (bukan auto-discover semua tabel di schema) - beberapa tabel internal (mis. flyway_schema_history) memang nggak perlu/aman buat di-expose ke halaman admin. */
    private static final Map<String, String> ALLOWED_TABLES = new LinkedHashMap<>();
    static {
        ALLOWED_TABLES.put("configuration", "Configuration (Feature Toggles)");
        ALLOWED_TABLES.put("moderation_config", "Moderation Config");
        ALLOWED_TABLES.put("guild_badwords", "Guild Badwords");
        ALLOWED_TABLES.put("guild_punishments", "Guild Punishments");
        ALLOWED_TABLES.put("guild_warnings", "Guild Warnings");
        ALLOWED_TABLES.put("leveling_config", "Leveling Config");
        ALLOWED_TABLES.put("leveling_role_rewards", "Leveling Role Rewards");
        ALLOWED_TABLES.put("user_levels", "User Levels");
        ALLOWED_TABLES.put("notification_feeds", "Notification Feeds");
        ALLOWED_TABLES.put("minigame_config", "Minigame Config");
        ALLOWED_TABLES.put("starboard_config", "Starboard Config");
        ALLOWED_TABLES.put("welcome_config", "Welcome/Goodbye/RoleAssign Config");
        ALLOWED_TABLES.put("article", "Articles & Patch Notes");
        ALLOWED_TABLES.put("admin_staff", "Admin Staff & Roles");
    }

    private final JdbcTemplate jdbcTemplate;

    public DatabaseAdminService(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    public record TableSummary(String name, String label, long rowCount) {}
    public record TableRows(String name, String label, List<String> columns, List<Map<String, Object>> rows, long totalRows, int page, int size) {}

    /** Daftar semua tabel yang bisa di-inspect + row count masing2 - buat kartu ringkasan di halaman utama Database Management. */
    public List<TableSummary> listTables() {
        List<TableSummary> result = new ArrayList<>();
        for (Map.Entry<String, String> entry : ALLOWED_TABLES.entrySet()) {
            long count;
            try {
                Long queried = jdbcTemplate.queryForObject("SELECT COUNT(*) FROM " + entry.getKey(), Long.class);
                count = queried != null ? queried : 0;
            } catch (Exception e) {
                count = -1; // tabel belum kebentuk/gagal query - UI nampilin "N/A" kalau -1
            }
            result.add(new TableSummary(entry.getKey(), entry.getValue(), count));
        }
        return result;
    }

    /** @return null kalau nama tabel nggak ada di allow-list (invalid/nggak dikenal). */
    public TableRows getRows(String tableName, int page, int size) {
        if (!ALLOWED_TABLES.containsKey(tableName)) return null;

        int safeSize = Math.min(Math.max(size, 1), 100);
        int safePage = Math.max(page, 0);

        Long totalRows = jdbcTemplate.queryForObject("SELECT COUNT(*) FROM " + tableName, Long.class);
        List<Map<String, Object>> rows = jdbcTemplate.queryForList(
                "SELECT * FROM " + tableName + " LIMIT ? OFFSET ?",
                safeSize, safePage * safeSize
        );

        // Nama kolom diambil lewat ResultSetMetaData langsung (BUKAN dari
        // rows.get(0).keySet()) - soalnya queryForList("... LIMIT 0") selalu
        // ngembaliin list KOSONG (0 baris = 0 Map yang kebentuk), jadi nggak
        // ada cara ambil nama kolom dari situ kalau tabelnya kebetulan kosong.
        List<String> columns = jdbcTemplate.query("SELECT * FROM " + tableName + " LIMIT 0", (java.sql.ResultSet rs) -> {
            java.sql.ResultSetMetaData meta = rs.getMetaData();
            List<String> cols = new ArrayList<>();
            for (int i = 1; i <= meta.getColumnCount(); i++) {
                cols.add(meta.getColumnLabel(i));
            }
            return cols;
        });

        return new TableRows(tableName, ALLOWED_TABLES.get(tableName), columns, rows, totalRows != null ? totalRows : 0, safePage, safeSize);
    }
}
