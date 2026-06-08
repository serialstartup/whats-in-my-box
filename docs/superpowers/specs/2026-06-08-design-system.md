# Kutumda Ne Var? — Design System Spec
**Tarih:** 2026-06-08  
**Kapsam:** Renk paleti, tipografi, avatar sistemi, oyun ekranı düzeni

---

## 1. Renk Paleti

| Token | Hex | Kullanım |
|-------|-----|----------|
| `coral` | `#FF8C69` | Ana aksiyon, describer rolü, timer, ALDAT butonu |
| `mint` | `#98D8C8` | Onay aksiyonu, guesser rolü, DOĞRU butonu |
| `beige` | `#FFFDF9` | Ekran arka planı (non-video ekranlar) |
| `beige-card` | `#FFF5F0` | Kart arka planı |
| `dark-overlay` | `#00000066` | Video üstü overlay arka planı |
| `text-primary` | `#333333` | Ana metin |
| `text-muted` | `#999999` | İkincil metin |

Seçilen yön: **Pastel & Yumuşak** — enerji var ama kaotik değil, sadece 2 ana renk (coral + mint).

---

## 2. Tipografi

- **Font:** System UI (MVP). İleride Nunito veya Poppins (rounded) eklenebilir.
- **Ağırlıklar:** 700 (bold) ve 800 (extrabold) game momentleri için.
- **Kurallar:**
  - Buton metni: BÜYÜK HARF, font-weight 800
  - Skor/puan: bold, renk ile vurgu (coral veya mint)
  - Item adı: extrabold, #333

---

## 3. Avatar & Profil Sistemi

### Gösterim önceliği (sırayla):
1. Kullanıcının yüklediği profil fotoğrafı
2. Video feed aktifse: canlı video
3. Hiçbiri yoksa: baş harfler (initials), coral veya mint daire içinde

### Boyutlar:
- Büyük avatar (lobi/sonuç): 64×64px, border-radius 32
- Küçük avatar (header): 28×28px, border-radius 14
- PiP video görüntüsü: 56×72px, border-radius 12

### İleride (MVP değil):
- Ülke bayrağı profil yanında
- Cinsiyet seçimi
- Bu bilgiler → oda eşleştirme filtresi (aynı ülke, tercihli cinsiyet)

---

## 4. Oyun Ekranı — Video Call Düzeni

### Genel yapı
Oyun ekranı bir **video call arayüzü** üstüne oyun overlay'i olarak çalışır. Ses zorunludur (MVP), video opsiyoneldir.

```
┌─────────────────────────────┐
│  [Avatar] Oğuz 2p   24sn  Ali 1p [Avatar]   │  ← top overlay (şeffaf)
│                             │
│                             │
│     RAKİBİN VİDEOSU        │  ← full screen (Agora remote stream)
│     (profil resmi yoksa)    │
│                             │
│                             │
│  ┌────────┐         ┌────┐  │
│  │ ITEM   │         │PiP │  │  ← sol alt: item, sağ alt: kendi video
│  │ KARTI  │         │    │  │
│  └────────┘         └────┘  │
│  ┌──────────┐  ┌──────────┐ │
│  │✓ DOĞRU  │  │✗ ALDAT  │ │  ← action buttons (şeffaf bg)
│  │  ANLAT  │  │         │ │
│  └──────────┘  └──────────┘ │
└─────────────────────────────┘
```

### Katmanlar (z-index sırası)
1. **Agora remote video** — tam ekran, en altta
2. **Oyun overlay** — üstüne, şeffaf arka planlı elementler
3. **Top bar** — gradient overlay üstünde avatarlar + puan + timer
4. **Rol badge** — "🎙 Sen anlatıyorsun" / "👂 Rakip anlatıyor"
5. **Item kartı** — sol alt, 80×90px, tıklanınca modal ile büyür
6. **PiP video** — sağ alt, kendi Agora local stream
7. **Aksiyon butonları** — en altta, şeffaf blur arka plan

---

## 5. Faz Akışı & Ekran Durumları

### 5.1 Reveal Fazı (12 saniye sabit)
- Item kartı **büyük** gösterilir (ekran ortasında, modal benzeri)
- Timer sayar: 12sn (sabit, değiştirilemez)
- Butonlar henüz gözükmez
- Describer: item'i görür, stratejisini düşünür
- Guesser: "Rakip hazırlanıyor..." mesajı, item görmez

### 5.2 Seçim Anı
- 12sn timer **otomatik** sona erince (kullanıcı aksiyonu gerekmez):
- **DOĞRU ANLAT** (mint) ve **ALDAT** (coral) butonları çıkar
- Describer seçim yapar → playing fazına geçer
- Seçim yapılana kadar timer duraklar (30sn oyun timeri henüz başlamaz)

### 5.3 Playing Fazı
- Item kartı **küçük** (80×90) sol alta çekilir — tıklanabilir
- Timer sayar (30sn)
- Guesser ekranı: "Dinleniyor..." + 3 soru hakkı butonu
- Item'e tıklanınca: tam ekran modal açılır, detay görünür

### 5.4 Guessing Fazı
- Describer: "Rakip tahmin ediyor..." overlay
- Guesser: **DOĞRU SÖYLÜYOR** (mint) ve **YALAN SÖYLÜYOR** (coral)

### 5.5 Result Fazı
- Video call arka planda devam eder
- Overlay: sonuç kartı (kim kazandı, puanlar)
- "Sonraki Tur" butonu (host'ta aktif, guest'te pasif)

### 5.6 Finished Fazı
- Final skor ekranı
- "Tekrar Oyna" / "Ana Sayfa" butonları

---

## 6. Item Kartı Detayı

### Küçük hal (playing fazı)
- Boyut: ~80×90px
- Konumu: sol alt, 12px margin
- İçerik: görsel + item adı + "👆 büyüt" hint
- Backdrop blur, beyaz yarı şeffaf arka plan
- Coral kenarlık

### Büyük hal (reveal fazı veya tıklanınca)
- Modal olarak açılır
- Görsel: ~300×300px
- Item adı altında büyük
- İleride: ürünle ilgili ses klibi oynatılabilir

### Görsel kaynağı
- MVP: emoji + metin (mevcut `items.ts`)
- Sonraki: AI-generated images (Midjourney/Stable Diffusion), kullanıcı sağlar
- Format: kare, köşeler yuvarlatılmış, ~500×500px

---

## 7. Diğer Ekranlar (MVP Tasarım Notu)

Oyun ekranı dışındaki ekranlar (index, create-room, join-room, lobby) şimdilik mevcut hallerini korur. Design system oturduğunda bunlar da güncellenecek:

- **Zemin:** `#FFFDF9` (beige)
- **Butonlar:** coral primary, mint secondary, border-radius 14
- **Input alanları:** beyaz, coral focus kenarlık
- **Başlık:** extrabold, `#333`

---

## 8. MVP Kapsam Dışı

- Animasyonlar (flip card reveal, confetti, timer renk geçişi) — Faz 3
- Gerçek item görselleri — Faz 5
- Oda eşleştirme filtresi (ülke/cinsiyet) — ileride
- Item'e ses ekleme — ileride
- Özel font (Nunito/Poppins) — Faz 3
