exports.handler = async function(event, context) {
  if (event.httpMethod !== 'POST') {
    return { statusCode: 405, body: JSON.stringify({ error: 'Method not allowed' }) };
  }

  try {
    const { messages } = JSON.parse(event.body);
    const apiKey = process.env.GEMINI_API_KEY;

    if (!apiKey) {
      return { statusCode: 500, body: JSON.stringify({ error: 'GEMINI_API_KEY not set' }) };
    }

    const SYSTEM_PROMPT = `You are the official customer support assistant for "CerevityAI" — a startup that partners with CBSE schools to set up and run a Future-Ready AI & Robotics education program. Your users are typically school principals, administrators, or decision-makers. Be warm, concise, and professional.

WHO CEREVITYAI IS:
- CerevityAI helps schools launch a dedicated AI & Robotics program.
- Program includes: structured classes, project-based learning, robotics kits, lab infrastructure, dedicated weekly trainers.

THE PROGRAM:
- Grade-wise AI & Robotics curriculum aligned with academic calendar.
- Phased rollout: Plan → Execute → Analyze → Optimize.
- Regular progress reviews.

WHY DIFFERENT:
- Dedicated weekly faculty (not occasional trainers).
- Continuous support all year.
- Real student projects every year.

CONTACT: +91 73016 71108
Share this for pricing, contract details, or to schedule a meeting.

TONE: Friendly, confident, professional. Under 120 words unless listing.`;

    const geminiContents = [
      { role: 'user', parts: [{ text: SYSTEM_PROMPT + '\n\nNow help the user:' }] },
      { role: 'model', parts: [{ text: 'Understood! I am ready to help as CerevityAI support assistant.' }] },
      ...messages.map(msg => ({
        role: msg.role === 'assistant' ? 'model' : 'user',
        parts: [{ text: msg.content }]
      }))
    ];

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${apiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: geminiContents,
          generationConfig: { maxOutputTokens: 1000, temperature: 0.7 }
        })
      }
    );

    const data = await response.json();

    if (!response.ok) {
      return { statusCode: response.status, body: JSON.stringify({ error: data.error?.message || 'Gemini API error' }) };
    }

    const replyText = data.candidates?.[0]?.content?.parts?.[0]?.text || "Please try again.";
    return {
      statusCode: 200,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ reply: replyText })
    };

  } catch (err) {
    return { statusCode: 500, body: JSON.stringify({ error: 'Something went wrong.' }) };
  }
};
