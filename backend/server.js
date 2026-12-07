// Local / long-running entry point. On Vercel the app is served from
// api/index.js instead (see vercel.json).
import app from "./app.js";
import { connectDB } from "./config/db.js";

const port = process.env.PORT || 4000;

connectDB().catch((err) => {
  console.error("DB connection failed:", err.message);
  process.exit(1);
});

app.listen(port, () => {
  console.log(`Server Started on http://localhost:${port}`);
});
