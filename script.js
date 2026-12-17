        /* =====================================================================
        SCRIPT.JS — Full Stack Logic: Data Engine, Search, Auth, Booking & Bot
        ===================================================================== */

        // ==========================================
        // KONFIGURASI SUPABASE
        // ==========================================
        const SUPABASE_URL = 'https://zectnphwscoybfwwemex.supabase.co';
        const SUPABASE_ANON_KEY = 'sb_publishable_gB0GyWNear519DGII_LKbA_NfuTLuZs';
        const _supabase = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

        // ==========================================
        // CUSTOM TOAST NOTIFIKASI (PENGGANTI ALERT)
        // ==========================================
        function tampilkanNotif(pesan, tipe = 'info') {
            const lama = document.getElementById('customToastNotif');
            if (lama) lama.remove();

            const warna = {
                info: { bg: '#0f172a', border: '#38bdf8', icon: '🔐' },
                warning: { bg: '#1e293b', border: '#f59e0b', icon: '⚠️' },
                error: { bg: '#450a0a', border: '#ef4444', icon: '❌' },
                success: { bg: '#052e16', border: '#22c55e', icon: '✅' }
            }[tipe] || { bg: '#0f172a', border: '#38bdf8', icon: 'ℹ️' };

            const toast = document.createElement('div');
            toast.id = 'customToastNotif';
            toast.style.cssText = `
                position: fixed;
                top: 84px;
                right: 20px;
                z-index: 99999;
                max-width: 380px;
                background: ${warna.bg};
                color: #f8fafc;
                border-left: 4px solid ${warna.border};
                border-radius: 10px;
                padding: 14px 16px;
                box-shadow: 0 12px 28px rgba(0, 0, 0, 0.28);
                display: flex;
                align-items: flex-start;
                gap: 10px;
                font-size: 0.9rem;
                line-height: 1.45;
                opacity: 0;
                transform: translateY(-10px);
                transition: opacity 0.25s ease, transform 0.25s ease;
            `;

            toast.innerHTML = `
                <span style="font-size: 1.1rem; line-height: 1.2;">${warna.icon}</span>
                <div style="flex: 1;">${pesan}</div>
                <button type="button" aria-label="Tutup" style="background:none;border:none;color:#94a3b8;font-size:1.1rem;cursor:pointer;padding:0;line-height:1;">×</button>
            `;

            document.body.appendChild(toast);

            requestAnimationFrame(() => {
                toast.style.opacity = '1';
                toast.style.transform = 'translateY(0)';
            });

            const tutup = () => {
                toast.style.opacity = '0';
                toast.style.transform = 'translateY(-10px)';
                setTimeout(() => toast.remove(), 250);
            };

            toast.querySelector('button').addEventListener('click', tutup);
            setTimeout(tutup, 4000);
        }

        // 1. PARSING DATA WISATA DARI HTML KE ARRAY OBJECT
        const rawArticles = document.querySelectorAll('#raw-wisata-data article');
        const daftarWisataData = [];

        rawArticles.forEach((art, index) => {
            const nama = art.querySelector('h2')?.textContent.trim() || '';
            const kategoriClass = art.className.trim();
            const imgEl = art.querySelector('img');
            const foto = imgEl ? imgEl.getAttribute('src') : '';
            const mapAnchor = art.querySelector('a');
            const lokasiTeks = mapAnchor ? mapAnchor.textContent.trim() : 'Lombok, Nusa Tenggara Barat';
            const lokasiUrl = mapAnchor ? mapAnchor.getAttribute('href').replace(/^- /, '').trim() : '#';

            let kategoriLabel = 'Wisata';
            let deskripsi = '';
            let jamBuka = 'Buka setiap hari 24 Jam';
            const tiketList = [];
            let sedangBacaTiket = false;

            art.querySelectorAll('p').forEach((p) => {
                const teks = p.textContent.trim();
                if (teks.startsWith('Kategori:')) {
                    kategoriLabel = teks.replace('Kategori:', '').trim();
                    sedangBacaTiket = false;
                } else if (teks.startsWith('Deskripsi Wisata:')) {
                    deskripsi = teks.replace('Deskripsi Wisata:', '').replace(/^- /, '').trim();
                    sedangBacaTiket = false;
                } else if (teks.startsWith('Jam Buka:')) {
                    jamBuka = teks.replace('Jam Buka:', '').trim();
                    sedangBacaTiket = false;
                } else if (teks.startsWith('Tiket Masuk')) {
                    sedangBacaTiket = true;
                } else if (teks.startsWith('Foto Wisata') || teks.startsWith('Fasilitas Wisata')) {
                    sedangBacaTiket = false;
                } else if (sedangBacaTiket && teks.length > 0) {
                    tiketList.push(teks);
                }
            });

            const fasilitas = Array.from(art.querySelectorAll('ul li')).map(li => li.textContent.trim());

            let hargaDasar = 10000;
            const gabungTiket = tiketList.join(' ');
            const matchHarga = gabungTiket.match(/Rp\s?([\d.]+)/i);
            if (matchHarga && matchHarga[1]) {
                hargaDasar = parseInt(matchHarga[1].replace(/\./g, ''), 10) || 0;
            }

            daftarWisataData.push({
                id: index,
                nama,
                kategoriClass,
                kategoriLabel,
                lokasiTeks,
                lokasiUrl,
                deskripsi,
                jamBuka,
                tiketList: tiketList.length ? tiketList : ['Rp 10.000,-/orang'],
                hargaDasar,
                foto,
                fasilitas
            });
        });
        window.daftarWisataData = daftarWisataData;

        // 2. RENDER KARTU WISATA CLEAN DESIGN (Foto + Nama + Deskripsi Singkat + VISIT NOW)
        const containerClean = document.getElementById('daftarClean');
        const infoJumlah = document.getElementById('jumlah');
        const infoKosong = document.getElementById('kosong');
        let kategoriAktif = 'semua';
        let kataKunciAktif = '';

        function renderKartuWisata() {
            if (!containerClean) return;
            containerClean.innerHTML = '';
            const hasil = daftarWisataData.filter((item) => {
                const cocokKat = kategoriAktif === 'semua' || item.kategoriClass === kategoriAktif;
                const cocokKata = item.nama.toLowerCase().includes(kataKunciAktif.toLowerCase());
                return cocokKat && cocokKata;
            });

            if (infoJumlah) infoJumlah.textContent = `Menampilkan ${hasil.length} destinasi wisata terbaik`;
            if (infoKosong) infoKosong.style.display = hasil.length === 0 ? 'block' : 'none';

            hasil.forEach((w) => {
                const card = document.createElement('div');
                card.className = 'clean-card';
                card.id = `wisata-card-${w.id}`;
                card.innerHTML = `
                    <img src="${w.foto}" alt="${w.nama}" loading="lazy">
                    <span class="clean-badge">${w.kategoriLabel}</span>
                    <div class="clean-card-gradient">
                        <h3>${w.nama}</h3>
                        <p class="clean-card-desc">${w.deskripsi}</p>
                        <div class="visit-now-overlay">VISIT NOW →</div>
                    </div>
                `;
                card.addEventListener('click', () => bukaModalDetail(w.id));
                containerClean.appendChild(card);
            });
        }
        renderKartuWisata();

        // 3. FILTER KATEGORI (Navbar Dropdown, Filter Chips & Kartu Tentang)
        function setKategoriFilter(kat) {
            kategoriAktif = kat;
            kataKunciAktif = '';
            document.querySelectorAll('.filter-chip').forEach(btn => {
                btn.classList.toggle('aktif', btn.dataset.kat === kat);
            });
            renderKartuWisata();
        }

        document.querySelectorAll('.filter-chip').forEach(btn => {
            btn.addEventListener('click', () => setKategoriFilter(btn.dataset.kat));
        });

        document.querySelectorAll('.navbar a[data-kat]').forEach(link => {
            link.addEventListener('click', () => {
                setKategoriFilter(link.dataset.kat);
                const dd = document.getElementById('dropdown');
                if (dd) dd.classList.remove('buka');
            });
        });

        document.querySelectorAll('.kategori-info li[data-filter]').forEach(li => {
            li.addEventListener('click', () => {
                setKategoriFilter(li.dataset.filter);
                const targetSec = document.getElementById('wisata');
                if (targetSec) targetSec.scrollIntoView({ behavior: 'smooth' });
            });
        });

        const dropdown = document.getElementById('dropdown');
        const tombolDropdown = document.getElementById('dropdownTombol');
        if (tombolDropdown && dropdown) {
            tombolDropdown.addEventListener('click', (e) => {
                e.stopPropagation();
                dropdown.classList.toggle('buka');
            });
        }
        document.addEventListener('click', () => {
            if (dropdown) dropdown.classList.remove('buka');
        });

        // 4. SEARCH ENGINE NAVBAR KANAN + AUTOCOMPLETE + EFEK HIGHLIGHT KHUSUS
        const navSearchInput = document.getElementById('navSearchInput');
        const searchSuggestions = document.getElementById('searchSuggestions');

        if (navSearchInput && searchSuggestions) {
            navSearchInput.addEventListener('input', () => {
                const q = navSearchInput.value.trim().toLowerCase();
                searchSuggestions.innerHTML = '';

                if (!q) {
                    searchSuggestions.classList.remove('tampil');
                    kataKunciAktif = '';
                    renderKartuWisata();
                    return;
                }

                const cocok = daftarWisataData.filter(w =>
                    w.nama.toLowerCase().includes(q) || w.kategoriLabel.toLowerCase().includes(q)
                );

                if (cocok.length > 0) {
                    cocok.slice(0, 7).forEach(w => {
                        const div = document.createElement('div');
                        div.className = 'sug-item';
                        div.innerHTML = `
                            <img src="${w.foto}" alt="${w.nama}">
                            <div class="sug-info">
                                <strong>${w.nama}</strong>
                                <span>${w.kategoriLabel} · Klik untuk menuju wisata</span>
                            </div>
                        `;
                        div.addEventListener('click', () => {
                            searchSuggestions.classList.remove('tampil');
                            navSearchInput.value = w.nama;
                            fokusKeKartuWisata(w.id);
                        });
                        searchSuggestions.appendChild(div);
                    });
                    searchSuggestions.classList.add('tampil');
                } else {
                    searchSuggestions.innerHTML = `<div class="sug-item"><div class="sug-info"><strong>Tidak ditemukan</strong><span>Coba kata kunci lain</span></div></div>`;
                    searchSuggestions.classList.add('tampil');
                }
            });
        }

        function fokusKeKartuWisata(id) {
            kategoriAktif = 'semua';
            kataKunciAktif = '';
            renderKartuWisata();

            const targetCard = document.getElementById(`wisata-card-${id}`);
            if (targetCard) {
                targetCard.scrollIntoView({ behavior: 'smooth', block: 'center' });
                targetCard.classList.add('highlight-search', 'terpilih');
                setTimeout(() => {
                    targetCard.classList.remove('highlight-search');
                }, 4200);
            }
        }

        document.addEventListener('click', (e) => {
            const navBox = document.getElementById('navSearchBox');
            if (navBox && searchSuggestions && !navBox.contains(e.target)) {
                searchSuggestions.classList.remove('tampil');
            }
        });

        // 5. MODAL DETAIL WISATA, BOOKING NOW, PAYMENT & CETAK STRUK
        const wisataModal = document.getElementById('wisataModal');
        const viewDetailWisata = document.getElementById('viewDetailWisata');
        const viewBookingForm = document.getElementById('viewBookingForm');
        const viewReceipt = document.getElementById('viewReceipt');
        let wisataTerpilih = null;

        function bukaModalDetail(id) {
            wisataTerpilih = daftarWisataData.find(w => w.id === id);
            if (!wisataTerpilih) return;

            document.getElementById('detailImg').src = wisataTerpilih.foto;
            document.getElementById('detailKategori').textContent = `Kategori: ${wisataTerpilih.kategoriLabel}`;
            document.getElementById('detailNama').textContent = wisataTerpilih.nama;
            const mapLink = document.getElementById('detailMapLink');
            mapLink.textContent = wisataTerpilih.lokasiTeks;
            mapLink.href = wisataTerpilih.lokasiUrl;
            document.getElementById('detailJam').textContent = wisataTerpilih.jamBuka;
            document.getElementById('detailDeskripsi').textContent = wisataTerpilih.deskripsi;

            const ulTiket = document.getElementById('detailTiket');
            ulTiket.innerHTML = '';
            wisataTerpilih.tiketList.forEach(t => {
                const li = document.createElement('li');
                li.textContent = t;
                ulTiket.appendChild(li);
            });

            const divFas = document.getElementById('detailFasilitas');
            divFas.innerHTML = '';
            wisataTerpilih.fasilitas.forEach(f => {
                const span = document.createElement('span');
                span.textContent = f;
                divFas.appendChild(span);
            });

            viewDetailWisata.classList.remove('sembunyi');
            viewBookingForm.classList.add('sembunyi');
            viewReceipt.classList.add('sembunyi');
            wisataModal.classList.add('buka');
        }

        const closeWisataModal = document.getElementById('closeWisataModal');
        if (closeWisataModal) {
            closeWisataModal.addEventListener('click', () => {
                wisataModal.classList.remove('buka');
            });
        }

        const bookJumlah = document.getElementById('bookJumlah');
        const bookKendaraan = document.getElementById('bookKendaraan');
        const bookTotalHarga = document.getElementById('bookTotalHarga');
        const paymentInstructionBox = document.getElementById('paymentInstructionBox');

        const detailMetodePembayaran = {
            'QRIS Nusantara': {
                judul: 'Pembayaran Instan via QRIS Nusantara',
                catatan: 'Gunakan aplikasi m-banking atau e-wallet untuk pembayaran QRIS sesuai total estimasi.',
                kode: 'NMID: ID1026384920194 · WISATA LOMBOK'
            },
            'Transfer Bank (BCA / Mandiri / BRI)': {
                judul: 'Transfer Bank Resmi Pengelola Wisata',
                catatan: 'Transfer ke rekening tujuan sebelum kunjungan lalu tunggu validasi admin.',
                kode: 'BCA 0561892341 a.n. Wisata Alam Lombok'
            },
            'E-Wallet (GoPay / OVO / Dana)': {
                judul: 'Pembayaran E-Wallet (GoPay / OVO / Dana)',
                catatan: 'Kirim pembayaran ke nomor resmi pengelola lalu lanjutkan konfirmasi booking.',
                kode: '0812-3456-7890 a.n. Wisata Alam Lombok'
            }
        };

        function renderDetailMetodeBayar() {
            if (!paymentInstructionBox) return;
            const checkedRadio = document.querySelector('input[name="metodeBayar"]:checked');
            const metode = checkedRadio ? checkedRadio.value : 'QRIS Nusantara';
            const info = detailMetodePembayaran[metode] || detailMetodePembayaran['QRIS Nusantara'];
            const totalTeks = bookTotalHarga ? bookTotalHarga.textContent : 'Rp 0';

            paymentInstructionBox.innerHTML = `
                <div><strong>${info.judul}</strong></div>
                <div style="margin-top:4px; color:#475569;">${info.catatan}</div>
                <div class="payment-detail-row">
                    <span>${info.kode} · <b>${totalTeks}</b></span>
                    <button type="button" class="btn-copy-rek" id="btnSalinInfoBayar">Salin</button>
                </div>
            `;

            const btnSalin = document.getElementById('btnSalinInfoBayar');
            if (btnSalin) {
                btnSalin.addEventListener('click', () => {
                    const teksSalin = `${info.kode} (${totalTeks})`;
                    if (navigator.clipboard) {
                        navigator.clipboard.writeText(teksSalin).catch(() => {});
                    }
                    btnSalin.textContent = 'Tersalin!';
                    setTimeout(() => {
                        btnSalin.textContent = 'Salin';
                    }, 1500);
                });
            }
        }

        function hitungTotalBooking() {
            if (!wisataTerpilih) return 0;
            const jml = parseInt(bookJumlah.value, 10) || 1;
            const biayaKendaraan = parseInt(bookKendaraan.value, 10) || 0;
            const total = (wisataTerpilih.hargaDasar * jml) + biayaKendaraan;
            bookTotalHarga.textContent = `Rp ${total.toLocaleString('id-ID')}`;
            renderDetailMetodeBayar();
            return total;
        }

        if (bookJumlah) bookJumlah.addEventListener('input', hitungTotalBooking);
        if (bookKendaraan) bookKendaraan.addEventListener('change', hitungTotalBooking);
        document.querySelectorAll('input[name="metodeBayar"]').forEach((radio) => {
            radio.addEventListener('change', renderDetailMetodeBayar);
        });

        const btnOpenBooking = document.getElementById('btnOpenBooking');
        if (btnOpenBooking) {
            btnOpenBooking.addEventListener('click', () => {
                viewDetailWisata.classList.add('sembunyi');
                viewBookingForm.classList.remove('sembunyi');
                document.getElementById('bookingSubtitle').textContent = wisataTerpilih.nama;
                document.getElementById('bookTanggal').valueAsDate = new Date();

                const inputNama = document.getElementById('bookNama');
                const inputEmailBooking = document.getElementById('bookEmail');

                if (currentUser) {
                    if (inputNama) inputNama.value = currentUser.nama;
                    if (inputEmailBooking && currentUser.email) {
                        inputEmailBooking.value = currentUser.email;
                        inputEmailBooking.readOnly = true;
                        inputEmailBooking.style.backgroundColor = '#f1f5f9';
                    }
                } else {
                    if (inputEmailBooking) {
                        inputEmailBooking.readOnly = false;
                        inputEmailBooking.style.backgroundColor = '';
                    }
                    tampilkanNotif('Memesan sebagai tamu. Simpan Kode Booking setelah selesai untuk cek status tiket!', 'info');
                }

                hitungTotalBooking();
            });
        }

        const btnBackToDetail = document.getElementById('btnBackToDetail');
        if (btnBackToDetail) {
            btnBackToDetail.addEventListener('click', () => {
                viewBookingForm.classList.add('sembunyi');
                viewDetailWisata.classList.remove('sembunyi');
            });
        }

        // FORM BOOKING DISUBMIT & KIRIM KE SUPABASE
        const formBookingWisata = document.getElementById('formBookingWisata');
        if (formBookingWisata) {
            formBookingWisata.addEventListener('submit', async (e) => {
                e.preventDefault();

                const total = hitungTotalBooking();
                const kode = 'LMB-' + Math.floor(100000 + Math.random() * 900000);
                const metode = document.querySelector('input[name="metodeBayar"]:checked').value;
                const opsiKendaraan = bookKendaraan.options[bookKendaraan.selectedIndex].text;

                const dataBookingBaru = {
                    kode_booking: kode,
                    nama_pemesan: document.getElementById('bookNama').value,
                    no_hp: document.getElementById('bookHp').value,
                    email: document.getElementById('bookEmail').value.trim(),
                    tanggal_kunjungan: document.getElementById('bookTanggal').value,
                    nama_wisata: wisataTerpilih.nama,
                    jumlah_orang: parseInt(bookJumlah.value, 10),
                    total_bayar: total,
                    metode_bayar: metode,
                    status: 'Menunggu Verifikasi'
                };

                const { error } = await _supabase.from('bookings').insert([dataBookingBaru]);
                if (error) {
                    console.error('Gagal menyimpan booking:', error);
                    tampilkanNotif(`Gagal memproses pemesanan ke database: ${error.message}`, 'error');
                    return;
                }

                tampilkanNotif(`Pemesanan berhasil! Kode booking kamu: ${kode}`, 'success');

                document.getElementById('strukKode').textContent = kode;
                if (document.getElementById('strukWaktu')) document.getElementById('strukWaktu').textContent = new Date().toLocaleString('id-ID');
                document.getElementById('strukWisata').textContent = wisataTerpilih.nama;
                document.getElementById('strukNama').textContent = dataBookingBaru.nama_pemesan;
                if (document.getElementById('strukHp')) document.getElementById('strukHp').textContent = dataBookingBaru.no_hp;
                if (document.getElementById('strukAlamat')) document.getElementById('strukAlamat').textContent = document.getElementById('bookAlamat')?.value || '-';
                if (document.getElementById('strukTanggal')) document.getElementById('strukTanggal').textContent = dataBookingBaru.tanggal_kunjungan;
                if (document.getElementById('strukJumlah')) document.getElementById('strukJumlah').textContent = `${dataBookingBaru.jumlah_orang} Orang`;
                if (document.getElementById('strukKendaraan')) document.getElementById('strukKendaraan').textContent = opsiKendaraan;
                if (document.getElementById('strukMetode')) document.getElementById('strukMetode').textContent = metode;
                document.getElementById('strukTotal').textContent = `Rp ${total.toLocaleString('id-ID')}`;

                viewBookingForm.classList.add('sembunyi');
                viewReceipt.classList.remove('sembunyi');
            });
        }

        const btnDoneReceipt = document.getElementById('btnDoneReceipt');
        if (btnDoneReceipt) {
            btnDoneReceipt.addEventListener('click', () => {
                wisataModal.classList.remove('buka');
            });
        }

        // 6. TOMBOL "TANYA WISATA"
        const btnTanyaWisata = document.getElementById('btnTanyaWisata');
        if (btnTanyaWisata) {
            btnTanyaWisata.addEventListener('click', () => {
                if (!wisataTerpilih) return;
                wisataModal.classList.remove('buka');
                const chatbotWindow = document.getElementById('chatbotWindow');
                if (chatbotWindow) chatbotWindow.classList.add('buka');
            });
        }

        // 7. FITUR AUTH (LOGIN, REGISTER & LUPA PASSWORD SUPABASE)
        let currentUser = null;
        const authModal = document.getElementById('authModal');
        const authArea = document.getElementById('authArea');
        const authTabsContainer = document.getElementById('authTabsContainer');
        const formLogin = document.getElementById('formLogin');
        const formRegister = document.getElementById('formRegister');
        const tabLogin = document.getElementById('tabLogin');
        const tabRegister = document.getElementById('tabRegister');

        function perbaruiVisibilitasLupaPassword() {
            const btnLupa = document.getElementById('btnLupaPassword');
            if (!btnLupa || !formLogin) return;
            const sedangDiLogin = !formLogin.classList.contains('sembunyi');
            btnLupa.style.display = sedangDiLogin ? 'block' : 'none';
        }

        function tampilkanFormAuth(targetForm) {
            [
                formLogin,
                formRegister,
                document.getElementById('boxLupaPassword'),
                document.getElementById('boxPasswordBaru'),
                document.getElementById('boxRegisterSukses')
            ].forEach(el => {
                if (!el) return;
                if (el.id === 'boxLupaPassword' || el.id === 'boxPasswordBaru') {
                    el.style.display = 'none';
                } else {
                    el.classList.add('sembunyi');
                }
            });

            if (targetForm) {
                if (targetForm.id === 'boxLupaPassword' || targetForm.id === 'boxPasswordBaru') {
                    targetForm.style.display = 'block';
                } else {
                    targetForm.classList.remove('sembunyi');
                }
            }

            if (authTabsContainer) {
                const sembunyikanTab = targetForm && (
                    targetForm.id === 'boxLupaPassword' ||
                    targetForm.id === 'boxPasswordBaru' ||
                    targetForm.id === 'boxRegisterSukses'
                );
                authTabsContainer.style.display = sembunyikanTab ? 'none' : 'flex';
            }

            perbaruiVisibilitasLupaPassword();
        }

        function siapkanUIResetPassword() {
            if (!authModal) return;
            const modalCard = authModal.querySelector('.modal-box, .modal-content, .auth-card') || authModal;

            if (formLogin && !document.getElementById('btnLupaPassword')) {
                const btnLupa = document.createElement('button');
                btnLupa.type = 'button';
                btnLupa.id = 'btnLupaPassword';
                btnLupa.textContent = 'Lupa Password? Kirim Link ke Email';
                btnLupa.style.cssText = 'background:none;border:none;color:#2563eb;cursor:pointer;font-size:0.85rem;margin:0 0 12px 0;text-decoration:underline;display:block;width:100%;text-align:right;';

                const btnSubmitLogin = formLogin.querySelector('button[type="submit"]');
                if (btnSubmitLogin) {
                    formLogin.insertBefore(btnLupa, btnSubmitLogin);
                } else {
                    formLogin.appendChild(btnLupa);
                }

                btnLupa.addEventListener('click', () => {
                    tampilkanFormAuth(document.getElementById('boxLupaPassword'));
                });
            }

            if (!document.getElementById('boxLupaPassword')) {
                const boxLupa = document.createElement('div');
                boxLupa.id = 'boxLupaPassword';
                boxLupa.style.cssText = 'display:none;margin-top:12px;';
                boxLupa.innerHTML = `
                    <h4 style="margin-bottom:8px;">Reset Password via Email</h4>
                    <p style="font-size:0.85rem;color:#555;margin-bottom:10px;">Masukkan email akun kamu. Kami akan mengirimkan tautan perbaikan password.</p>
                    <div class="form-group">
                        <label>Email Terdaftar</label>
                        <input type="email" id="resetEmailInput" placeholder="contoh@email.com" required style="width:100%;padding:8px;margin-top:4px;border:1px solid #cbd5e1;border-radius:6px;">
                    </div>
                    <p id="resetEmailMsg" style="font-size:0.85rem;margin:8px 0;min-height:18px;"></p>
                    <button type="button" id="btnKirimLinkReset" class="btn-submit-booking" style="width:100%;padding:10px;cursor:pointer;">Kirim Link Reset Password</button>
                    <button type="button" id="btnKembaliKeLogin" style="background:none;border:none;color:#64748b;cursor:pointer;font-size:0.85rem;margin-top:10px;width:100%;text-align:center;">← Kembali ke Login</button>
                `;
                modalCard.appendChild(boxLupa);

                document.getElementById('btnKembaliKeLogin').addEventListener('click', () => {
                    if (tabLogin) tabLogin.classList.add('aktif');
                    if (tabRegister) tabRegister.classList.remove('aktif');
                    tampilkanFormAuth(formLogin);
                });

                document.getElementById('btnKirimLinkReset').addEventListener('click', async () => {
                    const emailInput = document.getElementById('resetEmailInput');
                    const msgEl = document.getElementById('resetEmailMsg');
                    const btnKirim = document.getElementById('btnKirimLinkReset');
                    const email = emailInput.value.trim();

                    if (!email) {
                        msgEl.style.color = '#dc2626';
                        msgEl.textContent = 'Masukkan alamat email terlebih dahulu.';
                        return;
                    }

                    btnKirim.disabled = true;
                    btnKirim.textContent = 'Mengirim link...';
                    msgEl.style.color = '#334155';
                    msgEl.textContent = '';

                    const redirectUrl = `${window.location.origin}${window.location.pathname}`;
                    const { error } = await _supabase.auth.resetPasswordForEmail(email, {
                        redirectTo: redirectUrl
                    });

                    btnKirim.disabled = false;
                    btnKirim.textContent = 'Kirim Link Reset Password';

                    if (error) {
                        msgEl.style.color = '#dc2626';
                        msgEl.textContent = `Gagal mengirim link: ${error.message}`;
                    } else {
                        msgEl.style.color = '#16a34a';
                        msgEl.textContent = 'Link perbaikan password sudah dikirim ke email kamu! Cek Inbox atau folder Spam.';
                    }
                });
            }

            if (!document.getElementById('boxPasswordBaru')) {
                const boxBaru = document.createElement('div');
                boxBaru.id = 'boxPasswordBaru';
                boxBaru.style.cssText = 'display:none;margin-top:12px;';
                boxBaru.innerHTML = `
                    <h4 style="margin-bottom:8px;">Buat Password Baru</h4>
                    <p style="font-size:0.85rem;color:#555;margin-bottom:10px;">Masukkan password baru untuk akun kamu.</p>
                    <div class="form-group">
                        <label>Password Baru (min. 6 karakter)</label>
                        <input type="password" id="newPasswordInput" placeholder="Masukkan password baru" required style="width:100%;padding:8px;margin-top:4px;border:1px solid #cbd5e1;border-radius:6px;">
                    </div>
                    <p id="newPasswordMsg" style="font-size:0.85rem;margin:8px 0;min-height:18px;"></p>
                    <button type="button" id="btnSimpanPasswordBaru" class="btn-submit-booking" style="width:100%;padding:10px;cursor:pointer;">Simpan Password Baru</button>
                `;
                modalCard.appendChild(boxBaru);

                document.getElementById('btnSimpanPasswordBaru').addEventListener('click', async () => {
                    const newPass = document.getElementById('newPasswordInput').value.trim();
                    const msgEl = document.getElementById('newPasswordMsg');
                    const btnSimpan = document.getElementById('btnSimpanPasswordBaru');

                    if (newPass.length < 6) {
                        msgEl.style.color = '#dc2626';
                        msgEl.textContent = 'Password minimal 6 karakter.';
                        return;
                    }

                    btnSimpan.disabled = true;
                    btnSimpan.textContent = 'Menyimpan...';

                    const { error } = await _supabase.auth.updateUser({ password: newPass });

                    btnSimpan.disabled = false;
                    btnSimpan.textContent = 'Simpan Password Baru';

                    if (error) {
                        msgEl.style.color = '#dc2626';
                        msgEl.textContent = `Gagal memperbarui password: ${error.message}`;
                    } else {
                        msgEl.style.color = '#16a34a';
                        msgEl.textContent = 'Password berhasil diperbarui! Silakan gunakan password baru untuk login.';
                        setTimeout(() => {
                            if (tabLogin) tabLogin.classList.add('aktif');
                            if (tabRegister) tabRegister.classList.remove('aktif');
                            tampilkanFormAuth(formLogin);
                        }, 1500);
                    }
                });
            }

            perbaruiVisibilitasLupaPassword();
        }
        siapkanUIResetPassword();

        const btnLanjutLoginDariSukses = document.getElementById('btnLanjutLoginDariSukses');
        if (btnLanjutLoginDariSukses) {
            btnLanjutLoginDariSukses.addEventListener('click', () => {
                if (tabLogin) tabLogin.classList.add('aktif');
                if (tabRegister) tabRegister.classList.remove('aktif');
                tampilkanFormAuth(formLogin);
            });
        }

        function renderAuthNavbar() {
            if (!authArea) return;
            if (currentUser) {
                const tombolTiketSaya = currentUser.role !== 'Admin'
                    ? `<button class="btn-auth" id="btnOpenMyTickets" type="button" style="margin-right:6px;">🎟️ Tiket Saya</button>`
                    : '';

                authArea.innerHTML = `
                    <div class="user-pill">
                        ${tombolTiketSaya}
                        <span>👤 ${currentUser.nama} (${currentUser.role})</span>
                        <button class="btn-logout" id="btnLogout" type="button">Keluar</button>
                    </div>
                `;
                document.getElementById('btnLogout').addEventListener('click', async () => {
                    await _supabase.auth.signOut();
                    await sinkronkanUserDariAuth(null);
                });
            } else {
                authArea.innerHTML = `
                    <button class="btn-auth" id="btnOpenMyTickets" type="button" style="margin-right:6px;">🎟️ Cek Tiket</button>
                    <button class="btn-auth" id="btnOpenAuth" type="button">👤 Login / Daftar</button>
                `;
                const btnOpenAuth = document.getElementById('btnOpenAuth');
                if (btnOpenAuth) {
                    btnOpenAuth.addEventListener('click', () => {
                        if (tabLogin) tabLogin.classList.add('aktif');
                        if (tabRegister) tabRegister.classList.remove('aktif');
                        tampilkanFormAuth(formLogin);
                        if (authModal) authModal.classList.add('buka');
                    });
                }
            }
        }
        renderAuthNavbar();

        const closeAuthModal = document.getElementById('closeAuthModal');
        if (closeAuthModal && authModal) {
            closeAuthModal.addEventListener('click', () => authModal.classList.remove('buka'));
        }

        if (tabLogin && tabRegister) {
            tabLogin.addEventListener('click', () => {
                tabLogin.classList.add('aktif');
                tabRegister.classList.remove('aktif');
                tampilkanFormAuth(formLogin);
            });

            tabRegister.addEventListener('click', () => {
                tabRegister.classList.add('aktif');
                tabLogin.classList.remove('aktif');
                tampilkanFormAuth(formRegister);
            });
        }

        async function sinkronkanUserDariAuth(user) {
            const btnAdmin = document.getElementById('btnOpenAdmin');
            if (!user) {
                currentUser = null;
                renderAuthNavbar();
                if (btnAdmin) btnAdmin.style.display = 'none';
                return;
            }

            const { data: profileData } = await _supabase
                .from('profiles')
                .select('nama, role')
                .eq('id', user.id)
                .single();

            currentUser = {
                id: user.id,
                email: user.email,
                nama: profileData ? profileData.nama : 'Pengguna',
                role: profileData ? profileData.role : 'Pengguna'
            };

            renderAuthNavbar();
            aktifkanRealtimeBookings();

            if (currentUser.role === 'Admin') {
                if (btnAdmin) btnAdmin.style.display = 'inline-block';
                perbaruiBadgeNotifAdmin();
            } else if (btnAdmin) {
                btnAdmin.style.display = 'none';
            }
        }

        (async () => {
            const { data } = await _supabase.auth.getSession();
            if (data && data.session && data.session.user) {
                await sinkronkanUserDariAuth(data.session.user);
            }
        })();

        _supabase.auth.onAuthStateChange(async (event, session) => {
            if (event === 'PASSWORD_RECOVERY') {
                siapkanUIResetPassword();
                if (authModal) authModal.classList.add('buka');
                tampilkanFormAuth(document.getElementById('boxPasswordBaru'));
            } else if (event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED') {
                await sinkronkanUserDariAuth(session ? session.user : null);
            } else if (event === 'SIGNED_OUT') {
                await sinkronkanUserDariAuth(null);
            }
        });

        if (formLogin) {
            formLogin.addEventListener('submit', async (e) => {
                e.preventDefault();
                const email = document.getElementById('loginUser').value.trim();
                const password = document.getElementById('loginPass').value.trim();
                const authMsg = document.getElementById('authMsg');

                const { data, error } = await _supabase.auth.signInWithPassword({ email, password });
                if (error) {
                    if (authMsg) authMsg.textContent = error.message || 'Email atau password salah!';
                    return;
                }

                if (data.user) {
                    if (authMsg) authMsg.textContent = '';
                    authModal.classList.remove('buka');
                    await sinkronkanUserDariAuth(data.user);
                    tampilkanNotif('Berhasil login! Riwayat tiket akunmu otomatis tersinkron.', 'success');
                }
            });
        }

        if (formRegister) {
            formRegister.addEventListener('submit', async (e) => {
                e.preventDefault();
                const nama = document.getElementById('regNama').value.trim();
                const email = document.getElementById('regUser').value.trim();
                const password = document.getElementById('regPass').value.trim();
                const regMsg = document.getElementById('regMsg');

                const { data: authData, error: authError } = await _supabase.auth.signUp({ email, password });
                if (authError) {
                    if (regMsg) regMsg.textContent = authError.message;
                    return;
                }

                if (authData.user) {
                    const { error: profileError } = await _supabase
                        .from('profiles')
                        .insert([{ id: authData.user.id, nama: nama, role: 'Pengguna' }]);

                    if (profileError) {
                        if (regMsg) regMsg.textContent = profileError.message;
                    } else {
                        const infoAkunBaru = document.getElementById('infoAkunBaru');
                        const boxRegisterSukses = document.getElementById('boxRegisterSukses');
                        if (infoAkunBaru) {
                            infoAkunBaru.textContent = `Selamat datang, ${nama}! Akun (${email}) sudah terdaftar.`;
                        }
                        if (boxRegisterSukses) {
                            tampilkanFormAuth(boxRegisterSukses);
                        } else if (tabLogin) {
                            tampilkanNotif('Pendaftaran berhasil! Silakan login.', 'success');
                            tabLogin.click();
                        }
                    }
                }
            });
        }

        // =====================================================================
        // 8. CHATBOT AI GEMINI, TIKET SAYA / CEK TIKET & DASHBOARD ADMIN SUPABASE
        // =====================================================================

        let bookingsRealtimeChannel = null;
        const riwayatChat = [];

        function pastikanModalTiketSaya() {
            let modalDiv = document.getElementById('myTicketsModal');

            if (!modalDiv) {
                modalDiv = document.createElement('div');
                modalDiv.className = 'modal-backdrop';
                modalDiv.id = 'myTicketsModal';
                modalDiv.innerHTML = `
                    <div class="modal-box" style="max-width: 820px; padding: 28px;">
                        <button class="modal-close" id="closeMyTicketsModal" type="button">×</button>
                        <h2 style="color:var(--biru); margin-bottom:6px;">🎟️ Cek Tiket & Status Pembayaran</h2>
                        <p style="margin:0 0 12px; font-size:0.9rem; color:#555;">Pantau status validasi pembayaran tiket wisata kamu secara real-time.</p>
                        <div id="boxCariKodeTamu" style="display:flex; gap:8px; margin-bottom:14px;">
                            <input type="text" id="inputCariKodeBooking" placeholder="Masukkan Kode Booking (contoh: LMB-123456)" style="flex:1; padding:9px 12px; border:1px solid #cbd5e1; border-radius:8px; font-size:0.9rem; color:#0f172a; background:#fff;">
                            <button type="button" id="btnCariKodeBooking" class="btn-submit-booking" style="width:auto; padding:9px 16px; cursor:pointer;">Cari Tiket</button>
                        </div>
                        <div style="overflow-x:auto;">
                            <table style="width:100%; border-collapse:collapse; text-align:left; font-size:0.86rem;">
                                <thead>
                                    <tr style="background:var(--biru); color:#fff;">
                                        <th style="padding:10px;">Kode</th>
                                        <th style="padding:10px;">Destinasi</th>
                                        <th style="padding:10px;">Kunjungan</th>
                                        <th style="padding:10px;">Total</th>
                                        <th style="padding:10px;">Status Validasi</th>
                                    </tr>
                                </thead>
                                <tbody id="tabelTiketUser">
                                    <tr><td colspan="5" style="text-align:center; padding:14px;">Masukkan kode booking atau login untuk melihat tiket.</td></tr>
                                </tbody>
                            </table>
                        </div>
                    </div>
                `;
                document.body.appendChild(modalDiv);
            } else if (!document.getElementById('boxCariKodeTamu')) {
                const tabel = modalDiv.querySelector('table');
                if (tabel) {
                    const boxCari = document.createElement('div');
                    boxCari.id = 'boxCariKodeTamu';
                    boxCari.style.cssText = 'display:flex; gap:8px; margin-bottom:14px;';
                    boxCari.innerHTML = `
                        <input type="text" id="inputCariKodeBooking" placeholder="Masukkan Kode Booking (contoh: LMB-123456)" style="flex:1; padding:9px 12px; border:1px solid #cbd5e1; border-radius:8px; font-size:0.9rem; color:#0f172a; background:#fff;">
                        <button type="button" id="btnCariKodeBooking" class="btn-submit-booking" style="width:auto; padding:9px 16px; cursor:pointer;">Cari Tiket</button>
                    `;
                    tabel.parentElement.insertBefore(boxCari, tabel);
                }
            }

            const btnCari = document.getElementById('btnCariKodeBooking');
            const inputCari = document.getElementById('inputCariKodeBooking');

            if (btnCari && inputCari && !btnCari.dataset.bound) {
                btnCari.dataset.bound = '1';
                const jalankanCari = () => {
                    const kode = inputCari.value.trim().toUpperCase();
                    if (!kode) {
                        tampilkanNotif('Masukkan kode booking terlebih dahulu.', 'warning');
                        return;
                    }
                    muatTiketSaya(kode);
                };
                btnCari.addEventListener('click', jalankanCari);
                inputCari.addEventListener('keydown', (e) => {
                    if (e.key === 'Enter') {
                        e.preventDefault();
                        jalankanCari();
                    }
                });
            }
        }

        async function muatTiketSaya(kodeManual = '') {
            pastikanModalTiketSaya();
            const tbody = document.getElementById('tabelTiketUser');
            if (!tbody) return;

            if (!kodeManual && (!currentUser || !currentUser.email || currentUser.role === 'Admin')) {
                tbody.innerHTML = `<tr><td colspan="5" style="text-align:center; padding:14px;">Masukkan <b>Kode Booking</b> di atas untuk mengecek tiket tamu, atau login untuk melihat semua riwayat akun.</td></tr>`;
                return;
            }

            tbody.innerHTML = `<tr><td colspan="5" style="text-align:center; padding:14px;">Memuat tiket...</td></tr>`;

            let query = _supabase.from('bookings').select('*').order('created_at', { ascending: false });
            if (kodeManual) {
                query = query.eq('kode_booking', kodeManual);
            } else {
                query = query.eq('email', currentUser.email);
            }

            const { data: tiketList, error } = await query;

            if (error || !tiketList || tiketList.length === 0) {
                tbody.innerHTML = `<tr><td colspan="5" style="text-align:center; padding:14px;">Data tiket tidak ditemukan.</td></tr>`;
                return;
            }

            tbody.innerHTML = '';
            tiketList.forEach((t) => {
                const statusTeks = String(t.status || '');
                const isACC = statusTeks.toLowerCase().includes('lunas') || statusTeks.toLowerCase().includes('acc');
                const isDitolak = statusTeks.toLowerCase().includes('tolak');

                let badgeStyle = 'background:#fef3c7; color:#d97706;';
                let labelStatus = `⏳ ${t.status}`;
                if (isACC) {
                    badgeStyle = 'background:#dcfce7; color:#15803d;';
                    labelStatus = `✅ Tervalidasi (${t.status})`;
                } else if (isDitolak) {
                    badgeStyle = 'background:#fee2e2; color:#dc2626;';
                    labelStatus = `❌ ${t.status}`;
                }

                const tr = document.createElement('tr');
                tr.style.borderBottom = '1px solid #e2e8f0';
                tr.innerHTML = `
                    <td style="padding:10px;"><strong>${t.kode_booking}</strong></td>
                    <td style="padding:10px;">${t.nama_wisata}<br><small style="color:#64748b;">${t.jumlah_orang} Orang</small></td>
                    <td style="padding:10px;">${t.tanggal_kunjungan || '-'}</td>
                    <td style="padding:10px;"><strong>Rp ${Number(t.total_bayar).toLocaleString('id-ID')}</strong></td>
                    <td style="padding:10px;"><span style="${badgeStyle} padding:4px 8px; border-radius:6px; font-weight:700; font-size:0.76rem; display:inline-block;">${labelStatus}</span></td>
                `;
                tbody.appendChild(tr);
            });
        }

        async function perbaruiBadgeNotifAdmin() {
            const btnAdmin = document.getElementById('btnOpenAdmin');
            if (!btnAdmin || !currentUser || currentUser.role !== 'Admin') return;

            const { count, error } = await _supabase
                .from('bookings')
                .select('*', { count: 'exact', head: true })
                .eq('status', 'Menunggu Verifikasi');

            const jumlahPending = (!error && count) ? count : 0;
            if (jumlahPending > 0) {
                btnAdmin.innerHTML = `📊 Admin <span style="background:#dc2626; color:#fff; padding:2px 7px; border-radius:999px; font-size:0.75rem; margin-left:4px;">${jumlahPending}</span>`;
            } else {
                btnAdmin.innerHTML = `📊 Admin`;
            }
        }

        function aktifkanRealtimeBookings() {
            if (bookingsRealtimeChannel) return;
            bookingsRealtimeChannel = _supabase
                .channel('bookings-realtime-sync')
                .on('postgres_changes', { event: '*', schema: 'public', table: 'bookings' }, () => {
                    if (currentUser && currentUser.role === 'Admin') {
                        perbaruiBadgeNotifAdmin();
                        const adminModalEl = document.getElementById('adminModal');
                        if (adminModalEl && adminModalEl.classList.contains('buka')) {
                            muatDataAdminDashboard();
                        }
                    }
                    const myTicketsModalEl = document.getElementById('myTicketsModal');
                    if (myTicketsModalEl && myTicketsModalEl.classList.contains('buka') && currentUser && currentUser.role !== 'Admin') {
                        muatTiketSaya();
                    }
                })
                .subscribe();
        }

        async function validasiBookingAdmin(bookingId, statusBaru) {
            const { error } = await _supabase
                .from('bookings')
                .update({ status: statusBaru })
                .eq('id', bookingId);

            if (error) {
                tampilkanNotif('Gagal memperbarui status pembayaran: ' + error.message, 'error');
                return;
            }

            tampilkanNotif(`Status pesanan diperbarui menjadi "${statusBaru}".`, 'success');
            await muatDataAdminDashboard();
            await perbaruiBadgeNotifAdmin();
        }

        async function muatDataAdminDashboard() {
            const tbody = document.getElementById('tabelDataBookingAdmin');
            const banner = document.getElementById('adminNotifBanner');
            if (!tbody) return;

            tbody.innerHTML = `<tr><td colspan="7" style="text-align:center; padding:14px;">Memuat data...</td></tr>`;

            const { data: bookings, error } = await _supabase
                .from('bookings')
                .select('*')
                .order('created_at', { ascending: false });

            if (error || !bookings || bookings.length === 0) {
                tbody.innerHTML = `<tr><td colspan="7" style="text-align:center; padding:14px;">Belum ada data pemesanan.</td></tr>`;
                if (banner) banner.textContent = '✅ Tidak ada antrean pembayaran.';
                return;
            }

            const totalPending = bookings.filter(b => b.status === 'Menunggu Verifikasi').length;
            if (banner) {
                if (totalPending > 0) {
                    banner.style.background = '#fef3c7';
                    banner.style.color = '#b45309';
                    banner.textContent = `🔔 ${totalPending} pembayaran baru menunggu validasi (ACC)!`;
                } else {
                    banner.style.background = '#dcfce7';
                    banner.style.color = '#15803d';
                    banner.textContent = '✅ Semua pembayaran sudah tervalidasi.';
                }
            }

            tbody.innerHTML = '';
            bookings.forEach((item, index) => {
                const isPending = item.status === 'Menunggu Verifikasi';
                const isDitolak = item.status === 'Ditolak';

                let badgeStyle = 'background:#dcfce7; color:#16a34a;';
                if (isPending) badgeStyle = 'background:#fef3c7; color:#d97706;';
                if (isDitolak) badgeStyle = 'background:#fee2e2; color:#dc2626;';

                const tr = document.createElement('tr');
                tr.style.borderBottom = '1px solid #e2e8f0';
                if (isPending) tr.style.background = '#fffbeb';

                tr.innerHTML = `
                    <td style="padding:10px;">${index + 1}</td>
                    <td style="padding:10px;"><strong>${item.kode_booking}</strong></td>
                    <td style="padding:10px;">${item.nama_pemesan}<br><small style="color:#64748b;">${item.no_hp}</small></td>
                    <td style="padding:10px;">${item.nama_wisata}<br><small style="color:#64748b;">${item.jumlah_orang} Orang · ${item.tanggal_kunjungan || '-'}</small></td>
                    <td style="padding:10px;"><strong>Rp ${Number(item.total_bayar).toLocaleString('id-ID')}</strong><br><small style="color:#64748b;">${item.metode_bayar || '-'}</small></td>
                    <td style="padding:10px;"><span style="${badgeStyle} padding:4px 8px; border-radius:6px; font-weight:bold; font-size:0.75rem; display:inline-block;">${item.status}</span></td>
                    <td style="padding:10px; text-align:center;">
                        ${isPending ? `
                            <button type="button" class="btn-acc-booking" data-id="${item.id}" style="background:#16a34a; color:#fff; border:none; padding:6px 10px; border-radius:6px; font-weight:600; font-size:0.78rem; cursor:pointer; margin-right:4px;">✅ ACC</button>
                            <button type="button" class="btn-tolak-booking" data-id="${item.id}" style="background:#dc2626; color:#fff; border:none; padding:6px 10px; border-radius:6px; font-weight:600; font-size:0.78rem; cursor:pointer;">❌ Tolak</button>
                        ` : `<span style="color:#64748b; font-size:0.8rem;">Tervalidasi</span>`}
                    </td>
                `;
                tbody.appendChild(tr);
            });

            tbody.querySelectorAll('.btn-acc-booking').forEach(btn => {
                btn.addEventListener('click', () => validasiBookingAdmin(btn.dataset.id, 'Lunas (ACC)'));
            });
            tbody.querySelectorAll('.btn-tolak-booking').forEach(btn => {
                btn.addEventListener('click', () => validasiBookingAdmin(btn.dataset.id, 'Ditolak'));
            });
        }

        document.addEventListener('click', (e) => {
            const targetOpen = e.target.closest('#btnOpenAdmin');
            const targetClose = e.target.closest('#closeAdminModal');
            const adminModalEl = document.getElementById('adminModal');

            if (targetOpen && adminModalEl) {
                adminModalEl.classList.add('buka');
                muatDataAdminDashboard();
            }

            if (targetClose && adminModalEl) {
                adminModalEl.classList.remove('buka');
            }

            const btnMyTickets = e.target.closest('#btnOpenMyTickets');
            const btnCloseMyTickets = e.target.closest('#closeMyTicketsModal');
            const modalMyTickets = document.getElementById('myTicketsModal');

            if (btnMyTickets) {
                pastikanModalTiketSaya();
                const modalEl = document.getElementById('myTicketsModal');
                if (modalEl) modalEl.classList.add('buka');
                muatTiketSaya();
            }

            if (btnCloseMyTickets && modalMyTickets) {
                modalMyTickets.classList.remove('buka');
            }

            const toggleBtn = e.target.closest('#chatbotToggle');
            const closeBtn = e.target.closest('#chatbotClose');
            const templateBtn = e.target.closest('#chatbotTemplates button[data-prompt]');
            const chatWin = document.getElementById('chatbotWindow');

            if (toggleBtn && chatWin) {
                chatWin.classList.toggle('buka');
            }

            if (closeBtn && chatWin) {
                chatWin.classList.remove('buka');
            }

            if (templateBtn) {
                if (chatWin) chatWin.classList.add('buka');
                const promptTeks = templateBtn.dataset.prompt;
                if (promptTeks) kirimPesanKeBot(promptTeks);
            }
        });

        // Chatbot UI Handler & Eskalasi CS Telegram
        const csSessionId = 'CS' + Math.floor(100000 + Math.random() * 900000);
        let csLastReplyId = 0;
        const csStartTime = Math.floor(Date.now() / 1000) - 10;
        let csPollingTimer = null;
        let csModeAktif = false;

        function escapeHtmlChat(teks) {
            return String(teks || '')
                .replace(/&/g, '&')
                .replace(/</g, '<')
                .replace(/>/g, '>')
                .replace(/"/g, '"');
        }

        function tambahBubbleChat(teks, pengirim = 'bot') {
            const msgContainer = document.getElementById('chatbotMessages');
            const div = document.createElement('div');
            div.className = `chat-bubble ${pengirim}`;
            div.innerHTML = teks.replace(/\n/g, '<br>');
            if (msgContainer) {
                msgContainer.appendChild(div);
                msgContainer.scrollTop = msgContainer.scrollHeight;
            }
            return div;
        }

        tambahBubbleChat(
            `Halo! Selamat datang di <strong>Lombok24jamSupport</strong> 🏝️. Silakan tanya seputar wisata Lombok atau jika ada kendala bisa langsung chat ke CS HUMAN 24 Jam.`
        );

        function apakahMasalahPembayaranAtauCS(pesanUser) {
            const q = String(pesanUser || '').toLowerCase();
            return /\b(bayar|pembayaran|transfer|qris|struk|kode booking|gagal bayar|salah transfer|belum masuk|verifikasi|cs|admin|manusia|komplain|lapor)\b/.test(q);
        }

        function akhiriSesiCS() {
            csModeAktif = false;
            if (csPollingTimer) {
                clearInterval(csPollingTimer);
                csPollingTimer = null;
            }
            tambahBubbleChat(
                `✅ Sesi dengan CS telah diakhiri. Sekarang kamu kembali terhubung dengan asisten AI <strong>Lombok24jamSupport</strong>.`,
                'bot'
            );
        }

        function tampilkanFormLaporCS(pesanAwal = '') {
            const msgContainer = document.getElementById('chatbotMessages');
            if (!msgContainer) return;

            const lama = document.getElementById('csReportBox');
            if (lama) lama.remove();

            const namaBawaan = (typeof currentUser !== 'undefined' && currentUser && currentUser.nama)
                ? currentUser.nama
                : '';

            const box = document.createElement('div');
            box.id = 'csReportBox';
            box.className = 'chat-bubble bot';
            box.style.cssText = 'background:#fffbeb; border-left:4px solid #f59e0b; color:#0f172a;';
            box.innerHTML = `
                <div><strong>Silahkan Anda Jelaskan Keluhan Yang Dialami</strong></div>
                <div style="font-size:0.82rem; color:#475569; margin:4px 0 8px;">Sesi: <strong>#${csSessionId}</strong> · Pesan akan diteruskan ke CS di Telegram dan balasannya muncul di sini.</div>
                <input type="text" id="csInputNama" value="${escapeHtmlChat(namaBawaan)}" placeholder="Nama kamu" style="width:100%; padding:7px 9px; margin-bottom:6px; border:1px solid #cbd5e1; border-radius:6px; font-size:0.85rem; box-sizing:border-box;">
                <textarea id="csInputPesan" rows="2" placeholder="Tulis kendala pembayaran, kode booking, atau pertanyaan ke CS..." style="width:100%; padding:7px 9px; margin-bottom:8px; border:1px solid #cbd5e1; border-radius:6px; font-size:0.85rem; box-sizing:border-box;">${escapeHtmlChat(pesanAwal)}</textarea>
                <button type="button" id="btnKirimKeCSTelegram" style="background:#0284c7; color:#fff; border:none; padding:7px 12px; border-radius:6px; font-weight:bold; font-size:0.84rem; cursor:pointer; width:100%;">📨 Kirim Laporan ke CS Telegram</button>
                <div id="csStatusKirim" style="font-size:0.8rem; margin-top:6px;"></div>
            `;

            msgContainer.appendChild(box);
            msgContainer.scrollTop = msgContainer.scrollHeight;

            const btnKirim = document.getElementById('btnKirimKeCSTelegram');
            if (btnKirim) {
                btnKirim.addEventListener('click', kirimLaporanCSTelegram);
            }
        }

        async function tarikBalasanCSTelegram() {
            try {
                const params = new URLSearchParams({
                    sessionId: csSessionId,
                    after: String(csLastReplyId),
                    since: String(csStartTime)
                });
                const res = await fetch(`/api/cs-telegram?${params.toString()}`);
                if (!res.ok) return;
                const data = await res.json();
                if (!Array.isArray(data.replies) || data.replies.length === 0) return;

                data.replies.forEach((rep) => {
                    if (rep.id > csLastReplyId) {
                        csLastReplyId = rep.id;
                    }
                    tambahBubbleChat(
                        `<strong>👨‍💼 CS Lombok24jamSupport:</strong><br>${escapeHtmlChat(rep.text)}`,
                        'bot'
                    );
                });
            } catch (err) {
                console.error('Gagal menarik balasan CS:', err);
            }
        }

        function mulaiPollingBalasanCS() {
            if (csPollingTimer) return;
            tarikBalasanCSTelegram();
            csPollingTimer = setInterval(tarikBalasanCSTelegram, 4000);
        }

        async function kirimPesanLanjutanKeCS(pesanUser) {
            const namaUser = (typeof currentUser !== 'undefined' && currentUser && currentUser.nama)
                ? currentUser.nama
                : (document.getElementById('csInputNama')?.value || 'Pengunjung').trim();

            try {
                const res = await fetch('/api/cs-telegram', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        sessionId: csSessionId,
                        nama: namaUser,
                        message: pesanUser
                    })
                });

                const rawText = await res.text();
                let data = {};
                if (rawText) {
                    try {
                        data = JSON.parse(rawText);
                    } catch {
                        throw new Error(
                            res.status === 405
                                ? 'Jalankan lewat vercel dev atau URL Vercel (Live Server tidak menjalankan /api/cs-telegram)'
                                : `Respons server tidak valid (HTTP ${res.status})`
                        );
                    }
                }

                if (!res.ok || !data.ok) {
                    throw new Error(data.error || `Gagal mengirim (HTTP ${res.status})`);
                }
            } catch (err) {
                tambahBubbleChat(`⚠️ Gagal meneruskan pesan ke CS: ${escapeHtmlChat(err.message)}`, 'bot');
            }
        }

        async function kirimLaporanCSTelegram() {
            const namaEl = document.getElementById('csInputNama');
            const pesanEl = document.getElementById('csInputPesan');
            const statusEl = document.getElementById('csStatusKirim');
            const btnKirim = document.getElementById('btnKirimKeCSTelegram');

            const nama = (namaEl?.value || 'Pengunjung').trim();
            const message = (pesanEl?.value || '').trim();

            if (!message) {
                if (statusEl) {
                    statusEl.style.color = '#dc2626';
                    statusEl.textContent = 'Isi dulu detail masalah atau kode booking kamu.';
                }
                return;
            }

            if (btnKirim) {
                btnKirim.disabled = true;
                btnKirim.textContent = 'Menghubungkan ke CS...';
            }
            if (statusEl) {
                statusEl.style.color = '#334155';
                statusEl.textContent = 'Mengirim pesan ke Telegram CS...';
            }

            try {
                const res = await fetch('/api/cs-telegram', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        sessionId: csSessionId,
                        nama,
                        message
                    })
                });

                const rawText = await res.text();
                let data = {};
                if (rawText) {
                    try {
                        data = JSON.parse(rawText);
                    } catch {
                        throw new Error(
                            res.status === 405
                                ? 'Jalankan lewat vercel dev atau URL Vercel (Live Server tidak menjalankan /api/cs-telegram)'
                                : `Respons server tidak valid (HTTP ${res.status})`
                        );
                    }
                }

                if (!res.ok || !data.ok) {
                    throw new Error(data.error || `Gagal mengirim (HTTP ${res.status})`);
                }

                const boxForm = document.getElementById('csReportBox');
                if (boxForm) boxForm.remove();

                csModeAktif = true;
                tambahBubbleChat(escapeHtmlChat(message), 'user');
                tambahBubbleChat(
                    `✅ Terhubung dengan CS (<strong>#${csSessionId}</strong>). Silakan lanjut balas langsung lewat kolom chat di bawah.<br>` +
                    `<button type="button" onclick="akhiriSesiCS()" style="margin-top:6px; background:#64748b; color:#fff; border:none; padding:4px 10px; border-radius:6px; font-size:0.78rem; cursor:pointer;">Selesai & Kembali ke AI</button>`,
                    'bot'
                );

                mulaiPollingBalasanCS();
            } catch (err) {
                console.error(err);
                if (statusEl) {
                    statusEl.style.color = '#dc2626';
                    statusEl.textContent = `❌ ${err.message}`;
                }
            } finally {
                if (btnKirim) {
                    btnKirim.disabled = false;
                    btnKirim.textContent = '📨 Kirim Laporan ke CS Telegram';
                }
            }
        }

        function kumpulkanKonteksLengkapWeb() {
            const infoUmumWeb = Array.from(document.querySelectorAll('#tentang p, .hero p'))
                .map(el => el.textContent.trim())
                .filter(Boolean)
                .slice(0, 5)
                .join(' ');

            const infoLayanan = [
                '=== INFORMASI LAYANAN & FITUR WEBSITE WISATA LOMBOK ===',
                infoUmumWeb ? `Tentang Website: ${infoUmumWeb}` : '',
                '1. Pemesanan Tiket Online: Klik kartu wisata atau tombol "Lihat Detail & Booking" -> klik tombol Booking -> isi Nama, No HP, Email, Tanggal Kunjungan, Jumlah Orang, Pilihan Kendaraan, dan Metode Pembayaran -> otomatis mendapat Kode Booking (format LMB-xxxxxx) dan struk digital.',
                '2. Metode Pembayaran Tersedia: QRIS Nusantara (NMID: ID1026384920194), Transfer Bank BCA (0561892341 a.n. Wisata Alam Lombok), dan E-Wallet GoPay/OVO/Dana (0812-3456-7890 a.n. Wisata Alam Lombok).',
                '3. Cek Status Tiket & Pembayaran: Klik tombol "Cek Tiket" (untuk tamu menggunakan Kode Booking LMB-xxxxxx) atau "Tiket Saya" (untuk pengguna yang login). Status tiket terdiri dari: Menunggu Verifikasi, Lunas (ACC), atau Ditolak.',
                '4. Akun Pengguna: Pengunjung bisa daftar/login menggunakan email & password serta reset password via email.',
                '5. Bantuan CS Human 24 Jam: Jika ada kendala pembayaran, transfer, atau butuh bantuan admin langsung, pengguna dapat terhubung ke CS Human via Telegram langsung dari jendela chat ini.'
            ].filter(Boolean).join('\n');

            const katalogWisata = daftarWisataData.map(w =>
                `[ID:${w.id}] ${w.nama} | Kategori: ${w.kategoriLabel} | Lokasi: ${w.lokasiTeks} | Jam Buka: ${w.jamBuka} | Harga Dasar: Rp ${w.hargaDasar.toLocaleString('id-ID')} | Rincian Tiket: ${w.tiketList.join('; ')} | Fasilitas: ${w.fasilitas.join(', ') || '-'} | Deskripsi: ${w.deskripsi}`
            ).join('\n');

            return `${infoLayanan}\n\n=== DAFTAR DESTINASI WISATA LOMBOK ===\n${katalogWisata}`;
        }

        function jawabDariKatalogLokal(pesanUser) {
            const tombolCS = `<button type="button" onclick="tampilkanFormLaporCS(${JSON.stringify(pesanUser)})" style="margin-top:8px; background:#0284c7; color:#fff; border:none; padding:6px 10px; border-radius:6px; cursor:pointer; font-weight:bold; font-size:0.82rem;">🚨 Lapor ke CS Telegram</button>`;

            if (!Array.isArray(window.daftarWisataData) || window.daftarWisataData.length === 0) {
                return `Sabar ya kak, katalog wisatanya lagi dimuat. Coba ulangi sebentar lagi ya!${tombolCS}`;
            }

            const q = String(pesanUser || '').toLowerCase();

            const buatKartuWisata = (w, tampilkanTiketPenuh = false) =>
                `<div class="chat-rek-item" style="background:#f8f9fa; padding:10px; border-radius:8px; margin-top:8px; border-left:4px solid #ffa62b;">` +
                `<strong>🏝️ ${w.nama}</strong> (${w.kategoriLabel})<br>` +
                `📍 ${w.lokasiTeks}<br>` +
                (tampilkanTiketPenuh
                    ? `🕒 Jam Buka: ${w.jamBuka}<br>💰 <strong>Tiket:</strong> ${w.tiketList.join('; ')}<br>`
                    : `💰 <strong>Tiket:</strong> ${w.tiketList[0]}<br>`) +
                `✨ <em>${w.deskripsi}</em><br>` +
                `<button type="button" class="btn-chat-visit" data-id="${w.id}" onclick="bukaWisataDariChat(${w.id})" style="margin-top:6px; background:#ffa62b; color:#fff; border:none; padding:6px 12px; border-radius:6px; cursor:pointer; font-weight:bold;">🔍 Lihat Detail & Booking →</button>` +
                `</div>`;

            if (/\b(booking|pesan|cara|fitur|website|web|metode|cek tiket)\b/.test(q)) {
                return (
                    `Berikut panduan layanan di <strong>Wisata Alam Lombok</strong>:<br>` +
                    `1️⃣ <strong>Booking Tiket:</strong> Klik destinasi pilihanmu → klik <em>Booking</em> → isi data pengunjung, tanggal, dan metode pembayaran (<strong>QRIS, Transfer BCA, atau E-Wallet</strong>) untuk mendapat Kode Booking <code>LMB-xxxxxx</code>.<br>` +
                    `2️⃣ <strong>Cek Tiket:</strong> Gunakan tombol <em>Cek Tiket</em> di menu atas dengan Kode Booking kamu.<br>` +
                    `3️⃣ <strong>Kendala Pembayaran:</strong> Klik tombol di bawah untuk terhubung langsung ke CS Telegram.${tombolCS}`
                );
            }

            let batasBudget = null;
            const matchRibuan = q.match(/(\d+)\s*(rb|ribu|k)\b/);
            const matchAngkaPenuh = q.match(/rp\s*([\d.]+)|(\d{4,7})/);
            if (matchRibuan) {
                batasBudget = parseInt(matchRibuan[1], 10) * 1000;
            } else if (matchAngkaPenuh) {
                const angkaBersih = (matchAngkaPenuh[1] || matchAngkaPenuh[2] || '').replace(/\./g, '');
                if (angkaBersih) batasBudget = parseInt(angkaBersih, 10);
            }

            const kategoriDicari = daftarWisataData.find((w) => q.includes(w.kategoriLabel.toLowerCase()))?.kategoriLabel || null;

            if (batasBudget && !Number.isNaN(batasBudget)) {
                const hasilBudget = daftarWisataData.filter((w) => {
                    const masukBudget = (w.hargaDasar || 0) <= batasBudget;
                    const masukKategori = !kategoriDicari || w.kategoriLabel.toLowerCase() === kategoriDicari.toLowerCase();
                    return masukBudget && masukKategori;
                });

                if (hasilBudget.length > 0) {
                    const kartuBudget = hasilBudget.slice(0, 3).map((w) => buatKartuWisata(w, false)).join('');
                    const labelKat = kategoriDicari ? ` wisata <strong>${kategoriDicari}</strong>` : ' destinasi';
                    return `Dengan budget <strong>Rp ${batasBudget.toLocaleString('id-ID')}</strong>, ini rekomendasi${labelKat} yang cocok:${kartuBudget}`;
                }
            }

            const kataUmum = ['pantai', 'bukit', 'gunung', 'danau', 'air', 'terjun', 'wisata', 'lombok', 'tanjung', 'batu'];
            const cocokNama = daftarWisataData.filter((w) =>
                q.includes(w.nama.toLowerCase()) ||
                w.nama.toLowerCase().split(' ').some((kata) => kata.length > 3 && !kataUmum.includes(kata) && q.includes(kata))
            );

            if (cocokNama.length > 0) {
                return `Ini detail lengkap buat <strong>${cocokNama[0].nama}</strong>, kak:${buatKartuWisata(cocokNama[0], true)}`;
            }

            if (kategoriDicari) {
                const cocokKat = daftarWisataData.filter((w) => w.kategoriLabel.toLowerCase() === kategoriDicari.toLowerCase());
                const kartuKat = cocokKat.slice(0, 3).map((w) => buatKartuWisata(w, false)).join('');
                return `Ini rekomendasi wisata <strong>${kategoriDicari}</strong> terbaik di Lombok:${kartuKat}`;
            }

            const saranUmum = daftarWisataData.slice(0, 3).map((w) => buatKartuWisata(w, false)).join('');
            return `Ini beberapa rekomendasi destinasi seru di Lombok yang bisa kamu kunjungi:${saranUmum}`;
        }

        async function kirimPesanKeBot(pesanUser) {
            tambahBubbleChat(pesanUser, 'user');
            riwayatChat.push({ role: 'user', text: pesanUser });

            if (csModeAktif) {
                await kirimPesanLanjutanKeCS(pesanUser);
                return;
            }

            if (apakahMasalahPembayaranAtauCS(pesanUser)) {
                tambahBubbleChat(
                    `Untuk kendala pembayaran atau bantuan langsung dari tim kami, silakan kirim laporan lewat formulir CS Telegram di bawah ini:`,
                    'bot'
                );
                tampilkanFormLaporCS(pesanUser);
                return;
            }

            const bubbleLoading = tambahBubbleChat('<em>⏳ Sedang mengetik...</em>', 'bot');
            const msgContainer = document.getElementById('chatbotMessages');

            try {
                const konteksLengkap = kumpulkanKonteksLengkapWeb();

                const res = await fetch('/api/chat', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        message: pesanUser,
                        history: riwayatChat.slice(-6),
                        context: konteksLengkap,
                        katalog: konteksLengkap
                    })
                });

                const contentType = res.headers.get('content-type') || '';
                const data = contentType.includes('application/json') ? await res.json() : {};

                if (res.ok && data.reply) {
                    bubbleLoading.innerHTML = data.reply.replace(/\n/g, '<br>');
                    riwayatChat.push({ role: 'model', text: data.reply });
                    if (typeof data.auto_focus_id === 'number') {
                        fokusKeKartuWisata(data.auto_focus_id);
                    }
                    if (msgContainer) msgContainer.scrollTop = msgContainer.scrollHeight;
                    return;
                }

                bubbleLoading.innerHTML = jawabDariKatalogLokal(pesanUser);
                if (msgContainer) msgContainer.scrollTop = msgContainer.scrollHeight;
            } catch (err) {
                console.error(err);
                bubbleLoading.innerHTML = jawabDariKatalogLokal(pesanUser);
                if (msgContainer) msgContainer.scrollTop = msgContainer.scrollHeight;
            }
        }

        window.bukaWisataDariChat = function (id) {
            const numericId = parseInt(id, 10);
            if (Number.isNaN(numericId)) return;

            const chatWin = document.getElementById('chatbotWindow');
            if (chatWin) chatWin.classList.remove('buka');

            if (typeof fokusKeKartuWisata === 'function') {
                fokusKeKartuWisata(numericId);
            }
            if (typeof bukaModalDetail === 'function') {
                bukaModalDetail(numericId);
            }
        };

        document.addEventListener('click', function (e) {
            const btn = e.target.closest('.btn-chat-visit');
            if (!btn) return;

            e.preventDefault();
            e.stopPropagation();

            let id = btn.getAttribute('data-id');
            if (!id) {
                const onclickAttr = btn.getAttribute('onclick') || '';
                const match = onclickAttr.match(/(\d+)/);
                if (match) id = match[1];
            }

            if (id !== null && id !== undefined) {
                window.bukaWisataDariChat(id);
            }
        });

        document.addEventListener('submit', (e) => {
            const formEl = e.target.closest('#chatbotForm');
            if (!formEl) return;
            e.preventDefault();
            const inputEl = document.getElementById('chatbotInput');
            if (!inputEl) return;
            const teks = inputEl.value.trim();
            if (!teks) return;
            inputEl.value = '';
            kirimPesanKeBot(teks);
        });

        // 9. SLIDESHOW HERO & ANIMASI ANGKA KATEGORI
        const slide = document.querySelectorAll('.slide');
        const titik = document.getElementById('titik');
        const keterangan = document.getElementById('keterangan');
        let aktif = 0, timer;

        if (slide.length > 0 && titik) {
            slide.forEach((s, i) => {
                const t = document.createElement('button');
                t.setAttribute('aria-label', 'Foto ' + (i + 1));
                t.addEventListener('click', () => { tampil(i); mulai(); });
                titik.appendChild(t);
            });
        }

        function tampil(i) {
            aktif = i;
            slide.forEach((s, n) => s.classList.toggle('aktif', n === i));
            const btns = titik ? titik.querySelectorAll('button') : [];
            btns.forEach((t, n) => t.classList.toggle('aktif', n === i));
            if (keterangan) keterangan.textContent = slide[i].dataset.nama;
        }

        function mulai() {
            clearInterval(timer);
            timer = setInterval(() => tampil((aktif + 1) % slide.length), 5500);
        }
        if (slide.length > 0) {
            tampil(0);
            mulai();
        }

        const pengamat = new IntersectionObserver((daftar) => {
            daftar.forEach((x) => {
                if (!x.isIntersecting) return;
                const el = x.target, tujuan = Number(el.dataset.angka);
                let n = 0;
                const t = setInterval(() => {
                    n++;
                    el.textContent = n;
                    if (n >= tujuan) clearInterval(t);
                }, 110);
                pengamat.unobserve(el);
            });
        }, { threshold: 0.6 });

        document.querySelectorAll('.kategori-info b').forEach((b) => {
            b.textContent = 0;
            pengamat.observe(b);
        });

        /* ===== AUTO QR CODE UNTUK METODE QRIS ===== */
        (function () {
            const paymentBox = document.getElementById('paymentInstructionBox');
            const totalEl = document.getElementById('bookTotalHarga');
            const subtitleEl = document.getElementById('bookingSubtitle');
            const btnOpenBooking = document.getElementById('btnOpenBooking');
            const inputJumlah = document.getElementById('bookJumlah');
            const selectKendaraan = document.getElementById('bookKendaraan');

            if (!paymentBox || !totalEl) return;

            // Buat container sibling agar tidak bentrok dengan innerHTML bawaan script.js
            let qrBox = document.getElementById('qrisAutoContainer');
            if (!qrBox) {
                qrBox = document.createElement('div');
                qrBox.id = 'qrisAutoContainer';
                qrBox.className = 'qris-auto-box sembunyi';
                qrBox.innerHTML = `
                    <span class="qris-badge">Scan QRIS</span>
                    <div class="qris-frame">
                        <img id="qrisAutoImg" alt="Kode QRIS Pembayaran" loading="lazy">
                    </div>
                    <p class="qris-nominal" id="qrisAutoNominal"></p>
                    <p class="qris-caption">Silahkan Transfer Sesuai Nominal</p>
                    <p class="qris-error sembunyi" id="qrisAutoError">QR gagal dimuat. Periksa koneksi internet.</p>
                `;
                paymentBox.insertAdjacentElement('afterend', qrBox);
            }

            const qrImg = document.getElementById('qrisAutoImg');
            const qrNominal = document.getElementById('qrisAutoNominal');
            const qrError = document.getElementById('qrisAutoError');

            qrImg.addEventListener('error', () => {
                qrError.classList.remove('sembunyi');
            });
            qrImg.addEventListener('load', () => {
                qrError.classList.add('sembunyi');
            });

            let timer = null;
            function scheduleUpdate() {
                clearTimeout(timer);
                timer = setTimeout(updateQrisOtomatis, 120);
            }

            function updateQrisOtomatis() {
                const metode = document.querySelector('input[name="metodeBayar"]:checked');
                const isQris = metode && metode.value.toLowerCase().includes('qris');

                if (!isQris) {
                    qrBox.classList.add('sembunyi');
                    return;
                }

                const totalText = (totalEl.textContent || 'Rp 0').trim();
                const wisataNama = (subtitleEl?.textContent || 'Wisata Lombok').trim();
                const detailRowText = (paymentBox.querySelector('.payment-detail-row')?.innerText || '')
                    .replace(/\s*Salin\s*/gi, '')
                    .replace(/\s+/g, ' ')
                    .trim();

                const payload = `${detailRowText || 'WISATA LOMBOK'} | ${wisataNama} | TOTAL: ${totalText}`;

                qrNominal.textContent = `Total: ${totalText}`;
                qrBox.classList.remove('sembunyi');

                if (qrBox.dataset.lastPayload !== payload) {
                    qrBox.dataset.lastPayload = payload;
                    qrError.classList.add('sembunyi');
                    qrImg.src = `https://api.qrserver.com/v1/create-qr-code/?size=200x200&margin=6&data=${encodeURIComponent(payload)}`;
                }
            }

            document.querySelectorAll('input[name="metodeBayar"]').forEach((radio) => {
                radio.addEventListener('change', scheduleUpdate);
            });
            if (inputJumlah) inputJumlah.addEventListener('input', scheduleUpdate);
            if (selectKendaraan) selectKendaraan.addEventListener('change', scheduleUpdate);
            if (btnOpenBooking) btnOpenBooking.addEventListener('click', scheduleUpdate);

            // Pantau perubahan nominal & isi kotak pembayaran dari script.js utama
            const observer = new MutationObserver(scheduleUpdate);
            observer.observe(totalEl, { childList: true, characterData: true, subtree: true });
            observer.observe(paymentBox, { childList: true, subtree: true });

            updateQrisOtomatis();
        })();

        /* ===== SYNC MINI-CARD DESTINASI & STICKY CHECKOUT MODAL ===== */
        (function () {
            const viewBooking = document.getElementById('viewBookingForm');
            const modalBox = viewBooking?.closest('.modal-box');
            const scrollBody = document.getElementById('bookingScrollBody');

            const detailImg = document.getElementById('detailImg');
            const detailKategori = document.getElementById('detailKategori');
            const detailTiket = document.getElementById('detailTiket');

            const thumbImg = document.getElementById('bookingDestThumb');
            const thumbFallback = document.getElementById('bookingDestFallback');
            const katEl = document.getElementById('bookingDestKategori');
            const priceWrap = document.getElementById('bookingDestPriceWrap');
            const priceLabel = document.getElementById('bookingDestPriceLabel');
            const priceEl = document.getElementById('bookingDestPrice');
            const priceUnit = document.getElementById('bookingDestPriceUnit');

            const totalEl = document.getElementById('bookTotalHarga');
            const inputJumlah = document.getElementById('bookJumlah');
            const selectKendaraan = document.getElementById('bookKendaraan');
            const btnOpenBooking = document.getElementById('btnOpenBooking');

            if (!viewBooking || !modalBox || !thumbImg) return;

            thumbImg.addEventListener('error', () => {
                thumbImg.classList.add('sembunyi');
                if (thumbFallback) thumbFallback.classList.remove('sembunyi');
            });

            thumbImg.addEventListener('load', () => {
                if (thumbImg.getAttribute('src')) {
                    thumbImg.classList.remove('sembunyi');
                    if (thumbFallback) thumbFallback.classList.add('sembunyi');
                }
            });

            function parseFirstRupiah(text) {
                if (!text) return null;
                const lower = String(text).toLowerCase();
                if (lower.includes('gratis') || /\brp\s*0\b/.test(lower)) return 0;
                const match = String(text).match(/rp\.?\s*([\d.]+)/i);
                if (!match) return null;
                const num = parseInt(match[1].replace(/\./g, ''), 10);
                return Number.isFinite(num) ? num : null;
            }

            function hitungEstimasiPerOrang() {
                // Prioritas 1: hitung balik dari total kalkulasi script.js utama agar 100% sinkron
                const total = parseFirstRupiah(totalEl?.textContent);
                const kendaraan = parseInt(selectKendaraan?.value || '0', 10);
                const jumlah = Math.max(1, parseInt(inputJumlah?.value || '1', 10));

                if (total !== null && Number.isFinite(kendaraan) && total >= kendaraan) {
                    return Math.round((total - kendaraan) / jumlah);
                }

                // Fallback: ambil angka pertama dari daftar tiket di halaman detail
                if (detailTiket) {
                    const items = detailTiket.querySelectorAll('li');
                    for (const li of items) {
                        const val = parseFirstRupiah(li.textContent);
                        if (val !== null) return val;
                    }
                }

                return null;
            }

            function syncBookingHeader() {
                // 1. Thumbnail foto destinasi
                const src = detailImg?.getAttribute('src') || '';
                if (src && thumbImg.getAttribute('src') !== src) {
                    thumbImg.src = src;
                    thumbImg.alt = (document.getElementById('bookingSubtitle')?.textContent || 'Destinasi Wisata').trim();
                } else if (!src) {
                    thumbImg.classList.add('sembunyi');
                    if (thumbFallback) thumbFallback.classList.remove('sembunyi');
                }

                // 2. Kategori
                if (katEl) {
                    const kat = (detailKategori?.textContent || '').trim();
                    katEl.textContent = kat || 'Wisata';
                }

                // 3. Estimasi harga tiket per orang
                const perOrang = hitungEstimasiPerOrang();
                if (priceWrap && priceEl && priceLabel && priceUnit) {
                    if (perOrang === null) {
                        priceWrap.classList.add('sembunyi');
                    } else {
                        priceWrap.classList.remove('sembunyi');
                        if (perOrang === 0) {
                            priceWrap.classList.add('gratis');
                            priceLabel.textContent = 'Tiket Masuk';
                            priceEl.textContent = 'Gratis';
                            priceUnit.classList.add('sembunyi');
                        } else {
                            priceWrap.classList.remove('gratis');
                            priceLabel.textContent = 'Est. Tiket';
                            priceEl.textContent = `Rp ${perOrang.toLocaleString('id-ID')}`;
                            priceUnit.classList.remove('sembunyi');
                        }
                    }
                }
            }

            let timer = null;
            function scheduleSync() {
                clearTimeout(timer);
                timer = setTimeout(syncBookingHeader, 80);
            }

            let wasHidden = viewBooking.classList.contains('sembunyi');
            function syncModalMode() {
                const isHidden = viewBooking.classList.contains('sembunyi');
                modalBox.classList.toggle('booking-mode-aktif', !isHidden);

                if (wasHidden && !isHidden) {
                    if (scrollBody) scrollBody.scrollTop = 0;
                    modalBox.scrollTop = 0;
                    syncBookingHeader();
                    scheduleSync();
                }
                wasHidden = isHidden;
            }

            const viewObserver = new MutationObserver(syncModalMode);
            viewObserver.observe(viewBooking, { attributes: true, attributeFilter: ['class'] });

            const dataObserver = new MutationObserver(scheduleSync);
            if (totalEl) dataObserver.observe(totalEl, { childList: true, characterData: true, subtree: true });
            if (detailKategori) dataObserver.observe(detailKategori, { childList: true, characterData: true, subtree: true });
            if (detailImg) dataObserver.observe(detailImg, { attributes: true, attributeFilter: ['src'] });
            if (detailTiket) dataObserver.observe(detailTiket, { childList: true, subtree: true });

            if (inputJumlah) inputJumlah.addEventListener('input', scheduleSync);
            if (selectKendaraan) selectKendaraan.addEventListener('change', scheduleSync);
            if (btnOpenBooking) btnOpenBooking.addEventListener('click', scheduleSync);

            syncModalMode();
            syncBookingHeader();
        })();


/* ===== SUB-PILIHAN TRANSFER BANK & E-WALLET + LOGO ===== */
(function () {
    const paymentBox = document.getElementById('paymentInstructionBox');
    const totalEl = document.getElementById('bookTotalHarga');
    const inputJumlah = document.getElementById('bookJumlah');
    const selectKendaraan = document.getElementById('bookKendaraan');

    if (!paymentBox || !totalEl) return;

    // Data rekening / nomor e-wallet (silakan ganti nomor sesuai rekening asli kamu)
    const PROVIDERS = {
        bank: [
            {
                id: 'bca',
                name: 'BCA',
                label: 'Bank BCA',
                number: '0561892341',
                holder: 'Wisata Alam Lombok',
                logo: `<svg viewBox="0 0 88 28" xmlns="http://www.w3.org/2000/svg"><rect width="88" height="28" rx="6" fill="#0060AF"/><text x="44" y="19" text-anchor="middle" fill="#fff" font-family="Arial,sans-serif" font-weight="900" font-size="14" letter-spacing="1.5">BCA</text></svg>`
            },
            {
                id: 'bri',
                name: 'BRI',
                label: 'Bank BRI',
                number: '003401029384502',
                holder: 'Wisata Alam Lombok',
                logo: `<svg viewBox="0 0 88 28" xmlns="http://www.w3.org/2000/svg"><rect width="88" height="28" rx="6" fill="#00529C"/><text x="44" y="19" text-anchor="middle" fill="#fff" font-family="Arial,sans-serif" font-weight="900" font-size="14" letter-spacing="1.5">BRI</text></svg>`
            },
            {
                id: 'mandiri',
                name: 'Mandiri',
                label: 'Bank Mandiri',
                number: '1610009876543',
                holder: 'Wisata Alam Lombok',
                logo: `<svg viewBox="0 0 88 28" xmlns="http://www.w3.org/2000/svg"><rect width="88" height="28" rx="6" fill="#003D79"/><path d="M0 22 Q44 16 88 22 L88 28 L0 28 Z" fill="#FDB913"/><text x="44" y="17" text-anchor="middle" fill="#fff" font-family="Arial,sans-serif" font-weight="800" font-size="11.5" letter-spacing="0.5">mandiri</text></svg>`
            },
            {
                id: 'bni',
                name: 'BNI',
                label: 'Bank BNI',
                number: '0897654321',
                holder: 'Wisata Alam Lombok',
                logo: `<svg viewBox="0 0 88 28" xmlns="http://www.w3.org/2000/svg"><rect width="88" height="28" rx="6" fill="#005E6A"/><rect x="0" y="22" width="88" height="6" rx="0" fill="#F15A23"/><text x="44" y="18" text-anchor="middle" fill="#fff" font-family="Arial,sans-serif" font-weight="900" font-size="14" letter-spacing="1.5">BNI</text></svg>`
            }
        ],
        ewallet: [
            {
                id: 'dana',
                name: 'DANA',
                label: 'DANA',
                number: '081234567890',
                holder: 'Wisata Alam Lombok',
                logo: `<svg viewBox="0 0 88 28" xmlns="http://www.w3.org/2000/svg"><rect width="88" height="28" rx="6" fill="#118EEA"/><text x="44" y="19" text-anchor="middle" fill="#fff" font-family="Arial,sans-serif" font-weight="900" font-size="13" letter-spacing="1">DANA</text></svg>`
            },
            {
                id: 'gopay',
                name: 'GoPay',
                label: 'GoPay',
                number: '081234567890',
                holder: 'Wisata Alam Lombok',
                logo: `<svg viewBox="0 0 88 28" xmlns="http://www.w3.org/2000/svg"><rect width="88" height="28" rx="6" fill="#00AED6"/><text x="44" y="19" text-anchor="middle" fill="#fff" font-family="Arial,sans-serif" font-weight="900" font-size="12.5" letter-spacing="0.5">gopay</text></svg>`
            },
            {
                id: 'ovo',
                name: 'OVO',
                label: 'OVO',
                number: '081234567890',
                holder: 'Wisata Alam Lombok',
                logo: `<svg viewBox="0 0 88 28" xmlns="http://www.w3.org/2000/svg"><rect width="88" height="28" rx="6" fill="#4C3494"/><text x="44" y="19" text-anchor="middle" fill="#fff" font-family="Arial,sans-serif" font-weight="900" font-size="14" letter-spacing="1.5">OVO</text></svg>`
            },
            {
                id: 'shopeepay',
                name: 'ShopeePay',
                label: 'ShopeePay',
                number: '081234567890',
                holder: 'Wisata Alam Lombok',
                logo: `<svg viewBox="0 0 88 28" xmlns="http://www.w3.org/2000/svg"><rect width="88" height="28" rx="6" fill="#EE4D2D"/><text x="44" y="18" text-anchor="middle" fill="#fff" font-family="Arial,sans-serif" font-weight="800" font-size="10.5">ShopeePay</text></svg>`
            }
        ]
    };

    const state = {
        bank: 'bca',
        ewallet: 'dana'
    };

    // Container sibling tepat setelah #paymentInstructionBox
    let picker = document.getElementById('providerPickerContainer');
    if (!picker) {
        picker = document.createElement('div');
        picker.id = 'providerPickerContainer';
        picker.className = 'provider-picker sembunyi';
        paymentBox.insertAdjacentElement('afterend', picker);
    }

    function getActiveMode() {
        const checked = document.querySelector('input[name="metodeBayar"]:checked');
        if (!checked) return null;
        const val = checked.value.toLowerCase();
        if (val.includes('transfer bank') || val.includes('bank')) return 'bank';
        if (val.includes('e-wallet') || val.includes('ewallet')) return 'ewallet';
        return null;
    }

    function renderProviderPicker() {
        const mode = getActiveMode();
        if (!mode) {
            picker.classList.add('sembunyi');
            paymentBox.classList.remove('sembunyi');
            return;
        }

        // Sembunyikan kotak instruksi statis lama agar tidak dobel
        paymentBox.classList.add('sembunyi');
        picker.classList.remove('sembunyi');

        const list = PROVIDERS[mode];
        const selectedId = state[mode];
        const active = list.find((p) => p.id === selectedId) || list[0];
        const totalText = (totalEl.textContent || 'Rp 0').trim();
        const title = mode === 'bank' ? 'Pilih Bank Tujuan Transfer' : 'Pilih E-Wallet Tujuan';
        const copyLabel = mode === 'bank' ? 'No. Rekening' : 'No. E-Wallet';

        picker.innerHTML = `
            <p class="provider-picker-title">${title}</p>
            <div class="provider-grid">
                ${list.map((item) => `
                    <button type="button" class="provider-card ${item.id === active.id ? 'aktif' : ''}" data-provider-id="${item.id}">
                        <span class="provider-logo">${item.logo}</span>
                        <span>${item.name}</span>
                    </button>
                `).join('')}
            </div>
            <div class="provider-detail-card">
                <div class="provider-detail-head">
                    <span><strong>${active.label}</strong> · a.n. ${active.holder}</span>
                    <span>${copyLabel}</span>
                </div>
                <div class="payment-detail-row">
                    <span>${active.number} · <strong>${totalText}</strong></span>
                    <button type="button" class="btn-copy-rek" id="btnCopyProviderNumber">Salin</button>
                </div>
            </div>
        `;

        picker.querySelectorAll('.provider-card').forEach((btn) => {
            btn.addEventListener('click', () => {
                state[mode] = btn.getAttribute('data-provider-id');
                renderProviderPicker();
            });
        });

        const btnCopy = document.getElementById('btnCopyProviderNumber');
        if (btnCopy) {
            btnCopy.addEventListener('click', () => {
                if (navigator.clipboard?.writeText) {
                    navigator.clipboard.writeText(active.number).then(() => {
                        btnCopy.textContent = 'Tersalin!';
                        setTimeout(() => { btnCopy.textContent = 'Salin'; }, 1500);
                    }).catch(() => {});
                }
            });
        }
    }

    document.querySelectorAll('input[name="metodeBayar"]').forEach((radio) => {
        radio.addEventListener('change', () => setTimeout(renderProviderPicker, 20));
    });
    if (inputJumlah) inputJumlah.addEventListener('input', renderProviderPicker);
    if (selectKendaraan) selectKendaraan.addEventListener('change', renderProviderPicker);

    const observer = new MutationObserver(() => {
        if (getActiveMode()) renderProviderPicker();
    });
    observer.observe(totalEl, { childList: true, characterData: true, subtree: true });

    renderProviderPicker();
})();