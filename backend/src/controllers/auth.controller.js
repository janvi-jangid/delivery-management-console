
const { loginUser } = require("../services/auth.service");
const { loginSchema } = require("../validators/auth.validator");

async function login(req, res) {
  try {
    // Validate the incoming login data.
    const validation = loginSchema.safeParse(req.body);

    if (!validation.success) {
      return res.status(400).json({
        success: false,
        message: "Please check your login details.",
        errors: validation.error.issues.map((issue) => ({
          field: issue.path.join("."),
          message: issue.message,
        })),
      });
    }

    // Authenticate the user.
    const result = await loginUser(validation.data);

    return res.status(200).json({
      success: true,
      message: "Login successful!",
      data: result,
    });
  } catch (error) {
    console.error("Login error:", error.message);

    return res.status(error.statusCode || 500).json({
      success: false,
      message:
        error.statusCode
          ? error.message
          : "Something went wrong. Please try again.",
    });
  }
}

module.exports = { login };
