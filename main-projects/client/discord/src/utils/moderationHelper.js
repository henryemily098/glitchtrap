const { EmbedBuilder, PermissionFlagsBits } = require("discord.js");
const { getModerationSettings, getGuildConfig } = require("./guildConfig");
const { t } = require("./i18n");

/**
 * Permission Discord asli yang dianggap "sudah moderator" - siapa pun yang
 * punya SALAH SATU dari permission ini otomatis lolos, TANPA perlu match
 * persis sama aksi yang mau dilakukan (mis. orang yang cuma punya
 * KickMembers tetap boleh /ban, bukan cuma /kick). Ini sengaja beda dari
 * versi lama yang per-command required-permission-nya beda-beda (ban perlu
 * BanMembers, purge perlu ManageMessages, dst) - sekarang SEMUA command
 * moderasi (dan leveling & music yang "sensitif") pakai 1 kriteria yang
 * sama persis.
 */
// Manage Messages SENGAJA tidak ada di sini (dulu bikin pemegangnya bisa /ban).
const MODERATOR_PERMISSIONS = [
    PermissionFlagsBits.BanMembers,
    PermissionFlagsBits.KickMembers,
    PermissionFlagsBits.ModerateMembers
];

/**
 * "Staff server": owner, Administrator, Manage Server, atau punya salah satu
 * moderator role (whitelist yang diatur di dashboard). Staff boleh memakai
 * SEMUA command moderasi & admin.
 */
async function isServerStaff(member, guild) {
    if (guild.ownerId === member.id) return true;
    if (member.permissions.has(PermissionFlagsBits.Administrator)) return true;
    if (member.permissions.has(PermissionFlagsBits.ManageGuild)) return true;

    const settings = await getGuildConfig(guild.id);
    const moderatorRoles = settings?.moderator_roles;
    if (Array.isArray(moderatorRoles) && moderatorRoles.length > 0) {
        return member.roles.cache.some((role) => moderatorRoles.includes(role.id));
    }
    return false;
}

/** Staff, atau punya izin moderasi bawaan Discord (dipakai musik & automod). */
async function isModerator(member, guild) {
    if (MODERATOR_PERMISSIONS.some((permission) => member.permissions.has(permission))) return true;
    return isServerStaff(member, guild);
}

/** Izin bawaan Discord hanya berlaku untuk aksi yang sesuai (Kick != Ban). */
async function hasModPermission(member, guild, permission) {
    if (member.permissions.has(permission)) return true;
    return isServerStaff(member, guild);
}

async function resolveTargetMember(source, args, type, lang) {
    const guild = source.guild;
    let userId;

    if (type === "interaction") {
        const targetUser = source.options.getUser("user");
        userId = targetUser?.id;
    } else {
        const raw = args[0];
        userId = raw?.replace(/[<@!>]/g, "");
    }

    if (!userId || !/^\d{15,25}$/.test(userId)) return { error: t(lang, "common.mentionUser") };

    try {
        const member = await guild.members.fetch(userId);
        return { member, userId };
    } catch {
        // Tetap kembalikan userId meski member-nya sudah keluar server -
        // beberapa aksi (unban, unwarn) memang butuh kerja ke user yang
        // sudah nggak ada di server lagi.
        return { member: null, userId };
    }
}

/** Ambil argumen reason - sisa argumen setelah user (prefix) atau option "reason" (slash). */
function resolveReason(source, args, type, argStartIndex = 1, lang) {
    if (type === "interaction") {
        return source.options.getString("reason") || t(lang, "common.noReasonGiven");
    }
    const reason = args.slice(argStartIndex).join(" ").trim();
    return reason || t(lang, "common.noReasonGiven");
}

/**
 * Cek hierarki + permission sebelum aksi moderasi dijalankan:
 * - Invoker harus lolos isModerator() (kriteria SERAGAM, lihat di atas) - BUKAN
 *   dicek per-permission spesifik lagi kayak sebelumnya.
 * - Bot harus punya permission Discord ASLI yang dibutuhkan buat aksi itu
 *   (requiredPermission) - ini TETAP per-aksi, bukan bisa diseragamkan,
 *   soalnya ini murni batasan dari Discord API sendiri (bot butuh
 *   BanMembers buat action ban.members.ban(), dst - di luar kendali kita).
 * - Target nggak boleh guild owner.
 * - Role tertinggi target harus lebih rendah dari role tertinggi invoker
 *   (kecuali invoker owner) DAN dari role tertinggi bot (kalau nggak,
 *   Discord API sendiri bakal nolak aksinya).
 */
async function canModerate({ guild, invokerMember, targetMember, botMember, requiredPermission, lang }) {
    if (!(await hasModPermission(invokerMember, guild, requiredPermission))) {
        return { ok: false, reason: t(lang, "common.noPermissionInvoker") };
    }
    if (!botMember.permissions.has(requiredPermission)) {
        return { ok: false, reason: t(lang, "common.noPermissionBot") };
    }
    if (!targetMember) return { ok: true }; // target sudah keluar server, skip cek hierarki

    if (targetMember.id === guild.ownerId) {
        return { ok: false, reason: t(lang, "common.cannotModerateOwner") };
    }
    if (targetMember.id === invokerMember.id) {
        return { ok: false, reason: t(lang, "common.cannotModerateSelf") };
    }
    if (
        guild.ownerId !== invokerMember.id &&
        targetMember.roles.highest.position >= invokerMember.roles.highest.position
    ) {
        return { ok: false, reason: t(lang, "common.targetRoleTooHighInvoker") };
    }
    if (targetMember.roles.highest.position >= botMember.roles.highest.position) {
        return { ok: false, reason: t(lang, "common.targetRoleTooHighBot") };
    }
    return { ok: true };
}

/** Kirim DM ke target, gagal diam-diam kalau DM-nya tertutup (umum terjadi). */
async function notifyTarget(user, embed) {
    try {
        await user.send({ embeds: [embed] });
        return true;
    } catch {
        return false;
    }
}

/** Kirim embed ke channel log moderasi (kalau di-konfigurasi lewat dashboard). */
async function sendModLog(client, guildId, embed) {
    try {
        const settings = await getModerationSettings(guildId);
        const logChannelId = settings?.log_channel_id;
        if (!logChannelId) return;

        // Sengaja dari cache guild INI: client.channels berisi channel semua server,
        // jadi ID channel milik server lain bisa dipakai buat kirim pesan ke sana.
        const channel = client.guilds.cache.get(guildId)?.channels.cache.get(logChannelId);
        if (!channel) return;
        await channel.send({ embeds: [embed] });
    } catch (error) {
        console.log(`[MODERATION] Gagal kirim mod-log guild ${guildId}:`, error.message);
    }
}

function moderationEmbed(color, title, fields) {
    // Batas Discord 1024 karakter per field; lebih dari itu addFields melempar error.
    const safeFields = fields.map((f) => ({ ...f, value: String(f.value || "-").slice(0, 1024) }));
    return new EmbedBuilder().setColor(color).setTitle(title).addFields(safeFields).setTimestamp();
}

module.exports = {
    resolveTargetMember,
    resolveReason,
    canModerate,
    isModerator,
    isServerStaff,
    hasModPermission,
    notifyTarget,
    sendModLog,
    moderationEmbed,
    PermissionFlagsBits
};
