const { EmbedBuilder } = require("discord.js");
const { reply, errorEmbed, getCallerUser } = require("../../utils/commandHelper");
const { resolveTargetMember } = require("../../utils/moderationHelper");
const { getUserLevel } = require("../../utils/leveling");
const { xpRequiredForLevel, totalXpForLevel } = require("../../utils/xpCurve");
const { t } = require("../../utils/i18n");

module.exports = {
    data: {
        name: "rank",
        description: "Lihat level & XP kamu atau orang lain",
        featureFlag: "leveling_enabled",
        options: [
            { name: "user", description: "User yang mau dicek (kosongkan buat diri sendiri)", type: 6, required: false }
        ]
    },
    async run(source, args, type, lang) {
        const caller = getCallerUser(source, type);
        let targetId = caller.id;
        let targetUsername = caller.username;

        // /rank tanpa argumen = cek diri sendiri, jadi kita cuma resolve
        // target kalau memang ada argumen/opsi user yang diberikan.
        const hasTargetArg = type === "interaction" ? !!source.options.getUser("user") : !!args[0];
        if (hasTargetArg) {
            const { member, userId, error } = await resolveTargetMember(source, args, type, lang);
            if (!userId) return reply(source, type, { embeds: [errorEmbed(source.client, error)] });
            targetId = userId;
            targetUsername = member?.user?.username || targetUsername;
        }

        let data;
        try {
            data = await getUserLevel(source.guildId, targetId);
        } catch (error) {
            return reply(source, type, { embeds: [errorEmbed(source.client, t(lang, "leveling.backendError"))] });
        }

        if (!data) {
            return reply(source, type, { embeds: [errorEmbed(source.client, t(lang, "leveling.notTracked"))] });
        }

        const nextLevelTotal = totalXpForLevel(data.level + 1);
        const currentLevelTotal = totalXpForLevel(data.level);
        const xpIntoLevel = data.xp - currentLevelTotal;
        const xpNeeded = xpRequiredForLevel(data.level);

        const embed = new EmbedBuilder()
            .setColor(source.client.color || "#e4b400")
            .setTitle(t(lang, "leveling.rank.title", { username: data.username || targetUsername }))
            .addFields(
                { name: t(lang, "leveling.rank.level"), value: `${data.level}`, inline: true },
                { name: t(lang, "leveling.rank.rank"), value: `#${data.rank}`, inline: true },
                { name: t(lang, "leveling.rank.xp"), value: `${data.xp.toLocaleString()} XP`, inline: true },
                { name: t(lang, "leveling.rank.nextLevel"), value: `${xpIntoLevel.toLocaleString()} / ${xpNeeded.toLocaleString()} XP (Lvl ${data.level + 1})` }
            );
        if (data.avatar) embed.setThumbnail(data.avatar);

        return reply(source, type, { embeds: [embed] });
    }
};
