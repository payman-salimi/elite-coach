# Build from the repo root, so the plugin's skills can be bundled:
#   docker build -f server/Dockerfile -t elite-coach-mcp .
FROM node:22-slim AS build
WORKDIR /app
COPY plugins/coach-elite/skills plugins/coach-elite/skills
COPY plugins/coach-elite/references plugins/coach-elite/references
COPY plugins/coach-elite/agents plugins/coach-elite/agents
COPY server/package.json server/package-lock.json server/.npmrc server/
RUN cd server && npm ci
COPY server/tsconfig.json server/
COPY server/src server/src
COPY server/scripts server/scripts
RUN cd server && npm run build && npm prune --omit=dev

FROM node:22-slim
ENV NODE_ENV=production
WORKDIR /app
COPY --from=build /app/server/package.json ./
COPY --from=build /app/server/node_modules ./node_modules
COPY --from=build /app/server/dist ./dist
COPY --from=build /app/server/guides.json ./guides.json
USER node
EXPOSE 8080
CMD ["node", "dist/index.js"]
