
const bcrypt = require("bcryptjs");

const prisma = require("../config/database");
const { generateToken } = require("../utils/jwt");

async function loginUser({ email, password, role }) {
  const user = await prisma.user.findUnique({
    where: { email },
  });

  if (!user) {
    throw createAuthError("Invalid email or password.", 401);
  }

  if (!user.isActive) {
    throw createAuthError("This account is inactive.", 403);
  }

  const isPasswordValid = await bcrypt.compare(
    password,
    user.passwordHash
  );

  if (!isPasswordValid) {
    throw createAuthError("Invalid email or password.", 401);
  }

  if (user.role !== role) {
    throw createAuthError(
      "You are not authorized to sign in with this role.",
      403
    );
  }

  const token = generateToken(user);

  return {
    token,
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
    },
  };
}

function createAuthError(message, statusCode) {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
}

module.exports = { loginUser };
