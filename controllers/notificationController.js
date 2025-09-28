// Simple endpoint to trigger a test notification
const { sendNotification } = require('../utils/notification');

exports.send = async (req, res) => {
  try {
    const { to, subject, message } = req.body;
    const result = await sendNotification({ to, subject, message });
    res.json(result);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};


