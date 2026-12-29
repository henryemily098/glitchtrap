// Cegah SSRF: URL dari user tidak boleh mengarah ke jaringan internal.
const dns = require("dns").promises;
const net = require("net");

const blocked = new net.BlockList();
for (const [address, prefix] of [
    ["0.0.0.0", 8], ["10.0.0.0", 8], ["100.64.0.0", 10], ["127.0.0.0", 8], ["169.254.0.0", 16],
    ["172.16.0.0", 12], ["192.0.0.0", 24], ["192.168.0.0", 16], ["198.18.0.0", 15], ["224.0.0.0", 3]
]) blocked.addSubnet(address, prefix, "ipv4");
for (const [address, prefix] of [
    ["::", 128], ["::1", 128], ["fc00::", 7], ["fe80::", 10], ["ff00::", 8], ["64:ff9b::", 96]
]) blocked.addSubnet(address, prefix, "ipv6");

function isBlockedAddress(address) {
    return blocked.check(address, net.isIPv6(address) ? "ipv6" : "ipv4");
}

async function isPublicHttpUrl(raw) {
    let url;
    try {
        url = new URL(raw);
    } catch {
        return false;
    }
    if (url.protocol !== "http:" && url.protocol !== "https:") return false;

    const host = url.hostname.replace(/^\[|\]$/g, "").replace(/\.$/, "").toLowerCase();
    if (net.isIP(host)) return !isBlockedAddress(host);
    // Nama tanpa titik = nama service Docker (redis, object-storage, dst).
    if (!host.includes(".") || host === "localhost" || /\.(local|internal|localhost)$/.test(host)) return false;

    try {
        const addresses = await dns.lookup(host, { all: true });
        return addresses.length > 0 && addresses.every((a) => !isBlockedAddress(a.address));
    } catch {
        return false;
    }
}

module.exports = { isPublicHttpUrl };
