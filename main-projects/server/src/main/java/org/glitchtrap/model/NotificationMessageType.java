package org.glitchtrap.model;

/**
 * PLAIN = pesan biasa (field `content` doang, default & perilaku lama).
 * EMBED = pesan dibungkus embed custom - link ({link}, {channel.url}) di
 * dalam template dibungkus <...> saat dikirim, biar Discord nggak nge-render
 * auto-embed link tambahan yang numpuk di bawah embed custom-nya.
 */
public enum NotificationMessageType {
    PLAIN,
    EMBED
}
