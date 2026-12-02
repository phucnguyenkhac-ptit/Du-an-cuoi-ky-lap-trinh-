import express from "express"
import cors from "cors"
import menuItemRoutes from "./routes/menuItemRoutes.js"
import orderRoutes from "./routes/orderRoutes.js" 
import { notFound, errorHandler } from "./middleware/errorHandler.js"

const app = express()

app.use(cors({ origin: process.env.CLIENT_URL || "http://localhost:5173" }))
app.use(express.json())

app.get("/api/health", (req, res) => res.json({ status: "ok" }))
app.use("/api", menuItemRoutes)
app.use("/api", orderRoutes)   

app.use(notFound)       // sau tất cả route
app.use(errorHandler)   // luôn đặt cuối cùng

export default app
