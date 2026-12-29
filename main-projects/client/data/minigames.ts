import iconCircusBaby from "@/assets/minigames/question-is-babys-eye-color-in-her-minigame-plot-relevant-v0-zw2rfmg7l0gy.png";
import bannerCircusBaby from "@/assets/minigames/3053959839_preview_20231019114033_1.jpg";

import iconRockScissorsPaper from "@/assets/minigames/fnaf-world-fnaf-ezgif.com-crop.gif";
import bannerRockScissorsPaper from "@/assets/minigames/rock-paper-scissors.jpg";

export const minigameList = [
    {
        id: "circus-baby-arcade",
        name: "FNaF SL: Circus Baby Minigame",
        type: "web" as const,
        description: "Guide Circus Baby to distribute cupcakes to the children and collect the ice cream before the shift matrix collapse.",
        icon: iconCircusBaby.src,
        banner: bannerCircusBaby.src,
        enabled: true
    },
    {
        id: "rock-paper-scissors",
        name: "Rock-Scissors-Paper",
        type: "discord" as const,
        description: "Play rock-paper-scissors with your friends on Discord.",
        icon: iconRockScissorsPaper.src,
        banner: bannerRockScissorsPaper.src,
        enabled: true
    }
];