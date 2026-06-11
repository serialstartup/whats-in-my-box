# UI Redesign — Dark/Dramatic Theme

**Date:** 2026-06-11  
**Scope:** Tüm ekranlar (Home, Lobby, Game, Create/Join Room)  
**Goal:** Mevcut bej/pastel temayı Jackbox tarzı koyu/dramatik bir oyun estetiğine taşımak

---

## Design System

### Renkler

| Token | Hex | Kullanım |
|---|---|---|
| Background | `#0D0F1E` | Tüm ekran arkaplanı |
| Surface | `#161827` | Kartlar, paneller, input alanlar |
| Primary | `#FF6B35` | CTA butonlar, vurgu |
| Secondary | `#00E5CC` | İkincil aksiyon, "Gerçek" rengi |
| Text | `#FFFFFF` | Birincil metin |
| Text Muted | `#A0A8C0` | Label, açıklama, ikincil metin |
| Bluff | `#FF4D6D` | "Blöf" butonu ve badge |
| Truth | `#00E5CC` | "Gerçek" butonu ve badge |
| Gold | `#FFB800` | Kazanan vurgu (finished faz) |
| Border | `#FFFFFF10` | Kart/input border |

### Tipografi

| Rol | Boyut | Stil | Kullanım |
|---|---|---|---|
| Display | 64px | Bold, UPPERCASE, letter-spacing 4px | Ekran başlıkları (Home title) |
| Heading | 32px | Bold | Faz başlıkları, oda kodu |
| Timer | 48px | Bold, Primary rengi | Oyun timer'ı |
| Body | 16px | Regular | Açıklamalar |
| Label | 13px | SemiBold, UPPERCASE, letter-spacing 2px | Input label, badge |

### Komponentler

- **Buton:** Tam genişlik, 56px yükseklik, 12px border-radius, bold büyük harf metin
- **Input:** Surface rengi arka plan, `#FFFFFF20` border, 14px border-radius, beyaz metin
- **Avatar:** Daire, initials, host = coral, guest = Surface + muted metin
- **Badge:** Küçük, pill şekli — HOST (teal), GERÇEK (teal), BLÖF (kırmızı)

---

## Ekranlar

### Home

- Tam ekran `#0D0F1E` arka plan
- Ortada büyük mystery box ikonu (📦)
- "KUTUMDA / NE VAR?" 2 satır, Display boyut, coral
- Altında muted subtitle: "Blöf mü söylüyorsun?"
- Alt bölümde 2 buton: "ODA OLUŞTUR" (coral dolu) + "ODAYA KATIL" (teal outline)

### Lobby

- Üstte büyük oda kodu (Heading, beyaz) + küçük "ODA KODU" label (muted)
- Yanında küçük "Paylaş" outline butonu
- İki oyuncu yan yana: avatar daire + isim + HOST badge
- Bekleyen slot pulse animasyonu ile "Bekleniyor…"
- Alt bölüm: mute toggle (minimal) + "OYUNU BAŞLAT" coral butonu (sadece host)

### Game — Fazlar

**Reveal (12sn):**
- Ortada büyük item adı + emoji (Surface kart içinde)
- Büyük countdown sayacı
- "GERÇEK" (teal) ve "BLÖF" (kırmızı) seçim butonları altta

**Playing (30sn):**
- Timer büyük ve coral — ana gerilim odağı
- Item + seçim badge'i küçük Surface kartında
- Gelen sorular listesi, guesser tarafında text input (max 3 soru)

**Guessing:**
- Büyük soru başlığı: "[İsim] blöf mü yaptı?"
- "GERÇEKTEN" (teal) ve "BLÖF YAPTI" (kırmızı) tam genişlik butonlar

**Result:**
- Büyük reveal metni ("BLÖF YAPTI!" veya "GERÇEKTEN SÖYLEDİ!")
- Renk: doğruysa teal, yanlışsa kırmızı
- Skor kartı Surface içinde
- "SONRAKİ TUR" butonu (sadece host)

**Finished:**
- "OYUN BİTTİ" başlığı
- Kazanan isim büyük + altın rengi 🏆
- Final skor özeti
- "TEKRAR" (coral) + "ÇIKIŞ" (outline) butonlar

### Create Room / Join Room

- Büyük bold başlık (Heading)
- Input alanlar Surface rengi, Label uppercase muted
- Tek CTA butonu en altta, tam genişlik, coral
- Back button sol üstte

---

## Renk Dili Tutarlılığı

Tüm ekranlarda sabit:
- Teal (`#00E5CC`) = Gerçek, pozitif aksiyon, host badge
- Kırmızı (`#FF4D6D`) = Blöf, tehlike, dikkat
- Coral (`#FF6B35`) = Ana CTA, vurgu, başlık rengi

---

## Kapsam Dışı

- Agora video (RtcSurfaceView) — ayrı görev
- Item görselleri / AI imagery — ayrı görev
- Animasyon detayları (timing, easing) — implementation sırasında belirlenir
