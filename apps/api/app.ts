import { Hono } from "hono";
import { cors } from "hono/cors";

import auth from "./routes/auth";
import contentEngine from "./content-engine/routes";
import workspace from "./routes/workspace";
import invitation from "./routes/invitation/accept";

const app = new Hono();

app.use(
  "*",
  cors({
    origin: [
      "http://localhost:3000",
      "http://localhost:3001",
      "https://portfolio-system-55xb.vercel.app",
      "https://portfolio-system-caxn.vercel.app",
    ],
    credentials: true,
  })
);

app.route("/auth", auth);
app.route("/workspaces", workspace);
app.route("/invitations", invitation);
app.route("/", contentEngine);

app.get("/", (c) =>
  c.json({
    success: true,
    message: "Portfolio Platform API 🚀",
  })
);

export default app;
