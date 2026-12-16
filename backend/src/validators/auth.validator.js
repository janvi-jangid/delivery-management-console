
const { z } = require("zod");

const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .email("Please enter a valid email address."),

  password: z
    .string()
    .min(1, "Password is required."),

  role: z
    .enum(["ADMIN", "RIDER"], {
      error: "Role must be ADMIN or RIDER.",
    }),
});

module.exports = { loginSchema };
