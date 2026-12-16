const { reply, errorEmbed, successEmbed } = require("../../utils/commandHelper");
const { isModerator } = require("../../utils/moderationHelper");
const { addReward } = require("../../utils/leveling");
const { t } = require("../../utils/i18n");

module.exports = {
    data: {
        name: "level-rewards-add",
        description: "[Admin] Tambah role reward untuk level tertentu",
        featureFlag: "leveling_enabled",
        options: [
            { name: "level", description: "Level yang memicu reward ini", type: 4, required: true },
            { name: "role", description: "Role yang diberikan", type: 8, required: true }
        ]
    },
    async run(source, args, type, lang) {
        const guild = source.guild;
        const invokerMember = source.member;

        if (!(await isModerator(invokerMember, guild))) {
            return reply(source, type, { embeds: [errorEmbed(source.client, t(lang, "common.noPermissionInvoker"))] });
        }

        let level, roleId;
        if (type === "interaction") {
            level = source.options.getInteger("level");
            roleId = source.options.getRole("role")?.id;
        } else {
            level = Number(args[0]);
            roleId = args[1]?.replace(/[<@&>]/g, "");
        }

        if (!Number.isInteger(level) || level < 1) {
            return reply(source, type, { embeds: [errorEmbed(source.client, t(lang, "leveling.rewards.invalidLevel"))] });
        }
        if (!roleId) {
            return reply(source, type, { embeds: [errorEmbed(source.client, t(lang, "common.mentionUser"))] });
        }

        try {
            await addReward(guild.id, level, roleId);
        } catch (error) {
            if (error.message.includes("(409)")) {
                return reply(source, type, { embeds: [errorEmbed(source.client, t(lang, "leveling.rewards.alreadyExists", { level }))] });
            }
            return reply(source, type, { embeds: [errorEmbed(source.client, t(lang, "leveling.backendError"))] });
        }

        return reply(source, type, {
            embeds: [successEmbed(source.client, t(lang, "leveling.rewards.added", { level, roleId }))]
        });
    }
};
