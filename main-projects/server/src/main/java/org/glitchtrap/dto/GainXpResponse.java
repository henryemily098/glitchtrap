package org.glitchtrap.dto;

import java.util.List;

/**
 * Dikembalikan ke bot setelah POST /internal/leveling/{guildId}/{userId}.
 * `rolesToAdd`/`rolesToRemove` sudah final hasil resolve stack_roles vs
 * replace-role di LevelingService - bot TIDAK perlu tau logic stack_roles
 * sama sekali, tinggal eksekusi Discord API add/remove role sesuai list ini.
 */
public record GainXpResponse(
        long xp,
        int oldLevel,
        int newLevel,
        boolean leveledUp,
        List<String> rolesToAdd,
        List<String> rolesToRemove
) {}
