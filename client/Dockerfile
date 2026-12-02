# ===== Giai đoạn 1: build client bằng Node =====
FROM node:24-alpine AS build
WORKDIR /app

# Chép 2 file khai báo thư viện trước, để Docker dùng lại lớp cài đặt khi chỉ sửa code
COPY package.json package-lock.json ./
RUN npm ci

COPY . .

# Địa chỉ API mà TRÌNH DUYỆT sẽ gọi. Vite ghi giá trị này vào file JS ngay lúc build,
# nên muốn đổi địa chỉ thì phải build lại image.
ARG VITE_API_URL=http://localhost:5000/api
ENV VITE_API_URL=$VITE_API_URL
RUN npm run build

# ===== Giai đoạn 2: nginx phục vụ thư mục dist =====
FROM nginx:stable-alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 80