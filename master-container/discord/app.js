require("dotenv").config();
const {
    Bridge
} = require("discord-cross-hosting");

const PORT = process.env.MASTER_PORT || 4444;
const AUTH_TOKEN = process.env.AUTH_TOKEN;
if (!AUTH_TOKEN) {
    // Tanpa token acak, siapa pun yang bisa menjangkau port bridge bisa broadcastEval.
    throw new Error("AUTH_TOKEN wajib diisi di .env (samakan dengan milik worker)");
}
const TOKEN = process.env.TOKEN;

const server = new Bridge({
    authToken: AUTH_TOKEN,
    port: PORT,
    token: TOKEN,
    totalMachines: 1,
    totalShards: "auto",
    shardsPerCluster: 1
});

server.on("debug", console.log);
server.on("ready", (url) => {
    console.log("[SERVER] Bridge is ready:", url);
    setInterval(() => server.broadcastEval('this.guilds.cache.size').catch(console.log), 10000);
});
server.start();