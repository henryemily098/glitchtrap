const { getArg, reply, errorEmbed, successEmbed } = require("../../utils/commandHelper");
const { executeMusicAction, checkMusicAccess, AUDIO_FILTERS } = require("../../utils/musicActions");
const { t } = require("../../utils/i18n");

const FILTER_CHOICES = [
    { name: "Normal (Reset)", value: "normal" },
    { name: "Bass Boost", value: "bassboost" },
    { name: "Nightcore", value: "nightcore" },
    { name: "Vaporwave", value: "vaporwave" },
    { name: "8D Audio", value: "8d" },
    { name: "Karaoke", value: "karaoke" },
    { name: "Pop", value: "pop" },
    { name: "Rock", value: "rock" },
    { name: "Electronic", value: "electronic" },
    { name: "Soft", value: "soft" }
];

module.exports = {
    data: {
        name: "filter",
        description: "Change audio effect preset (Bass Boost, Nightcore, 8D, Karaoke, etc.)",
        featureFlag: "music_enabled",
        options: [
            {
                name: "preset",
                description: "Select an audio filter preset",
                type: 3,
                required: true,
                choices: FILTER_CHOICES
            }
        ]
    },
    async run(source, args, type, lang) {
        const denied = await checkMusicAccess(source.client, source.member, source.guild);
        if (denied) {
            return reply(source, type, { embeds: [errorEmbed(source.client, t(lang, denied))] });
        }

        const preset = (getArg(source, args, type, "preset", 0) || "normal").toLowerCase();
        if (!AUDIO_FILTERS.includes(preset)) {
            return reply(source, type, { embeds: [errorEmbed(source.client, t(lang, "music.filter.invalidPreset"))] });
        }

        const guildId = source.guildId ?? source.guild?.id;
        const result = await executeMusicAction(source.client, guildId, "SET_FILTER", { filter: preset });

        if (!result.ok) {
            return reply(source, type, { embeds: [errorEmbed(source.client, t(lang, "music.noActivePlayer"))] });
        }

        const label = FILTER_CHOICES.find((c) => c.value === preset)?.name ?? preset;
        const msgKey = preset === "normal" ? "music.filter.reset" : "music.filter.set";
        return reply(source, type, { embeds: [successEmbed(source.client, t(lang, msgKey, { preset: label }))] });
    }
};
