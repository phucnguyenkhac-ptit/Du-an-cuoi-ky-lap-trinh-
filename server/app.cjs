const express = require("express");
const mongoose = require("mongoose");
const path = require("node:path");
const argon2 = require("argon2");
const User = require("./models/User.cjs");
const { createPasswordResetRouter, AuthRateLimit } = require("./auth/passwordReset.cjs");
const { createMenuRouter } = require("./src/routes/menuItemRoutes.js");
const { default: orderRouter } = require("./src/routes/orderRoutes.js");
const { Order } = require("./src/models/Order.js");
const { startRequestMail } = require("./reservations/requestMail.cjs");
const { initializeReservations } = require("./reservations/initialize.cjs");
const session = require("express-session");
const managerReservations = require("./routes/managerReservations.cjs");
const { createReservationRouter } = require("./routes/reservations.cjs");
const { createContactRouter } = require("./routes/contact.cjs");
const { MongoStore } = require("connect-mongo");

const fs = require("node:fs");
const envPath = path.join(__dirname, ".env");

if (fs.existsSync(envPath)) {
  process.loadEnvFile(envPath);
}

const app = express();
if (process.env.RENDER === "true") app.set("trust proxy", 1);
const port = Number(process.env.PORT || 3000);
const host = process.env.RENDER === "true" ? "0.0.0.0" : "127.0.0.1";
const mongoUri = process.env.MONGODB_URI;
app.use(session({
  name: "vi_que.sid",
  secret: process.env.SESSION_SECRET,
  resave: false,
  saveUninitialized: false,
  store: MongoStore.create({
    mongoUrl: mongoUri,
    collectionName: "sessions"
  }),
  cookie: {
    httpOnly: true,
    sameSite: "lax",
    maxAge: 8 * 60 * 60 * 1000
  }
}));

app.get("/api/health", (req, res) => {
  const connected = mongoose.connection.readyState === 1;

  res.status(connected ? 200 : 503).json({
    api: "Vị Quê",
    mongodb: connected ? "Đã kết nối" : "Chưa kết nối"
  });
});
app.use("/api/auth", createPasswordResetRouter());
app.use("/api/contact", createContactRouter());
app.use("/api/reservations", createReservationRouter());
app.use("/api/manager/reservations", requireAdmin, managerReservations);

app.post("/api/auth/register", express.json(), async (req, res) => {
  const { name, email, password } = req.body ?? {};

  if (typeof name !== "string" || !name.trim() || name.trim().length > 100) {
    return res.status(400).json({ message: "Tên phải có từ 1 đến 100 ký tự." });
  }

  if (typeof email !== "string" || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
    return res.status(400).json({ message: "Email không hợp lệ." });
  }

  if (typeof password !== "string" || password.length < 15 || password.length > 128) {
    return res.status(400).json({ message: "Mật khẩu phải có từ 15 đến 128 ký tự." });
  }

  try {
    const passwordHash = await argon2.hash(password);
    const user = await User.create({
      name: name.trim(),
      email: email.trim().toLowerCase(),
      passwordHash,
      role: "customer"
    });

    return res.status(201).json({
      message: "Đăng ký thành công.",
      user: { id: user.id, name: user.name, email: user.email, role: user.role }
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({ message: "Email đã được đăng ký." });
    }

    console.error("Lỗi đăng ký:", error.message);
    return res.status(500).json({ message: "Không thể đăng ký tài khoản lúc này." });
  }
});
app.post("/api/auth/login", express.json(), async (req, res) => {
  const { email, password } = req.body ?? {};

  if (typeof email !== "string" || !email.trim() ||
      typeof password !== "string" || !password || password.length > 128) {
    return res.status(400).json({ message: "Vui lòng kiểm tra email và mật khẩu." });
  }

  try {
    const user = await User.findOne({
      email: email.trim().toLowerCase()
    }).select("+passwordHash +authVersion");

    if (!user || !(await argon2.verify(user.passwordHash, password))) {
      return res.status(401).json({ message: "Email hoặc mật khẩu không đúng." });
    }

    req.session.regenerate((error) => {
      if (error) {
        return res.status(500).json({ message: "Không thể tạo phiên đăng nhập." });
      }

      req.session.userId = user.id;
      req.session.authVersion = user.authVersion ?? 0;

      req.session.save((error) => {
        if (error) {
          return res.status(500).json({ message: "Không thể lưu phiên đăng nhập." });
        }

        return res.status(200).json({
          message: "Đăng nhập thành công.",
          user: { id: user.id, name: user.name, email: user.email, role: user.role }
        });
      });
    });
  } catch (error) {
    console.error("Lỗi đăng nhập:", error.message);
    return res.status(500).json({ message: "Không thể đăng nhập lúc này." });
  }
});
app.get("/api/auth/me", async (req, res) => {
  res.set("Cache-Control", "no-store");

  if (!req.session.userId) {
    return res.status(401).json({ message: "Bạn chưa đăng nhập." });
  }

  try {
    const user = await User.findById(req.session.userId).select("name email role +authVersion");

    if (!user) {
      return res.status(401).json({ message: "Tài khoản không còn tồn tại." });
    }

    if ((req.session.authVersion ?? 0) !== (user.authVersion ?? 0)) {
      return res.status(401).json({ message: "Phiên đăng nhập đã hết hiệu lực. Vui lòng đăng nhập lại." });
    }

    return res.json({
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role
      }
    });
  } catch (error) {
    console.error("Lỗi kiểm tra phiên đăng nhập:", error.message);
    return res.status(500).json({ message: "Không thể kiểm tra phiên đăng nhập." });
  }
});
app.post("/api/auth/logout", (req, res) => {
  req.session.destroy((error) => {
    if (error) {
      console.error("Lỗi đăng xuất:", error.message);
      return res.status(500).json({ message: "Không thể đăng xuất lúc này." });
    }

    res.clearCookie("vi_que.sid", { path: "/" });
    return res.json({ message: "Đã đăng xuất." });
  });
});

app.use("/api", createMenuRouter(requireAdmin));
app.use("/api", orderRouter);

app.get("/admin", requireAdmin, (req, res) => {
  res.sendFile(path.join(__dirname, "views", "admin.html"));
});

const menuDist = path.join(__dirname, "..", "menu-client", "dist");
app.get("/menu.html", (req, res) => res.redirect("/thuc-don"));
app.use("/menu-app", express.static(menuDist, { index: false }));
function sendMenuPage(req, res) {
  res.sendFile(path.join(menuDist, "index.html"));
}
app.get(["/thuc-don", "/thuc-don/:id", "/gio-hang", "/lich-su"], sendMenuPage);
app.get(["/quan-ly/thuc-don", "/quan-ly/pickup"], requireAdmin, sendMenuPage);

app.use(express.static(path.join(__dirname, "..", "client")));
async function start() {
  await mongoose.connect(mongoUri, { serverSelectionTimeoutMS: 5000 });
  await User.init();
  await Order.init();
  await AuthRateLimit.init();
  const tables = await initializeReservations();
  console.log("Đã kết nối MongoDB.");
  console.log(`Đã sẵn sàng ${tables.total} bàn: 16 bàn 4 khách, 8 bàn 6 khách, 8 bàn 8 khách.`);

  app.listen(port, host, () => {
    startRequestMail();
    console.log(`API đang chạy tại ${host}:${port}`);
  });
}

start().catch((error) => {
  console.error("Không thể khởi động API:", error.message);
  process.exit(1);
});

async function requireAdmin(req, res, next) {
  res.set("Cache-Control", "no-store");

  if (!req.session.userId) {
    return res.status(401).json({ message: "Bạn cần đăng nhập." });
  }

  try {
    const user = await User.findById(req.session.userId).select("role +authVersion");

    if (!user) {
      return res.status(401).json({ message: "Tài khoản không còn tồn tại." });
    }

    if ((req.session.authVersion ?? 0) !== (user.authVersion ?? 0)) {
      return res.status(401).json({ message: "Phiên đăng nhập đã hết hiệu lực. Vui lòng đăng nhập lại." });
    }

    if (user.role !== "admin") {
      return res.status(403).json({ message: "Chỉ tài khoản quản lý được truy cập." });
    }
  } catch (error) {
    console.error("Lỗi kiểm tra quyền quản lý:", error.message);
    return res.status(500).json({ message: "Không thể kiểm tra quyền lúc này." });
  }

  next();
}

app.get("/api/admin/health", requireAdmin, (req, res) => {
  res.json({ message: "Bạn có quyền truy cập khu vực quản lý." });
});



