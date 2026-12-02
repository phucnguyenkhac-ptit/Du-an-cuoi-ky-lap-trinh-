FROM node:24-alpine
WORKDIR /app

# Cài gói trước để Docker dùng lại lớp này khi chỉ sửa code
COPY package*.json ./
RUN npm ci --omit=dev

COPY src ./src

ENV NODE_ENV=production
EXPOSE 5000
CMD ["node", "src/server.js"]