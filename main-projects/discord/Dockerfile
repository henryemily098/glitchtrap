FROM node:24-alpine

# fontconfig + ttf-dejavu: image alpine tidak punya font sama sekali, tanpa ini
# teks di welcome/goodbye card jadi kotak-kotak. @napi-rs/canvas sudah prebuilt,
# jadi tidak perlu compiler (python3/make/g++ hanya dulu untuk @discordjs/opus,
# yang tidak dipakai karena audio ditangani Lavalink).
RUN apk add --no-cache fontconfig ttf-dejavu

WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=dev

COPY . .

USER node
ENTRYPOINT ["node", "app.js"]
