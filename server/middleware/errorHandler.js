// Handle requests to routes that do not exist
function notFound(req, res, next) {
  const error = new Error(`Route not found: ${req.originalUrl}`);
  error.statusCode = 404;
  next(error);
}

// Central error handler so every error returns clean JSON
function errorHandler(err, req, res, next) {
  // Handle invalid JSON syntax in the request body
  if (err instanceof SyntaxError && err.status === 400 && "body" in err) {
    return res.status(400).json({
      success: false,
      message: "Invalid JSON payload in request body."
    });
  }

  // Handle Mongoose schema validation errors
  if (err.name === "ValidationError") {
    const errors = Object.values(err.errors).map((item) => item.message);
    return res.status(400).json({
      success: false,
      message: "Validation failed",
      errors
    });
  }

  // Handle Mongoose invalid ID / type casting errors
  if (err.name === "CastError") {
    return res.status(400).json({
      success: false,
      message: "Invalid identifier or field format."
    });
  }

  const statusCode = err.statusCode || 500;
  const message = statusCode === 500 ? "Internal server error." : err.message;

  if (statusCode === 500) {
    console.error("Server error:", err);
  }

  return res.status(statusCode).json({
    success: false,
    message
  });
}

module.exports = {
  notFound,
  errorHandler
};