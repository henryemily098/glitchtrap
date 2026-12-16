const { getArg, reply, errorEmbed, successEmbed } = require("../../utils/commandHelper");
const { resolveTargetMember, isModerator } = require("../../utils/moderationHelper");
const { getWarnings, removeWarning } = require("../../utils/warnings");
const { t } = require("../../utils/i18n");

module.exports = {
    data: {
        name: "unwarn",
        description: "Hapus 1 peringatan user berdasarkan nomor urut (lihat lewat /warnings)",
        featureFlag: "moderation_enabled",
        options: [
            { name: "user", description: "User yang peringatannya mau dihapus", type: 6, required: true },
            { name: "number", description: "Nomor urut peringatan (lihat lewat /warnings)", type: 4, required: true }
        ]
    },
    async run(source, args, type, lang) {
        const guild = source.guild;
        const invokerMember = source.member;

        if (!(await isModerator(invokerMember, guild))) {
            return reply(source, type, { embeds: [errorEmbed(source.client, t(lang, "common.noPermissionInvoker"))] });
        }

        const { userId, error } = await resolveTargetMember(source, args, type, lang);
        if (!userId) return reply(source, type, { embeds: [errorEmbed(source.client, error)] });

        const numberRaw = getArg(source, args, type, "number", 1);
        const index = Number(numberRaw) - 1;

        const current = await getWarnings(guild.id, userId);
        if (index < 0 || index >= current.length) {
            return reply(source, type, { embeds: [errorEmbed(source.client, t(lang, "moderation.unwarn.invalidNumber", { count: current.length }))] });
        }

        const removed = await removeWarning(guild.id, userId, index);
        return reply(source, type, {
            embeds: [successEmbed(source.client, t(lang, "moderation.unwarn.done", { reason: removed.reason }))]
        });
    }
};
