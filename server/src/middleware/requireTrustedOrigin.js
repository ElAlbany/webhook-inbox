const requireTrustedOrigin = (req, res, next) => {
  if (["GET", "HEAD", "OPTIONS"].includes(req.method)) {
    return next();
  }

  const origin = req.get("Origin");
  const trustedOrigin = process.env.APP_ORIGIN;

  if (!origin || origin !== trustedOrigin) {
    return res.status(403).json({
      success: false,
      message: "Untrusted request origin.",
    });
  }

  next();
};

export default requireTrustedOrigin;
