import express from "express";
import cors from "cors";
import "dotenv/config";
import { connectDB } from "./config/db.js";
import authRouter from "./routes/authRouter.js";
import invoiceRouter from "./routes/invoiceRouter.js";
import businessProfileRouter from "./routes/businessProfileRouter.js";
import aiInvoiceRouter from "./routes/aiInvoiceRouter.js";

// The Express app, without app.listen(), so it can run both locally
// (server.js) and as a Vercel serverless function (api/index.js).
const app = express();

// Behind Vercel's proxy req.ip would otherwise be the proxy's address, which
// would make every user share one login rate-limit bucket.
app.set("trust proxy", 1);

// FRONTEND_URL may hold several origins separated by commas
const allowedOrigins = (process.env.FRONTEND_URL || "http://localhost:5173")
  .split(",")
  .map((o) => o.trim().replace(/\/+$/, ""))
  .filter(Boolean);

app.use(
  cors({
    origin: (origin, cb) => cb(null, !origin || allowedOrigins.includes(origin)),
    credentials: true,
  }),
);
app.use(express.json({ limit: "20mb" }));
app.use(express.urlencoded({ limit: "20mb", extended: true }));

// DB: connect on first use and reuse the connection (works for serverless
// cold starts as well as for the long-running local server)
app.use(async (req, res, next) => {
  try {
    await connectDB();
    next();
  } catch (err) {
    console.error("DB connection failed:", err.message);
    res.status(503).json({ success: false, message: "Database unavailable" });
  }
});

app.use("/api/auth", authRouter);
app.use("/api/invoices", invoiceRouter); // plural
app.use("/api/businessProfile", businessProfileRouter);
app.use("/api/ai", aiInvoiceRouter);

app.get("/", (req, res) => {
  res.send("API WORKING");
});

// error handler (e.g. multer: wrong file type / file too large)
app.use((err, req, res, next) => {
  if (res.headersSent) return next(err);
  const isUploadError =
    err?.name === "MulterError" || /image files/i.test(err?.message || "");
  return res.status(isUploadError ? 400 : 500).json({
    success: false,
    message: isUploadError ? err.message : "Server error",
  });
});

export default app;
