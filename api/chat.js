export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const { message, katalog = '' } = req.body || {};
    const apiKey = process.env.GEMINI_API_KEY;

    if (!apiKey) {
      return res.status(500).json({ error: 'GEMINI_API_KEY belum diset di Vercel' });
    }

    if (!message || typeof message !== 'string') {
      return res.status(400).json({ error: 'Pesan kosong' });
    }

    const systemPrompt = `Kamu adalah "Lombok24jamSupport", asisten AI resmi wisata alam Lombok.
Jawab singkat, ramah, dan langsung berdasarkan katalog berikut:
${katalog}

Aturan:
- Gunakan tag HTML (<strong>, <em>, <br>), jangan pakai tanda bintang (**).
- Jangan meminta konfirmasi "Setuju" sebelum memberikan informasi atau rekomendasi wisata.
- Jika merekomendasikan wisata, gunakan format HTML:
<div class="chat-rek-item" style="background:#f8f9fa; padding:10px; border-radius:8px; margin-top:8px; border-left:4px solid #ffa62b;">
<strong>🏝️ Nama Wisata</strong> (Kategori)<br>
📍 Lokasi<br>
💰 <strong>Tiket:</strong> Harga Tiket<br>
✨ <em>Alasan singkat</em><br>
<button class="btn-chat-visit" onclick="bukaWisataDariChat(ID_ANGKA)" style="margin-top:6px; background:#ffa62b; color:#fff; border:none; padding:6px 12px; border-radius:6px; cursor:pointer; font-weight:bold;">🔍 Lihat Detail & Booking →</button>
</div>
- Ganti ID_ANGKA dengan ID wisata dari katalog, dan tambahkan [FOCUS:ID_ANGKA] di akhir jika merekomendasikan wisata tertentu.`;

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 8000);

    const geminiRes = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          system_instruction: { parts: [{ text: systemPrompt }] },
          contents: [{ role: 'user', parts: [{ text: message }] }],
          generationConfig: {
            temperature: 0.5,
            maxOutputTokens: 350
          }
        })
      }
    );

    clearTimeout(timeoutId);

    const rawText = await geminiRes.text();
    let data = {};
    try {
      data = rawText ? JSON.parse(rawText) : {};
    } catch {
      return res.status(502).json({ error: 'Respons Gemini bukan JSON valid' });
    }

    if (!geminiRes.ok) {
      return res.status(502).json({
        error: data?.error?.message || `Gemini API error (${geminiRes.status})`
      });
    }

    let teksBalasan = data?.candidates?.[0]?.content?.parts?.[0]?.text || 'Maaf, silakan coba lagi.';
    teksBalasan = teksBalasan.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');

    let focusId = null;
    const matchFocus = teksBalasan.match(/\[FOCUS:(\d+)\]/i);
    if (matchFocus && matchFocus[1] !== undefined) {
      focusId = parseInt(matchFocus[1], 10);
      teksBalasan = teksBalasan.replace(/\[FOCUS:\d+\]/gi, '').trim();
    }

    return res.status(200).json({ reply: teksBalasan, auto_focus_id: focusId });
  } catch (err) {
    const pesan = err?.name === 'AbortError' ? 'Koneksi ke Gemini API timeout' : (err?.message || 'Error internal');
    return res.status(500).json({ error: pesan });
  }
}