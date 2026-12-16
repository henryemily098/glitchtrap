FROM node:20-alpine

WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=dev

COPY . .

# Bridge (master) dengar di sini - lihat MASTER_PORT di .env
EXPOSE 4444

ENTRYPOINT ["node", "app.js"]
