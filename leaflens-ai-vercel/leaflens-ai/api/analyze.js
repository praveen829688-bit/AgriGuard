// Vercel Serverless Function: /api/analyze
// Accepts a base64 leaf image + optional crop hint & CV features.
// Uses Gemini Vision API when GEMINI_API_KEY is configured in Vercel Environment Variables;
// otherwise returns a structured heuristic diagnosis so the deployment works out of the box.

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed. Use POST.' });
  }

  try {
    const { imageBase64, mimeType = 'image/jpeg', cropHint = 'Auto', cvMetrics = {} } = req.body || {};
    const apiKey = process.env.GEMINI_API_KEY;

    // 1. Live Cloud AI Mode via Gemini Vision API when key is configured
    if (apiKey && imageBase64) {
      const cleanBase64 = imageBase64.includes(',') ? imageBase64.split(',')[1] : imageBase64;
      const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(apiKey)}`;

      const prompt = [
        'You are an expert agricultural plant pathologist.',
        `Analyze this plant leaf image. Crop hint from grower: "${cropHint}".`,
        `Pre-computed pixel CV metrics: ${JSON.stringify(cvMetrics)}.`,
        'Return ONLY valid JSON (no markdown fences) with this exact schema:',
        '{',
        '  "diseaseName": "string",',
        '  "crop": "string",',
        '  "pathogen": "string",',
        '  "severity": "Healthy | Mild | Moderate | Severe",',
        '  "confidence": number (0 to 100),',
        '  "reasoning": "plain-language 2-sentence explanation of visual symptoms",',
        '  "differentials": [{"name": "string", "confidence": number}],',
        '  "treatment": {',
        '    "immediate": ["string"],',
        '    "organic": ["string"],',
        '    "chemical": ["string"],',
        '    "prevention": ["string"]',
        '  }',
        '}'
      ].join('\n');

      const aiResp = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [
            {
              parts: [
                { text: prompt },
                { inline_data: { mime_type: mimeType, data: cleanBase64 } }
              ]
            }
          ],
          generationConfig: {
            temperature: 0.2,
            responseMimeType: 'application/json'
          }
        })
      });

      if (!aiResp.ok) {
        const errText = await aiResp.text();
        console.error('Gemini API error:', aiResp.status, errText);
        return res.status(200).json({
          mode: 'fallback-heuristic',
          note: 'Cloud Vision API returned an error; fell back to on-device CV metrics.',
          receivedMetrics: cvMetrics
        });
      }

      const data = await aiResp.json();
      const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
      const parsed = JSON.parse(rawText);
      return res.status(200).json({ mode: 'gemini-cloud-vision', ...parsed });
    }

    // 2. Graceful Default Mode (No API key configured)
    return res.status(200).json({
      mode: 'on-device-cv',
      note: 'No GEMINI_API_KEY configured on Vercel. Client-side CV engine handled classification locally.',
      receivedMetrics: cvMetrics
    });
  } catch (err) {
    console.error('Analyze handler error:', err);
    return res.status(500).json({ error: 'Failed to analyze leaf image', detail: err.message });
  }
}
