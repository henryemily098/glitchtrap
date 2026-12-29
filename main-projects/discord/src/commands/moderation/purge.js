const { PermissionFlagsBits } = require("discord.js");
const { getArg, reply, errorEmbed, successEmbed, defer } = require("../../utils/commandHelper");
const { isServerStaff } = require("../../utils/moderationHelper");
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

        // Hanya Manage Server / Administrator / moderator role.
        if (!(await isServerStaff(invokerMember, guild))) {
            return reply(source, type, { embeds: [errorEmbed(source.client, t(lang, "common.noPermissionInvoker"))] });
        }
        if (!source.channel.permissionsFor(botMember)?.has(PermissionFlagsBits.ManageMessages)) {
            return reply(source, type, { embeds: [errorEmbed(source.client, t(lang, "moderation.purge.noPermissionBot"))] });
        }

        const amountRaw = getArg(source, args, type, "amount", 0);
        const amount = Number(amountRaw);
        if (!Number.isInteger(amount) || amount < 1 || amount > 100) {
            return reply(source, type, { embeds: [errorEmbed(source.client, t(lang, "moderation.purge.invalidAmount"))] });
        }

        const channel = source.channel;
        await defer(source, type, { ephemeral: true });

        let deleted;
        try {
            // Prefix command: hapus pesan perintahnya dulu supaya tidak ikut terhitung.
            if (type !== "interaction") await source.delete().catch(() => {});
            deleted = await channel.bulkDelete(amount, true); // true = skip pesan >14 hari otomatis
        } catch (err) {
            return reply(source, type, { embeds: [errorEmbed(source.client, t(lang, "moderation.purge.failed"))] });
        }

        const note = deleted.size < amount ? t(lang, "moderation.purge.doneNote") : "";
        const payload = { embeds: [successEmbed(source.client, t(lang, "moderation.purge.done", { count: deleted.size, note }))] };
        if (type === "interaction") return reply(source, type, payload);
        // Pesan asal sudah terhapus, jadi tidak bisa di-reply.
        const notice = await channel.send(payload).catch(() => null);
        if (notice) setTimeout(() => notice.delete().catch(() => {}), 5_000);
        return notice;
    }
};
