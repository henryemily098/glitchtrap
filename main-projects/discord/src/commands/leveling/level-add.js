const { PermissionFlagsBits } = require("discord.js");
const { reply, errorEmbed, successEmbed } = require("../../utils/commandHelper");
const { resolveTargetMember, isModerator } = require("../../utils/moderationHelper");
const { gainXp } = require("../../utils/leveling");
const { t } = require("../../utils/i18n");

/**
 * Command "ubah level" varian tambah XP manual (bukan set level absolut) -
 * berguna buat event/giveaway XP tanpa perlu hitung level target-nya sendiri.
 * Sama seperti level-set/level-reset, WAJIB permission mod/admin/owner.
 */
module.exports = {
    data: {
        name: "level-add",
        description: "[Admin] Tambahkan sejumlah XP ke seorang user",
        featureFlag: "leveling_enabled",
        options: [
            { name: "user", description: "User yang mau ditambah XP-nya", type: 6, required: true },
            { name: "amount", description: "Jumlah XP yang ditambahkan", type: 4, required: true }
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

        const amount = type === "interaction" ? source.options.getInteger("amount") : Number(args[1]);
        if (!Number.isInteger(amount) || amount <= 0) {
            return reply(source, type, { embeds: [errorEmbed(source.client, t(lang, "leveling.add.invalidAmount"))] });
        }

        let result;
        try {
            result = await gainXp(guild.id, userId, {
                username: targetMember?.user?.username,
                avatarUrl: targetMember?.user?.displayAvatarURL?.({ size: 256 }),
                xp: amount
            });
        } catch (error2) {
            return reply(source, type, { embeds: [errorEmbed(source.client, t(lang, "leveling.backendError"))] });
        }

        if (targetMember && ((result.rolesToAdd && result.rolesToAdd.length) || (result.rolesToRemove && result.rolesToRemove.length))) {
            const botMember = await guild.members.fetchMe();
            if (botMember.permissions.has(PermissionFlagsBits.ManageRoles)) {
                for (const roleId of result.rolesToAdd || []) {
                    if (!targetMember.roles.cache.has(roleId)) {
                        await targetMember.roles.add(roleId, "Leveling System: /level-add").catch(() => {});
                    }
                }
                for (const roleId of result.rolesToRemove || []) {
                    if (targetMember.roles.cache.has(roleId)) {
                        await targetMember.roles.remove(roleId, "Leveling System: /level-add").catch(() => {});
                    }
                }
            }
        }

        return reply(source, type, {
            embeds: [successEmbed(source.client, t(lang, "leveling.add.done", { amount, user: `<@${userId}>`, level: result.newLevel }))]
        });
    }
};
