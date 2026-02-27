import express from "express";
import { createServer as createViteServer } from "vite";
import mongoose from "mongoose";
import cookieParser from "cookie-parser";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import path from "path";
import { fileURLToPath } from "url";
import dotenv from "dotenv";
import authRoutes from "./server/routes/auth.js";
import bookRoutes from "./server/routes/books.js";
import geminiRoutes from "./server/routes/gemini.js";
import orderRoutes from "./server/routes/orders.js";
import reviewRoutes from "./server/routes/reviews.js";
import dashboardRoutes from "./server/routes/dashboard.js";
import subscriptionRoutes from "./server/routes/subscriptions.js";
import uploadRoutes from "./server/routes/upload.js";
import profileRoutes from "./server/routes/profile.js";
import passwordResetRoutes from "./server/routes/passwordReset.js";

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  const PORT = process.env.PORT || 3000;

  // Middleware
  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));
  app.use(cookieParser());
  app.use(cors({
    origin: true,
    credentials: true
  }));
  app.use(helmet({
    contentSecurityPolicy: false,
  }));
  app.use(morgan("dev"));

  // Static folder for PDFs
  app.use("/uploads", express.static(path.join(__dirname, "uploads")));

  // MongoDB Connection
  const MONGODB_URI = process.env.MONGODB_URI;
  if (!MONGODB_URI) {
    console.error("MONGODB_URI not found in environment variables. Server cannot start without a database.");
    process.exit(1);
  }

  try {
    await mongoose.connect(MONGODB_URI);
    console.log("Connected to MongoDB");
  } catch (err) {
    if (err.name === 'MongooseServerSelectionError') {
      console.error("\nMONGODB CONNECTION ERROR: IP NOT WHITELISTED");
      console.error("Your MongoDB Atlas cluster is rejecting the connection from this environment.");
      console.error("FIX: Go to MongoDB Atlas -> Network Access -> Add IP Address -> Allow Access From Anywhere (0.0.0.0/0)\n");
    } else {
      console.error("MongoDB connection error:", err);
    }
    process.exit(1);
  }

  // API Routes
  app.use("/api/auth", authRoutes);
  app.use("/api/books", bookRoutes);
  app.use("/api/gemini", geminiRoutes);
  app.use("/api/orders", orderRoutes);
  app.use("/api/reviews", reviewRoutes);
  app.use("/api/dashboard", dashboardRoutes);
  app.use("/api/subscriptions", subscriptionRoutes);
  app.use("/api/upload", uploadRoutes);
  app.use("/api/profile", profileRoutes);
  app.use("/api/password", passwordResetRoutes);

  app.get("/api/health", (req, res) => {
    res.json({ status: "ok", message: "StoryVerse API is running" });
  });

  // Global Error Handler
  app.use((err, req, res, next) => {
    console.error("Unhandled Error:", err);
    res.status(500).json({
      message: err.message || "Internal Server Error",
      stack: process.env.NODE_ENV === "production" ? null : err.stack
    });
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.join(__dirname, "dist")));
    app.get("*", (req, res) => {
      res.sendFile(path.join(__dirname, "dist", "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
