const axios = require('axios');

/**
 * Send an SMS to a specific phone number using Fast2SMS API.
 * @param {string} phone - Recipient phone number(s), comma separated if multiple
 * @param {string} message - Message content
 * @returns {Promise<object>} Fast2SMS API response
 */
async function sendBloodSms({ phone, message }) {
    const apiKey = process.env.FAST2SMS_API_KEY;
    if (!apiKey) {
        console.warn('[Fast2SMS] API key missing. Set FAST2SMS_API_KEY in .env');
        return { success: false, error: 'API key missing' };
    }
    try {
        console.log(`[Fast2SMS] Sending SMS to: ${phone}`);
        const response = await axios.post(
            'https://www.fast2sms.com/dev/bulkV2',
            {
                route: 'q',
                sender_id: 'FSTSMS',
                message,
                language: 'english',
                flash: 0,
                numbers: phone
            },
            {
                headers: {
                    authorization: apiKey,
                    'Content-Type': 'application/json',
                }
            }
        );
        console.log(`[Fast2SMS] API response:`, response.data);
        return { success: true, result: response.data };
    } catch (err) {
        console.error('[Fast2SMS] Error:', err.response?.data || err.message);
        return { success: false, error: err.response?.data || err.message };
    }
}

module.exports = { sendBloodSms };
