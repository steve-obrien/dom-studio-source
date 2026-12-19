FROM node:24.22.2-alpine3.24

RUN install -d -o node -g node /app
WORKDIR /app
ENV ELECTRON_SKIP_BINARY_DOWNLOAD=1

COPY --chown=node:node package.json package-lock.json ./
USER node
RUN npm ci

COPY --chown=node:node . .
RUN npm run build

ENV NODE_ENV=production HOST=0.0.0.0
CMD ["node", "server.js"]
