const { EmbedBuilder, PermissionFlagsBits, ChannelType } = require("discord.js");
const { reply, errorEmbed, successEmbed } = require("../../utils/commandHelper");
const { isServerStaff } = require("../../utils/moderationHelper");
const { getEnabledMinigames, TYPE_EMOJI } = require("../../utils/minigames");
const { t } = require("../../utils/i18n");

/** Resolve channel target dari slash option ATAU mention mentah di prefix command (<#id>). */
function resolveTargetChannel(source, args, type) {
    if (type === "interaction") {
        return source.options.getChannel("channel");
    }
    const mention = args[0]?.match(/^<#(\d+)>$/);
    if (!mention) return null;
    return source.guild.channels.cache.get(mention[1]) ?? null;
}

module.exports = {
    data: {
        name: "minigame-announce",
        description: "[Admin] Announce the minigame list to a channel",
        featureFlag: "minigames_enabled",
        options: [
            { name: "channel", description: "Target channel for the announcement", type: 7 /* CHANNEL */, required: true }
        ]
    },
    async run(source, args, type, lang) {
        const guild = source.guild;
        const invokerMember = source.member;

        if (!(await isServerStaff(invokerMember, guild))) {
            return reply(source, type, { embeds: [errorEmbed(source.client, t(lang, "common.noPermissionInvoker"))] });
        }

        const channel = resolveTargetChannel(source, args, type);
        if (!channel || channel.type !== ChannelType.GuildText) {
            return reply(source, type, { embeds: [errorEmbed(source.client, t(lang, "minigames.announce.invalidChannel"))] });
        }

        const botMember = await guild.members.fetchMe();
        if (!channel.permissionsFor(botMember)?.has(PermissionFlagsBits.SendMessages)) {
            return reply(source, type, { embeds: [errorEmbed(source.client, t(lang, "common.noPermissionBot"))] });
        }

        const games = await getEnabledMinigames(guild.id);
        if (games.length === 0) {
            return reply(source, type, { embeds: [errorEmbed(source.client, t(lang, "minigames.list.empty"))] });
        }

        const description = games
            .map((game) => `${TYPE_EMOJI[game.type] ?? "🕹️"} **${game.name}**\n${game.description}`)
            .join("\n\n");

        const announceEmbed = new EmbedBuilder()
            .setColor(source.client.color || "#e4b400")
            .setTitle(t(lang, "minigames.announce.title"))
            .setDescription(description)
            .setFooter({ text: t(lang, "minigames.announce.footer", { command: "/minigame-play" }) });

        try {
            await channel.send({ embeds: [announceEmbed] });
        } catch (error) {
            return reply(source, type, { embeds: [errorEmbed(source.client, t(lang, "minigames.announce.failed"))] });
        }

        return reply(source, type, { embeds: [successEmbed(source.client, t(lang, "minigames.announce.done", { channel: `<#${channel.id}>` }))] });
    }
};
