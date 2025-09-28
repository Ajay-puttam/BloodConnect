const express = require('express');
const router = express.Router();
const notificationController = require('../controllers/notificationController');
const { sendBloodSms } = require('../utils/bloodSms');

// POST /api/notify
router.post('/', notificationController.send);

// POST /api/notify/send-sms
router.post('/send-sms', async (req, res) => {
    const { phone, message } = req.body;
    if (!phone || !message) {
        return res.status(400).json({ success: false, error: 'Missing phone or message' });
    }
    try {
        const result = await sendBloodSms({ phone, message });
        res.json(result);
    } catch (err) {
        res.status(500).json({ success: false, error: err.message });
    }
});

module.exports = router;
