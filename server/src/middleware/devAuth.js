const devAuth = (req, res, next) => {
  if (!process.env.DEV_USER_ID) {
    return res.status(500).json({
      success: false,
      message: "Development user ID is not configured",
    });
  }

  req.userId = process.env.DEV_USER_ID;

  next();
};

export default devAuth;
