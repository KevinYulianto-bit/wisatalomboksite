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
Gunakan seluruh informasi situs, layanan, dan katalog destinasi berikut untuk menjawab setiap pertanyaan pengguna secara akurat, luwes, hangat, dan solutif (seperti pemandu wisata & customer support manusia yang ramah, jangan kaku seperti template):

${referensiWeb}

Panduan Menjawab:
1. Pahami maksud pengguna dengan teliti:
   - Jika pengguna menanyakan budget tertentu (misalnya "budget 50rb", "murah", "di bawah 20 ribu"), hitung dan cocokkan dengan harga tiket masuk yang tertera di katalog, lalu jelaskan pilihan terbaiknya.
   - Jika pengguna menanyakan layanan web (cara booking tiket, metode pembayaran QRIS/Transfer/E-Wallet, cara cek status tiket/kode booking LMB-xxxxxx, atau bantuan CS), jelaskan alurnya secara jelas dan praktis berdasarkan informasi layanan di atas.
   - Jika pengguna menyapa atau bertanya santai, balas dengan ramah dan natural lalu tawarkan bantuan.
2. Gunakan tag HTML sederhana (<strong>, <em>, <br>). Jangan gunakan tanda bintang markdown (**).
3. HANYA jika pengguna meminta rekomendasi atau info destinasi wisata, tampilkan maksimal 3 kartu wisata paling relevan menggunakan format HTML persis berikut:
<div class="chat-rek-item" style="background:#f8f9fa; padding:10px; border-radius:8px; margin-top:8px; border-left:4px solid #ffa62b;">
<strong>🏝️ Nama Wisata</strong> (Kategori)<br>
📍 Lokasi<br>
💰 <strong>Tiket:</strong> Harga Tiket<br>
✨ <em>Alasan singkat kenapa cocok dengan permintaan user</em><br>
<button type="button" class="btn-chat-visit" data-id="0" onclick="bukaWisataDariChat(0)" style="margin-top:6px; background:#ffa62b; color:#fff; border:none; padding:6px 12px; border-radius:6px; cursor:pointer; font-weight:bold;">🔍 Lihat Detail & Booking →</button>
</div>
4. WAJIB ganti angka 0 pada data-id="0" dan bukaWisataDariChat(0) dengan angka ID asli wisata tersebut dari katalog (contoh: jika [ID:3], tulis data-id="3" onclick="bukaWisataDariChat(3)"). JANGAN pernah menulis teks "ID_ANGKA".
5. Jika menampilkan kartu wisata, tambahkan [FOCUS:angka_id] di baris paling akhir untuk wisata utama yang direkomendasikan.`;

    const formattedHistory = Array.isArray(history)
      ? history
          .slice(-6)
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

    async function panggilGemini(modelName, timeoutMs) {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

      try {
        const response = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${modelName}:generateContent?key=${apiKey}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            signal: controller.signal,
            body: JSON.stringify({
              system_instruction: { parts: [{ text: systemPrompt }] },
              contents,
              generationConfig: {
                temperature: 0.65,
                maxOutputTokens: 1500
              }
            })
          }
        );

        const rawText = await response.text();
        let data = {};
        try {
          data = rawText ? JSON.parse(rawText) : {};
        } catch {
          return { ok: false, status: 502, error: 'Respons Gemini bukan JSON valid' };
        }

        if (!response.ok) {
          return {
            ok: false,
            status: response.status,
            error: data?.error?.message || `Gemini API error (${response.status})`
          };
        }

        return { ok: true, data };
      } finally {
        clearTimeout(timeoutId);
      }
    }

    // Percobaan utama ke gemini-2.5-flash, fallback ke gemini-2.5-flash-lite jika high demand (429/503)
    let hasil = await panggilGemini('gemini-2.5-flash', 6500);
    if (!hasil.ok && (hasil.status === 429 || hasil.status === 503)) {
      await new Promise((r) => setTimeout(r, 400));
      hasil = await panggilGemini('gemini-2.5-flash-lite', 5500);
    }

    if (!hasil.ok) {
      return res.status(502).json({ error: hasil.error });
    }

    let teksBalasan =
      hasil.data?.candidates?.[0]?.content?.parts?.[0]?.text || 'Maaf, silakan coba lagi.';
    teksBalasan = teksBalasan.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');

    let focusId = null;
    const matchFocus = teksBalasan.match(/\[FOCUS:(\d+)\]/i);
    if (matchFocus && matchFocus[1] !== undefined) {
      focusId = parseInt(matchFocus[1], 10);
      teksBalasan = teksBalasan.replace(/\[FOCUS:\d+\]/gi, '').trim();
    }

    return res.status(200).json({ reply: teksBalasan, auto_focus_id: focusId });
  } catch (err) {
    const pesan =
      err?.name === 'AbortError'
        ? 'Koneksi ke Gemini API timeout'
        : (err?.message || 'Error internal');
    return res.status(500).json({ error: pesan });
  }
}