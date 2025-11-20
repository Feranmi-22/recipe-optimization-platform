FROM node:18-alpine AS server-build

WORKDIR /app/server

COPY server/package*.json ./
RUN npm ci --only=production

COPY server/ ./
COPY shared/ ../shared/

RUN npm run build

FROM node:18-alpine AS client-build

WORKDIR /app/client

COPY client/package*.json ./
RUN npm ci

COPY client/ ./
COPY shared/ ../shared/

RUN npm run build

FROM node:18-alpine

WORKDIR /app

RUN adduser -D appuser && \
    chown -R appuser:appuser /app

COPY --from=server-build --chown=appuser:appuser /app/server/dist ./server/dist
COPY --from=server-build --chown=appuser:appuser /app/server/node_modules ./server/node_modules
COPY --from=server-build --chown=appuser:appuser /app/server/package.json ./server/
COPY --from=server-build --chown=appuser:appuser /app/shared ./shared

COPY --from=client-build --chown=appuser:appuser /app/client/build ./client/build

COPY --chown=appuser:appuser run_tests.sh ./
RUN chmod +x run_tests.sh

USER appuser

EXPOSE 5000

ENTRYPOINT ["./run_tests.sh"]

CMD ["node", "server/dist/server.js"]
