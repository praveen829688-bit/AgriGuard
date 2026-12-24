// Vercel Serverless Function: /api/weather-risk
// Fetches real-time temperature & relative humidity from Open-Meteo (free, no API key required)
// and computes a fungal blight & leaf-wetness risk score.

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');

  if (req.method === 'OPTIONS') return res.status(200).end();

  const lat = Number(req.query.lat ?? 12.9716);
  const lon = Number(req.query.lon ?? 77.5946);

  if (Number.isNaN(lat) || Number.isNaN(lon)) {
    return res.status(400).json({ error: 'Invalid latitude or longitude.' });
  }

  try {
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,relative_humidity_2m,precipitation&timezone=auto`;
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`Open-Meteo HTTP ${response.status}`);
    }
    const data = await response.json();
    const temp = data?.current?.temperature_2m ?? 26;
    const humidity = data?.current?.relative_humidity_2m ?? 65;
    const rain = data?.current?.precipitation ?? 0;

    // Dew point approximation (Magnus formula simplified)
    const dewPoint = temp - (100 - humidity) / 5;
    const tempRisk = temp >= 18 && temp <= 29 ? 35 : temp >= 12 && temp <= 33 ? 20 : 8;
    const humRisk = humidity >= 85 ? 50 : humidity >= 70 ? 35 : humidity >= 55 ? 20 : 8;
    const rainRisk = rain > 0 ? 15 : 0;
    const score = Math.min(100, tempRisk + humRisk + rainRisk);

    const level = score >= 70 ? 'High' : score >= 45 ? 'Moderate' : 'Low';
    const advice =
      level === 'High'
        ? 'High fungal spore pressure. Avoid overhead irrigation and inspect lower leaves daily.'
        : level === 'Moderate'
          ? 'Moderate risk window. Ensure good canopy airflow and consider preventive neem or copper spray.'
          : 'Low fungal risk under current conditions. Continue routine scouting once a week.';

    return res.status(200).json({
      latitude: lat,
      longitude: lon,
      temperatureC: temp,
      humidityPct: humidity,
      precipitationMm: rain,
      dewPointC: Number(dewPoint.toFixed(1)),
      blightRiskScore: score,
      riskLevel: level,
      advice
    });
  } catch (err) {
    console.error('Weather risk error:', err);
    return res.status(502).json({ error: 'Unable to fetch live weather data', detail: err.message });
  }
}
