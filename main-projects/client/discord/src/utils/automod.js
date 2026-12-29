// Penegakan pengaturan Auto-Moderation dari dashboard.
const { EmbedBuilder } = require("discord.js");
const { isFeatureEnabled, getModerationSettings, getBadwords } = require("./guildConfig");
const { isModerator, sendModLog } = require("./moderationHelper");
const { t, getGuildLanguage } = require("./i18n");

const SPAM_WINDOW_MS = 5_000;
const SPAM_LIMIT = 5; // lebih dari 5 pesan dalam 5 detik = spam
const CAPS_MIN_LETTERS = 10; // pesan pendek ("OK", "LOL") tidak dihitung
const NOTICE_TTL_MS = 5_000;

const LINK_PATTERN = /(?:https?:\/\/|www\.)\S+|(?:discord(?:app)?\.com\/invite|discord\.gg|discord\.me|dsc\.gg)\/[\w-]+/i;

const spamTracker = new Map(); // "guild:user" -> [timestamp]
const lastNotice = new Map(); // "guild:user" -> timestamp

function normalize(text) {
    return String(text).normalize("NFKC").toLowerCase().replace(/[\u200B-\u200F\u2060\uFEFF]/g, "");
}

/** Cocok per kata utuh, supaya kata terlarang pendek tidak kena di tengah kata lain. */
function containsBadword(content, words) {
    const haystack = normalize(content);
    return words.some((word) => {
        const needle = normalize(word).trim();
        if (!needle) return false;
        const escaped = needle.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        return new RegExp(`(?<![\\p{L}\\p{N}])${escaped}(?![\\p{L}\\p{N}])`, "u").test(haystack);
    });
}

function containsLink(content) {
    return LINK_PATTERN.test(content);
}

function capsPercentage(content) {
    const text = String(content).replace(/<a?:\w+:\d+>|<[@#][!&]?\d+>|https?:\/\/\S+/g, "");
    const letters = [...text].filter((c) => c.toLowerCase() !== c.toUpperCase());
    if (letters.length < CAPS_MIN_LETTERS) return 0;
    const upper = letters.filter((c) => c === c.toUpperCase()).length;
    return (upper / letters.length) * 100;
}

function isSpam(key, now = Date.now()) {
    const recent = (spamTracker.get(key) || []).filter((time) => now - time < SPAM_WINDOW_MS);
    recent.push(now);
    spamTracker.set(key, recent);
    return recent.length > SPAM_LIMIT;
}

setInterval(() => {
    const now = Date.now();
    for (const [key, times] of spamTracker) {
        if (now - times[times.length - 1] >= SPAM_WINDOW_MS) spamTracker.delete(key);
    }
    for (const [key, time] of lastNotice) {
        if (now - time >= NOTICE_TTL_MS) lastNotice.delete(key);
    }
}, 60_000).unref();

function isImmune(message, settings) {
    const channels = Array.isArray(settings.protected_channels) ? settings.protected_channels : [];
    if (channels.includes(message.channelId) || channels.includes(message.channel?.parentId)) return true;
    const roles = Array.isArray(settings.protected_roles) ? settings.protected_roles : [];
    return message.member.roles.cache.some((role) => roles.includes(role.id));
}

/**
 * @returns {Promise<boolean>} true kalau pesan dihapus (jangan diproses lagi).
 */
async function runAutoMod(client, message, { isEdit = false, allowLinks = false } = {}) {
    if (!message.guild || message.author?.bot || !message.member) return false;

    const guildId = message.guildId;
    if (!(await isFeatureEnabled(guildId, "moderation_enabled"))) return false;

    const settings = await getModerationSettings(guildId);
    const { profanity_filter, anti_links, anti_spam, caps_filter } = settings || {};
    if (!profanity_filter && !anti_links && !anti_spam && !caps_filter) return false;
    if (isImmune(message, settings) || (await isModerator(message.member, message.guild))) return false;

    const content = message.content || "";
    const key = `${guildId}:${message.author.id}`;
    let violation = null;

    if (anti_spam && !isEdit && isSpam(key)) violation = "spam";
    else if (profanity_filter && containsBadword(content, await getBadwords(guildId))) violation = "profanity";
    else if (anti_links && !allowLinks && containsLink(content)) violation = "links";
    else if (caps_filter && capsPercentage(content) > Number(settings.max_caps_percentage ?? 100)) violation = "caps";

    if (!violation || !message.deletable) return false;

    try {
        await message.delete();
    } catch (error) {
        console.log(`[AUTOMOD] Gagal hapus pesan di guild ${guildId}:`, error.message);
        return false;
    }

    const lang = await getGuildLanguage(guildId);
    const now = Date.now();
    if (now - (lastNotice.get(key) || 0) >= NOTICE_TTL_MS) {
        lastNotice.set(key, now);
        message.channel
            .send({ content: `<@${message.author.id}> ${t(lang, `moderation.automod.${violation}`)}`, allowedMentions: { users: [message.author.id] } })
            .then((notice) => setTimeout(() => notice.delete().catch(() => {}), NOTICE_TTL_MS))
            .catch(() => {});

        const logEmbed = new EmbedBuilder()
            .setColor("#e74c3c")
            .setTitle(t(lang, "moderation.automod.logTitle"))
            .addFields(
                { name: t(lang, "moderation.field.target"), value: `<@${message.author.id}> (${message.author.id})` },
                { name: t(lang, "moderation.field.reason"), value: t(lang, `moderation.automod.${violation}`) },
                { name: "Channel", value: `<#${message.channelId}>` }
            )
            .setTimestamp();
        sendModLog(client, guildId, logEmbed);
    }
    return true;
}

module.exports = { runAutoMod, containsBadword, containsLink, capsPercentage };
