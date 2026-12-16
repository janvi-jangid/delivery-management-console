const prisma = require("../config/database");
async function list(req, res, next) {
  try { res.json({ success: true, data: await prisma.store.findMany({ where: { isActive: true }, orderBy: { name: "asc" } }) }); }
  catch (error) { next(error); }
}
module.exports = { list };
