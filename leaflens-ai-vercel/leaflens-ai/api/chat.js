// Vercel Serverless Function: /api/chat
// Context-aware agronomy chatbot endpoint.
// Uses Gemini API when GEMINI_API_KEY is configured in Vercel Environment Variables;
// otherwise signals the frontend to use its built-in context-aware agronomy responder.

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed. Use POST.' });
  }

  try {
    const { message = '', scanContext = null, history = [] } = req.body || {};
    const apiKey = process.env.GEMINI_API_KEY;

    if (!message.trim()) {
      return res.status(400).json({ error: 'Message is required.' });
    }

    if (apiKey) {
      const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(apiKey)}`;

      const contextSummary = scanContext
        ? `Active leaf scan context: Crop=${scanContext.crop}, Disease=${scanContext.diseaseName}, Pathogen=${scanContext.pathogen}, Severity=${scanContext.severity}, Affected=${scanContext.metrics?.affectedPct}%, Chlorosis=${scanContext.metrics?.chlorosisPct}%, Necrosis=${scanContext.metrics?.necrosisPct}%, SpotClusters=${scanContext.metrics?.clusters}.`
        : 'No leaf has been scanned yet.';

      const systemPrompt = [
        'You are LeafLens Assistant, a warm, practical, humanized agronomy helper for farmers and students.',
        'Keep answers concise (2-5 sentences or short bullets), actionable, and grounded in good agricultural practice.',
        'Remind users to confirm chemical dosages with label instructions or local extension officers (KVK) when relevant.',
        contextSummary
      ].join('\n');

      const recentHistory = Array.isArray(history) ? history.slice(-6) : [];
      const contents = recentHistory.map((m) => ({
        role: m.role === 'user' ? 'user' : 'model',
        parts: [{ text: String(m.text || '') }]
      }));
      contents.push({ role: 'user', parts: [{ text: message }] });

      const aiResp = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          system_instruction: { parts: [{ text: systemPrompt }] },
          contents,
          generationConfig: { temperature: 0.4, maxOutputTokens: 350 }
        })
      });

      if (aiResp.ok) {
        const data = await aiResp.json();
        const reply = data?.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
        if (reply) {
          return res.status(200).json({ mode: 'gemini-chat', reply });
        }
      }
    }

    return res.status(200).json({ mode: 'local-fallback' });
  } catch (err) {
    console.error('Chat handler error:', err);
    return res.status(200).json({ mode: 'local-fallback' });
  }
}
