import { createHash } from "node:crypto";

const requireCsrf = (req, res, next) => {
  if (["GET", "HEAD", "OPTIONS"].includes(req.method)) {
    return next();
  }

  const sessionToken = req.session?.csrfToken;
  const requestToken = req.get("X-CSRF-Token");

  if (!sessionToken || !requestToken || sessionToken !== requestToken) {
    return res.status(403).json({
      success: false,
      message: "Invalid or missing CSRF token.",
    });
  }

  next();
};

export default requireCsrf;
