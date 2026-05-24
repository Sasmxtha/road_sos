export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { numbers, message } = req.body;

  if (!numbers || !message) {
    return res.status(400).json({ error: 'Numbers and message are required' });
  }

  const apiKey = 'vbrE9YtzA5LHVjIdODQ80csZ7Tf6iUJKxl1S2mGpWMwh3oNXBgR5BK6GxzhEfkMo4Ul29HSJ7ZmALcDI';
  const url = 'https://www.fast2sms.com/dev/bulkV2';

  // Ensure numbers are comma-separated string if passed as array
  let nums = Array.isArray(numbers) ? numbers.join(',') : numbers;
  
  // Clean numbers to be exactly 10 digits as expected by Fast2SMS
  nums = nums.split(',').map(n => n.replace(/\D/g, '').slice(-10)).join(',');

  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'authorization': apiKey,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        route: 'v3',
        sender_id: 'TXTIND',
        message: message,
        language: 'english',
        flash: 0,
        numbers: nums
      })
    });

    const data = await response.json();

    if (response.ok && data.return) {
      return res.status(200).json({ success: true, data });
    } else {
      return res.status(400).json({ success: false, error: data.message || 'Fast2SMS API Error' });
    }
  } catch (error) {
    return res.status(500).json({ success: false, error: error.message });
  }
}
