const { reply, errorEmbed, successEmbed } = require("../../utils/commandHelper");
const { isServerStaff } = require("../../utils/moderationHelper");
const { removeReward } = require("../../utils/leveling");
const { t } = require("../../utils/i18n");

module.exports = {
    data: {
        name: "level-rewards-remove",
        description: "[Admin] Hapus role reward untuk level tertentu",
        featureFlag: "leveling_enabled",
        options: [
            { name: "level", description: "Level yang reward-nya mau dihapus", type: 4, required: true }
        ]
    },
    async run(source, args, type, lang) {
        const guild = source.guild;
        const invokerMember = source.member;

        if (!(await isServerStaff(invokerMember, guild))) {
            return reply(source, type, { embeds: [errorEmbed(source.client, t(lang, "common.noPermissionInvoker"))] });
        }

        const level = type === "interaction" ? source.options.getInteger("level") : Number(args[0]);
        if (!Number.isInteger(level) || level < 1) {
            return reply(source, type, { embeds: [errorEmbed(source.client, t(lang, "leveling.rewards.invalidLevel"))] });
        }

        try {
            await removeReward(guild.id, level);
        } catch (error) {
            if (error.message.includes("(404)")) {
                return reply(source, type, { embeds: [errorEmbed(source.client, t(lang, "leveling.rewards.notFound"))] });
            }
            return reply(source, type, { embeds: [errorEmbed(source.client, t(lang, "leveling.backendError"))] });
        }

        return reply(source, type, {
            embeds: [successEmbed(source.client, t(lang, "leveling.rewards.removed", { level }))]
        });
    }
};
