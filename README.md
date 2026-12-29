# 🍞 TOST GOAL! — Render.com Dedicated Server

Tost makinesinin içinde, tereyağlı sahada kaşar topuyla 3D multiplayer tost futbolu!  
Bu klasör **100% düz (alt klasörsüz)** olacak şekilde hazırlandı; direkt GitHub'a yükleyip **Render.com** üzerinden kendi PC'ni yormadan 7/24 online dedicated sunucu olarak çalıştırabilirsin.

---

## 🚀 Render.com'a 4 Adımda Kurulum (Ücretsiz)

### 1. GitHub'da Yeni Repo Aç
- [github.com/new](https://github.com/new) adresine gir.
- İsim ver (ör. `tost-goal-server`) ve **Create repository** de.

### 2. Tüm Dosyaları Yükle
- Repo sayfasında **uploading an existing file** (veya **Add file → Upload files**) tıkla.
- Bu klasörün (`tost-goal-render`) içindeki **tüm dosyaları** (`Ctrl + A`) seçip sürükle bırak.
- **Commit changes** butonuna bas.

### 3. Render.com'a Bağla
- [render.com](https://render.com) → **GitHub ile giriş yap**.
- **New + → Web Service** seç ve az önce açtığın `tost-goal-server` reposunu seç.
- Ayarları kontrol et:
  - **Region:** `Frankfurt (EU Central)` *(Türkiye'den en düşük ping!)*
  - **Runtime:** `Node`
  - **Build Command:** `npm install`
  - **Start Command:** `npm start`
  - **Instance Type:** `Free`
- **Deploy Web Service** butonuna bas.

### 4. Oyna!
- 1–2 dakika içinde Render sana `https://tost-goal-xxxx.onrender.com` gibi bir link verecek.
- Linki arkadaşlarına at, ister **Açık Lobiler** listesinden ister **Oda Kodu / Davet Linki** ile anında katılın!

> **Not (Free Plan):** Render Free planında sunucuya 15 dakika boyunca kimse girmezse uyku moduna geçer. İlk giren kişide uyanması ~30-50 saniye sürer, sonrasında 10+ kişiyle bile sıfır kasma ile yağ gibi akar!

---

## 🎮 Kontroller
- **WASD:** Hareket
- **SHIFT:** Sprint
- **SPACE:** Zıpla
- **Havada SPACE + YÖN:** Yönlü Atılma (Air-Dash) — bombeli duvardan yükseldikten sonra da aktif!
- **C / V / F:** Top / Saha / Fare Kamerası (3. Şahıs Mouse-Look)
- **1–4:** Hızlı Sohbet · **M:** Sesi Kapat · **H:** Rehberi Gizle
