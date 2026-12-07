import express from "express";
import { register, login, me } from "../controllers/authController.js";
import { requireAuth } from "../middleware/requireAuth.js";
import { rateLimit } from "../middleware/rateLimit.js";

const authRouter = express.Router();

const clientKey = (req, scope) =>
  `${scope}|${req.ip}|${String(req.body?.email || "").trim().toLowerCase()}`;

// 10 login attempts per 15 minutes for the same IP + email
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  keyFn: (req) => clientKey(req, "login"),
  message: "Too many login attempts. Please try again in a few minutes.",
});

// 20 sign-ups per hour per IP
const registerLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 20,
  keyFn: (req) => `register|${req.ip}`,
  message: "Too many sign-ups from this address. Please try again later.",
});

authRouter.post("/register", registerLimiter, register);
authRouter.post("/login", loginLimiter, login);
authRouter.get("/me", requireAuth, me);

export default authRouter;
