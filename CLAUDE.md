@AGENTS.md

# Kutumda Ne Var? — Proje Notları

- Detaylı bilgiler için obsidian dosyasını oku:
  - '/Users/oguztasci/Desktop/secondBrain/application-ideas/08-kutumda-ne-var'
  - '/Users/oguztasci/Desktop/secondBrain/application-ideas/08-kutumda-ne-var/\*\*'

## Tech Stack

- React Native 0.85.3 + Expo 56.0.8 + TypeScript
- Expo Router (file-based routing, `(tabs)` grubu + stack kardeşleri)
- NativeWind v4 (Tailwind for React Native) — kuruldu ama hiçbir ekran kullanmıyor, tüm ekranlar `StyleSheet.create` ile yazılıyor (tutarlılık için)
- Supabase (real-time oda sistemi + kalıcı sosyal katman: profiles/friends/leaderboard/achievements)
- Supabase Anonymous Auth (`signInAnonymously()`) — kalıcı kullanıcı kimliği, `src/lib/auth.ts`
- Agora.io (sesli iletişim — EAS Development Build gerektirir)

## Önemli Kurallar

- Expo dokümanlarını DAIMA versiyonlu oku: https://docs.expo.dev/versions/v56.0.0/
- Her oturumda Obsidian log oluştur: `/Users/oguztasci/Desktop/secondBrain/application-ideas/YYYY-MM-DD-kutumda-ne-var.md` (varsa üzerine yaz)
- **Önce fonksiyon, sonra tasarım** — çalışan kod > güzel arayüz
- Agora.io gerçek cihaz testi için `eas build --profile development` gerekir (Expo Go çalışmaz)
- Supabase credentials: `.env` dosyasında `EXPO_PUBLIC_SUPABASE_URL` ve `EXPO_PUBLIC_SUPABASE_ANON_KEY`
- Agora credential: `.env` dosyasında `EXPO_PUBLIC_AGORA_APP_ID`
- **Supabase MCP eklentisi bu projeyi göremiyor** (farklı hesap/org'a bağlı, sadece "Receptionist OS" görüyor) — şema değişiklikleri `supabase/migrations/*.sql` + `npx supabase db push` ile yapılır (CLI ayrı login, proje ref: `qavhttwxzcpsvlmxdkmv`)
- Yeni migration eklerken: zaten uygulanmış bir migration dosyasını **asla düzenleme** — düzeltme gerekiyorsa yeni bir migration dosyası ekle (örnek: `20260616180000_fix_*.sql`)
- Anti-cheat: `profiles` tablosundaki stats/elmas/puan kolonları sadece SECURITY DEFINER RPC'ler üzerinden yazılabilir (guard trigger). Yeni bir RPC stats yazacaksa, UPDATE'ten önce `perform set_config('app.bypass_profile_guard', 'true', true);` çağırması gerekir — yoksa kendi guard trigger'ı kendini reddeder (bu oturumda bulunan bug)

## Tema

Dark/dramatik — Jackbox tarzı. Token'lar `src/lib/colors.ts`'te:
- `colors.bg` (#0D0F1E), `colors.surface` (#161827)
- `colors.coral` (#FF6B35) — primary CTA
- `colors.teal` (#00E5CC) — secondary / "gerçek" rengi
- `colors.bluff` (#FF4D6D) — "blöf" rengi

## Proje Yapısı

```
src/
  app/
    (tabs)/
      _layout.tsx       # Tabs navigator (Home/Leaderboard/Friends/Profile)
      index.tsx         # Home — sezon kartı, online arkadaşlar, son oyunlar
      leaderboard.tsx   # Global/Arkadaşlar/Bu Hafta, podyum, başarım teaser
      friends.tsx       # Arama, bekleyen istekler, arkadaş listesi, referans
      profile.tsx       # Stats, rozetler, kariyer istatistikleri
    create-room.tsx     # Oda Oluştur (stack, tab bar gizli)
    join-room.tsx       # Odaya Katıl (stack)
    add-friend.tsx      # Arkadaş ara/ekle (stack)
    store.tsx / settings.tsx / help.tsx  # Stub ekranlar (wireframe'de detay yok)
    lobby/[code].tsx    # Lobi (real-time + ses)
    game/[code].tsx     # Oyun ekranı (5 faz)
    _layout.tsx         # Root layout — anon auth bootstrap + heartbeat
  lib/
    supabase.ts         # Supabase client + GameState/RoomPlayer/RoundLogEntry tipleri
    auth.ts             # ensureSession() — signInAnonymously() + profil upsert
    profile.ts          # Kalıcı profile id + useProfile() reactive hook
    presence.ts         # heartbeat — online/in_game/offline
    leagues.ts          # Lig bandı hesaplama (placeholder, eşikler kesin değil)
    time.ts             # formatRelativeTime
    agora.ts            # Agora RtcEngine (ses fix uygulandı, rebuild gerekli)
    colors.ts           # Dark theme token'lar
  hooks/
    useFriends.ts       # Liste, arama, istek gönder/kabul/red
    useRecentGames.ts   # game_history son N kayıt
    useAchievements.ts  # Katalog + ilerleme join
    useLeaderboard.ts   # Global/friends/week modları
  components/game/
    GameTopBar.tsx      # Skor + timer bar
    ItemCard.tsx        # Item kartı (küçük + modal)
    InitialsAvatar.tsx  # Avatar (tint: 'coral' | 'teal')
  components/social/
    StatusDotAvatar.tsx, SectionHeader.tsx, RecentGameRow.tsx, FriendRow.tsx,
    BadgeIcon.tsx (+ AchievementCard), StatBlock.tsx, SegmentedControl.tsx, Podium.tsx
supabase/migrations/    # profiles, friend_requests, game_history, achievements,
                         # diamond_transactions, RLS + RPC'ler (finish_game, heartbeat, ...)
```

## Credentials Nereden Alınır

- Supabase URL + Anon Key: Supabase dashboard → Project Settings → API
- Agora App ID: Agora Console → Project Management → uygulama seç → App ID
