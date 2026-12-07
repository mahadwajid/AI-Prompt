import express from "express";
import cors from "cors";
import "dotenv/config";
import { connectDB } from "./config/db.js";
import path from "path";
import fs from "fs";
import authRouter from "./routes/authRouter.js";
import invoiceRouter from "./routes/invoiceRouter.js";
import businessProfileRouter from "./routes/businessProfileRouter.js";
import aiInvoiceRouter from "./routes/aiInvoiceRouter.js";

const app = express();
const port = process.env.PORT || 4000;

// multer's diskStorage does not create the folder itself
fs.mkdirSync(path.join(process.cwd(), "uploads"), { recursive: true });

// MIDDLEAWARE
app.use(
  cors({
    origin: process.env.FRONTEND_URL || "http://localhost:5173",
    credentials: true,
  }),
);
app.use(express.json({ limit: "20mb" }));
app.use(express.urlencoded({ limit: "20mb", extended: true }));

// DB
connectDB();

// ROUTE
app.use("/uploads", express.static(path.join(process.cwd(), "uploads")));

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

app.listen(port, () => {
  console.log(`Server Started on http://localhost:${port}`);
});
