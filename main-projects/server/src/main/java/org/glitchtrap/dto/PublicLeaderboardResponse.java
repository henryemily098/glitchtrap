package org.glitchtrap.dto;

import java.util.List;

/**
 * Response endpoint PUBLIK (/api/v1/public/leveling/{guildId}) - sengaja
 * TIDAK menyertakan apapun dari `settings` guild (blacklisted_roles,
 * announcement_channel, dkk itu detail konfigurasi internal, bukan
 * konsumsi publik) - cuma identitas guild yang memang sudah publik
 * (nama/icon, sama seperti yang tampil di invite bot) + leaderboard.
 *
 * `viewer` opsional (null kalau query param ?userId= tidak dikirim / user
 * belum punya XP tercatat) - dipakai frontend buat highlight baris "posisi
 * kamu" di halaman leaderboard publik kalau linknya dibuka lewat command
 * Discord yang menyisipkan userId pemanggil.
 */
public record PublicLeaderboardResponse(
        String guildId,
        String guildName,
        String guildIcon,
        long totalTrackedMembers,
        int page,
        int pageSize,
        long totalPages,
        List<UserLevelDto> leaderboard,
        UserLevelDto viewer
) {}
