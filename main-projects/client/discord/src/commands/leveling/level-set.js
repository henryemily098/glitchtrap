const { reply, errorEmbed, successEmbed } = require("../../utils/commandHelper");
const { resolveTargetMember, isServerStaff } = require("../../utils/moderationHelper");
const { setLevel } = require("../../utils/leveling");
const { t } = require("../../utils/i18n");
const { syncRewardRoles } = require("../../utils/roleSync");

/**
 * Command "ubah level" - WAJIB dicek permission dulu (moderator role dari
 * dashboard, ManageGuild asli, atau owner) sebelum boleh dieksekusi, sesuai
 * requirement: setiap command yang mengubah/reset level harus dibatasi.
 */
module.exports = {
    data: {
        name: "level-set",
        description: "[Admin] Atur level seorang user secara langsung",
        featureFlag: "leveling_enabled",
        options: [
            { name: "user", description: "User yang levelnya mau diatur", type: 6, required: true },
            { name: "level", description: "Level tujuan (0 atau lebih)", type: 4, required: true }
        ]
    },
    async run(source, args, type, lang) {
        const guild = source.guild;
        const invokerMember = source.member;

        if (!(await isServerStaff(invokerMember, guild))) {
            return reply(source, type, { embeds: [errorEmbed(source.client, t(lang, "common.noPermissionInvoker"))] });
        }

        const { member: targetMember, userId, error } = await resolveTargetMember(source, args, type, lang);
        if (!userId) return reply(source, type, { embeds: [errorEmbed(source.client, error)] });

        const rawLevel = type === "interaction" ? source.options.getInteger("level") : Number(args[1]);
        if (!Number.isInteger(rawLevel) || rawLevel < 0) {
            return reply(source, type, { embeds: [errorEmbed(source.client, t(lang, "leveling.set.invalidLevel"))] });
        }

        let result;
        try {
            result = await setLevel(guild.id, userId, rawLevel, {
                username: targetMember?.user?.username,
                avatarUrl: targetMember?.user?.displayAvatarURL?.({ size: 256 })
            });
        } catch (error2) {
            return reply(source, type, { embeds: [errorEmbed(source.client, t(lang, "leveling.backendError"))] });
        }

        // Role reward sync tetap dijalankan walau lewat command admin, biar
        // konsisten sama jalur naik level natural lewat pesan.
        await syncRewardRoles(targetMember, result.rolesToAdd, result.rolesToRemove, "Leveling System: /level-set")
            .catch((error3) => console.log("[LEVELING] Gagal sync role:", error3.message));

        return reply(source, type, {
            embeds: [successEmbed(source.client, t(lang, "leveling.set.done", { user: `<@${userId}>`, level: result.newLevel }))]
        });
    }
};
