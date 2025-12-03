FROM node:18-alpine

WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci --production

COPY . .

RUN mkdir -p /app/backups

ENV NODE_ENV=production

CMD ["node", "main.js"]

