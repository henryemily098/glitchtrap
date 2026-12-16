FROM node:20-alpine

# @discordjs/opus itu native addon (perlu compile C++) - tanpa ini, npm ci
# bakal gagal di step build native module-nya.
# fontconfig + ttf-dejavu: base image alpine TIDAK bawa font apa pun secara
# default - tanpa ini, teks "Main Text"/"Subtext" di Welcome/Goodbye card
# (di-render lewat @napi-rs/canvas, lihat discord/src/utils/welcomeCard.js)
# bakal kosong/kotak-kotak (tofu) karena Skia nggak nemu font apa pun buat
# dipakai. @napi-rs/canvas sendiri sudah prebuilt (musl binary), JADI TIDAK
# BUTUH cairo/pango/dll seperti node-canvas - cuma butuh font system biasa.
RUN apk add --no-cache python3 make g++ fontconfig ttf-dejavu

WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=dev

COPY . .

ENTRYPOINT ["node", "app.js"]
