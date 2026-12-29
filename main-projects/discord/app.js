require("dotenv").config();
const {
    Client
} = require("discord-cross-hosting");
const {
    ClusterManager
} = require("discord-hybrid-sharding");

const HOST = process.env.MASTER_HOST || "localhost";
const PORT = process.env.MASTER_PORT || 4444;

const AUTH_TOKEN = process.env.AUTH_TOKEN;
const TOKEN = process.env.TOKEN;
if (!AUTH_TOKEN) throw new Error("AUTH_TOKEN wajib diisi di .env (samakan dengan bridge/master)");

const machine = new Client({
    agent: "bot",
    authToken: AUTH_TOKEN,
    host: HOST,
    port: PORT,
    rollingRestarts: true
});
machine.on("debug", (msg) => console.log(`[SERVER] ${msg}`));
machine.connect();

const manager = new ClusterManager('./src/bot.js', {
    token: TOKEN,
    totalClusters: "auto",
    totalShards: "auto"
});
manager.on("clusterCreate", (cluster) => console.log("[SERVER] Membuat cluster baru:", cluster.id));
manager.on("debug", (msg) => console.log(`[SERVER] ${msg}`));

machine.listen(manager);
machine
.requestShardData()
.then((e) => {
    if(!e || !e.shardList) return;
    console.log('[SERVER] Menerima shard list dari Bridge:', e);

    manager.totalShards = e.totalShards;
    manager.totalClusters = e.shardList.length;
    manager.shardList = e.shardList;
    manager.clusterList = e.clusterList;
    manager.spawn({ timeout: -1 });
})
.catch((err) => console.log('[SERVER] requestShardData error:', err));