export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { numbers, message } = req.body;

  if (!numbers || !message) {
    return res.status(400).json({ error: 'Numbers and message are required' });
  }

  // ⚠️  Set your Fast2SMS key as an environment variable — never hardcode it
  const apiKey = process.env.FAST2SMS_API_KEY || 'your_fast2sms_api_key_here';

  // Clean numbers to exactly 10 digits
  let nums = Array.isArray(numbers) ? numbers : [numbers];
  nums = nums.map(n => n.replace(/\D/g, '').slice(-10)).filter(n => n.length === 10);

  if (!nums.length) {
    return res.status(400).json({ error: 'No valid 10-digit phone numbers provided' });
  }

  // Try route 'q' first (Quick SMS - works without DLT for developer accounts)
  const routes = [
    { route: 'q', message, numbers: nums.join(',') },
    { route: 'v3', sender_id: 'TXTIND', message, language: 'english', flash: 0, numbers: nums.join(',') }
  ];

  for (const body of routes) {
    try {
      const response = await fetch('https://www.fast2sms.com/dev/bulkV2', {
        method: 'POST',
        headers: {
          'authorization': apiKey,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(body)
      });

      const data = await response.json();
      console.log('Fast2SMS response (route', body.route, '):', JSON.stringify(data));

      if (data.return === true) {
        return res.status(200).json({ success: true, route: body.route, data });
      }
      // If this route failed, try the next one
      console.warn('Route', body.route, 'failed:', data.message);
    } catch (err) {
      console.error('Fetch error for route', body.route, ':', err.message);
    }
  }

  // All routes failed — return the last error
  return res.status(400).json({
    success: false,
    error: 'Fast2SMS: Please recharge your account with ₹100+ at fast2sms.com to activate API sending.'
  });
}
