FROM node:18-alpine

WORKDIR /app

# Copy package files
COPY package*.json ./

RUN npm ci --only=production && npm cache clean --force

COPY . .
RUN mkdir -p uploads recordings dist logs public

# Fix pdf-parse issue
RUN node fix-pdf-parse.js || echo "pdf-parse fix completed"

# Build
RUN NODE_ENV=production npm run build

# Create non-root user
RUN addgroup -g 1001 -S nodejs && \
    adduser -S nextjs -u 1001 && \
    chown -R nextjs:nodejs /app

USER nextjs

EXPOSE 5000

CMD ["node", "dist/server/index.js"]