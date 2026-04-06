export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  const { prompt } = req.body;
  
  // Later we will use process.env.YOUR_API_KEY here to safely call Claude/Replicate
  res.status(200).json({ success: true, result: `Simulation prompt: ${prompt}` });
}