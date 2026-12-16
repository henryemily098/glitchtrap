const { PermissionFlagsBits } = require("discord.js");
const { reply, errorEmbed, successEmbed } = require("../../utils/commandHelper");
const { resolveTargetMember, isModerator } = require("../../utils/moderationHelper");
const { resetLevel } = require("../../utils/leveling");
const { t } = require("../../utils/i18n");

module.exports = {
    data: {
        name: "level-reset",
        description: "[Admin] Reset XP & level seorang user ke 0",
        featureFlag: "leveling_enabled",
        options: [
            { name: "user", description: "User yang mau direset", type: 6, required: true }
        ]
    },
    async run(source, args, type, lang) {
        const guild = source.guild;
        const invokerMember = source.member;

        if (!(await isModerator(invokerMember, guild))) {
            return reply(source, type, { embeds: [errorEmbed(source.client, t(lang, "common.noPermissionInvoker"))] });
        }

        const { member: targetMember, userId, error } = await resolveTargetMember(source, args, type, lang);
        if (!userId) return reply(source, type, { embeds: [errorEmbed(source.client, error)] });

        let result;
        try {
            result = await resetLevel(guild.id, userId);
        } catch (error2) {
            return reply(source, type, { embeds: [errorEmbed(source.client, t(lang, "leveling.backendError"))] });
        }

        // Reset selalu turun ke level 0 - cabut semua reward role yang
        // ke-resolve sebagai "harus dilepas" dari perbandingan level lama vs 0.
        if (targetMember && result.rolesToRemove && result.rolesToRemove.length) {
            const botMember = await guild.members.fetchMe();
            if (botMember.permissions.has(PermissionFlagsBits.ManageRoles)) {
                for (const roleId of result.rolesToRemove) {
                    if (targetMember.roles.cache.has(roleId)) {
                        await targetMember.roles.remove(roleId, "Leveling System: /level-reset").catch(() => {});
                    }
                }
            }
        }

        return reply(source, type, {
            embeds: [successEmbed(source.client, t(lang, "leveling.reset.done", { user: `<@${userId}>` }))]
        });
    }
};
