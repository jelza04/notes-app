# ---- Notes app image ----
# 1. Start from a small official Node.js image (Alpine Linux)
FROM node:22-alpine

# 2. Settings available inside the container
ENV NODE_ENV=production \
    PORT=3000

# 3. All following commands run in /app
WORKDIR /app

# 4. Copy only the dependency files first. Docker caches this layer, so
#    `npm ci` re-runs only when package.json / package-lock.json change.
COPY package.json package-lock.json ./
RUN npm ci --omit=dev

# 5. Copy the application source
COPY src ./src

# 6. Don't run as root: use the "node" user that the image provides
USER node

# 7. Document the port and define how the container starts
EXPOSE 3000
HEALTHCHECK --interval=15s --timeout=3s --start-period=10s \
  CMD wget -qO- http://localhost:3000/health || exit 1
CMD ["node", "src/server.js"]
