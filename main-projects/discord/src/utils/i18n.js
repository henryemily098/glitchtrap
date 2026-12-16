const en = require("../locales/en");
const id = require("../locales/id");
const { getGuildConfig } = require("./guildConfig");

const locales = { en, id };
const DEFAULT_LANG = "en"; // konsisten sama default `language` di ConfigurationService.java

/**
 * Resolve bahasa aktif guild dari config yang sama (Redis, di-cache dari
 * dashboard) yang dipakai buat feature-flag - jadi nggak nambah request baru,
 * cukup baca field `language` dari object yang sudah di-fetch.
 */
async function getGuildLanguage(guildId) {
    if (!guildId) return DEFAULT_LANG;
    const settings = await getGuildConfig(guildId);
    const lang = settings?.language;
    return locales[lang] ? lang : DEFAULT_LANG;
}

/**
 * Substitusi placeholder {kata} di sebuah string pakai `vars` - dipisah dari
 * t() supaya bisa dipakai juga buat template yang BUKAN dari file locale,
 * misal custom message yang diketik user sendiri di dashboard (level-up
 * message, dll) - placeholder syntax-nya sama persis ({user}, {level}, dst).
 */
function renderTemplate(template, vars = {}) {
    return template.replace(/\{(\w+)\}/g, (match, name) => (vars[name] !== undefined ? String(vars[name]) : match));
}

/**
 * t("id", "music.play.addedTrack", { title: "Judul Lagu" })
 * -> "✅ Menambahkan **Judul Lagu** ke antrean."
 *
 * Fallback ke English kalau key nggak ada di bahasa yang diminta (jaga-jaga
 * kalau ada key baru yang belum sempat diterjemahkan ke id.js/en.js),
 * fallback lagi ke key mentah kalau bener-bener nggak ketemu di dua-duanya -
 * supaya command tetap jalan (nggak nge-crash cuma gara-gara typo key).
 */
function t(lang, key, vars = {}) {
    const template = locales[lang]?.[key] ?? locales[DEFAULT_LANG]?.[key] ?? key;
    return renderTemplate(template, vars);
}

module.exports = { t, renderTemplate, getGuildLanguage };
