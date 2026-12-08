FROM node:22-bookworm-slim

WORKDIR /app

COPY package.json ./
RUN npm install --omit=dev && npx playwright install --with-deps chromium

COPY browser-server.mjs ./

ENV PORT=10000
EXPOSE 10000

CMD ["node", "browser-server.mjs"]
