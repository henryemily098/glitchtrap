const { PermissionFlagsBits } = require("discord.js");
const { getArg, reply, errorEmbed, successEmbed } = require("../../utils/commandHelper");
const { isModerator } = require("../../utils/moderationHelper");
const { t } = require("../../utils/i18n");

module.exports = {
    data: {
        name: "purge",
        description: "Hapus banyak pesan sekaligus (maks 100, di bawah 14 hari)",
        featureFlag: "moderation_enabled",
        aliases: ["clear"],
        options: [
            { name: "amount", description: "Jumlah pesan yang dihapus (1-100)", type: 4, required: true }
        ]
    },
    async run(source, args, type, lang) {
        const guild = source.guild;
        const invokerMember = source.member;
        const botMember = await guild.members.fetchMe();

        if (!(await isModerator(invokerMember, guild))) {
            return reply(source, type, { embeds: [errorEmbed(source.client, t(lang, "common.noPermissionInvoker"))] });
        }
        if (!botMember.permissions.has(PermissionFlagsBits.ManageMessages)) {
            return reply(source, type, { embeds: [errorEmbed(source.client, t(lang, "moderation.purge.noPermissionBot"))] });
        }

        const amountRaw = getArg(source, args, type, "amount", 0);
        const amount = Number(amountRaw);
        if (!Number.isInteger(amount) || amount < 1 || amount > 100) {
            return reply(source, type, { embeds: [errorEmbed(source.client, t(lang, "moderation.purge.invalidAmount"))] });
        }

        const channel = source.channel;
        if (type === "interaction") await source.deferReply({ ephemeral: true });

        let deleted;
        try {
            deleted = await channel.bulkDelete(amount, true); // true = skip pesan >14 hari otomatis
        } catch (err) {
            return reply(source, type, { embeds: [errorEmbed(source.client, t(lang, "moderation.purge.failed"))] });
        }

        const note = deleted.size < amount ? t(lang, "moderation.purge.doneNote") : "";
        return reply(source, type, {
            embeds: [successEmbed(source.client, t(lang, "moderation.purge.done", { count: deleted.size, note }))]
        });
    }
};
