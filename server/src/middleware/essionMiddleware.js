import session from "express-session";
import { RedisStore } from "connect-redis";

import redisSessionClient from "../config/redisSession.js";

const sessionMiddleware = session({
  store: new RedisStore({
    client: redisSessionClient,
    prefix: "webhook-inbox:sess:",
  }),

  name: "webhook.sid",

  secret: process.env.SESSION_SECRET,

  resave: false,

  saveUninitialized: false,

  cookie: {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: 1000 * 60 * 60 * 24,
  },
});

export default sessionMiddleware;
