
function getHealth(req, res) {
  res.status(200).json({
    success: true,
    message: "Delivery Management API is running!",
    timestamp: new Date().toISOString(),
  });
}

module.exports = { getHealth };
