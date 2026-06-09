@AGENTS.md

# Kutumda Ne Var? — Proje Notları

- Detaylı bilgiler için obsidian dosyasını oku:
  - '/Users/oguztasci/Desktop/secondBrain/application-ideas/08-kutumda-ne-var'
  - '/Users/oguztasci/Desktop/secondBrain/application-ideas/08-kutumda-ne-var/2026-06-03-kutumda-ne-var'

## Tech Stack

- React Native 0.85.3 + Expo 56.0.8 + TypeScript
- Expo Router (file-based routing)
- NativeWind v4 (Tailwind for React Native)
- Supabase (real-time oda sistemi)
- Agora.io (sesli iletişim — EAS Development Build gerektirir)

## Önemli Kurallar

- Expo dokümanlarını DAIMA versiyonlu oku: https://docs.expo.dev/versions/v56.0.0/
- Her oturumda Obsidian log oluştur: `/Users/oguztasci/Desktop/secondBrain/application-ideas/YYYY-MM-DD-kutumda-ne-var.md` (varsa üzerine yaz)
- **Önce fonksiyon, sonra tasarım** — çalışan kod > güzel arayüz
- Agora.io gerçek cihaz testi için `eas build --profile development` gerekir (Expo Go çalışmaz)
- Supabase credentials: `.env` dosyasında `EXPO_PUBLIC_SUPABASE_URL` ve `EXPO_PUBLIC_SUPABASE_ANON_KEY`
- Agora credential: `.env` dosyasında `EXPO_PUBLIC_AGORA_APP_ID`

## Proje Yapısı

```
src/
  app/
    index.tsx           # Ana Sayfa
    create-room.tsx     # Oda Oluştur
    join-room.tsx       # Odaya Katıl
    lobby/[code].tsx    # Lobi (real-time + ses)
    _layout.tsx         # Root layout
  lib/
    supabase.ts         # Supabase client
    agora.ts            # Agora RtcEngine
```

## Credentials Nereden Alınır

- Supabase URL + Anon Key: Supabase dashboard → Project Settings → API
- Agora App ID: Agora Console → Project Management → uygulama seç → App ID
