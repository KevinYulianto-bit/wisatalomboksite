export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const { message, history = [], katalog = '', context = '' } = req.body || {};
    const apiKey = process.env.GEMINI_API_KEY;

    if (!apiKey) {
      return res.status(500).json({ error: 'GEMINI_API_KEY belum diset di Vercel' });
    }

    if (!message || typeof message !== 'string' || !message.trim()) {
      return res.status(400).json({ error: 'Pesan tidak boleh kosong' });
    }

    const cleanMessage = message.trim();
    const referensiWeb = (context || katalog || '').trim();

    const systemPrompt = `Kamu adalah "Lombok24jamSupport", asisten AI resmi untuk situs Wisata Alam Lombok.
Jawab ramah, jelas, natural, dan langsung menjawab maksud pengguna berdasarkan seluruh informasi situs, layanan, dan katalog berikut:
${referensiWeb}

Aturan Wajib:
1. Gunakan tag HTML (<strong>, <em>, <br>). Jangan gunakan tanda bintang markdown (**).
2. Jika user menanyakan layanan web (cara booking, metode pembayaran, cek tiket, atau CS), jelaskan dengan jelas sesuai informasi di atas.
3. Jika user meminta rekomendasi atau info wisata (termasuk budget atau kategori tertentu), tampilkan maksimal 3 wisata paling relevan dengan format kartu berikut:
<div class="chat-rek-item" style="background:#f8f9fa; padding:10px; border-radius:8px; margin-top:8px; border-left:4px solid #ffa62b;">
<strong>🏝️ Nama Wisata</strong> (Kategori)<br>
📍 Lokasi<br>
💰 <strong>Tiket:</strong> Harga Tiket<br>
✨ <em>Alasan singkat</em><br>
<button type="button" class="btn-chat-visit" data-id="0" onclick="bukaWisataDariChat(0)" style="margin-top:6px; background:#ffa62b; color:#fff; border:none; padding:6px 12px; border-radius:6px; cursor:pointer; font-weight:bold;">🔍 Lihat Detail & Booking →</button>
</div>
4. WAJIB ganti angka 0 pada data-id="0" dan bukaWisataDariChat(0) dengan angka ID asli wisata tersebut dari katalog.
5. Jika menampilkan kartu wisata, tambahkan [FOCUS:angka_id] di baris paling akhir untuk wisata utama yang direkomendasikan.`;

    const formattedHistory = Array.isArray(history)
      ? history
          .slice(-4)
          .filter((item) => item && typeof item.text === 'string' && item.text.trim() !== '')
          .map((item) => ({
            role: item.role === 'model' ? 'model' : 'user',
            parts: [{ text: item.text }]
          }))
      : [];

    const lastItem = formattedHistory[formattedHistory.length - 1];
    const contents =
      lastItem && lastItem.role === 'user' && lastItem.parts[0].text === cleanMessage
        ? formattedHistory
        : [...formattedHistory, { role: 'user', parts: [{ text: cleanMessage }] }];

    const modelsToTry = ['gemini-2.5-flash', 'gemini-2.5-flash-lite'];
    let data = null;
    let lastError = 'Gagal menghubungi Gemini API';

    for (const model of modelsToTry) {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 8000);

      try {
        const geminiRes = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            signal: controller.signal,
            body: JSON.stringify({
              system_instruction: { parts: [{ text: systemPrompt }] },
              contents,
              generationConfig: {
                temperature: 0.5,
                maxOutputTokens: 1500
              }
            })
          }
        );

        clearTimeout(timeoutId);

        const rawText = await geminiRes.text();
        let parsed = {};
        try {
          parsed = rawText ? JSON.parse(rawText) : {};
        } catch {
          lastError = 'Respons Gemini bukan JSON valid';
          continue;
        }

        if (geminiRes.ok) {
          data = parsed;
          break;
        }

        lastError = parsed?.error?.message || `Gemini API error (${geminiRes.status})`;
        const isHighDemand =
          geminiRes.status === 429 ||
          geminiRes.status === 503 ||
          /high demand|overloaded|quota|unavailable|try again/i.test(lastError);

        if (!isHighDemand) {
          return res.status(502).json({ error: lastError });
        }
      } catch (err) {
        clearTimeout(timeoutId);
        lastError = err?.name === 'AbortError' ? 'Timeout' : (err?.message || 'Error internal');
      }
    }

    if (!data) {
      return res.status(502).json({ error: lastError });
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
    return res.status(500).json({ error: err?.message || 'Error internal' });
  }
}