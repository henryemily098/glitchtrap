const { PermissionFlagsBits } = require("discord.js");

/**
 * Role yang boleh dibagikan OTOMATIS (auto-role, reward level). Role ber-izin
 * Administrator sengaja tidak pernah dibagikan otomatis.
 */
function isAutoAssignableRole(role, botMember) {
    if (!role || !botMember) return false;
    if (role.id === role.guild.id || role.managed) return false;
    if (role.permissions.has(PermissionFlagsBits.Administrator)) return false;
    return role.position < botMember.roles.highest.position;
}

async function syncRewardRoles(member, rolesToAdd, rolesToRemove, reason) {
    if (!member || (!rolesToAdd?.length && !rolesToRemove?.length)) return;

    const botMember = await member.guild.members.fetchMe();
    if (!botMember.permissions.has(PermissionFlagsBits.ManageRoles)) return;

    for (const roleId of rolesToAdd || []) {
        const role = member.guild.roles.cache.get(roleId);
        if (!isAutoAssignableRole(role, botMember) || member.roles.cache.has(roleId)) continue;
        await member.roles.add(roleId, reason).catch((error) =>
            console.log(`[ROLE] Gagal tambah role ${roleId} ke ${member.id}:`, error.message));
    }

    for (const roleId of rolesToRemove || []) {
        const role = member.guild.roles.cache.get(roleId);
        if (!role || role.position >= botMember.roles.highest.position || !member.roles.cache.has(roleId)) continue;
        await member.roles.remove(roleId, reason).catch((error) =>
            console.log(`[ROLE] Gagal hapus role ${roleId} dari ${member.id}:`, error.message));
    }
}

module.exports = { isAutoAssignableRole, syncRewardRoles };
