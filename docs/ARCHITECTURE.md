# Operasyon Lily — Teknik Mimari Rehberi

## 1. Genel Yaklaşım

- **Motor:** Harici ağır oyun motoru olmadan Vite + Vanilla ES Modules + HTML5 Canvas.
- **Performans:** Mobil tarayıcılarda 60 FPS akıcılık hedefi. Güncelleme döngüsü sabit zaman adımı (`FIXED_DT = 1/60`) ile deterministik fizik çalıştırır; çizim `requestAnimationFrame` ve `devicePixelRatio` ölçeklemesi ile net görüntü sunar.
- **Sanal Dünya Koordinatları:** Tüm bölümler `960 x 540` (16:9) mantıksal koordinat sisteminde tasarlanır. `Renderer`, pencere boyutuna göre en boy oranını koruyarak Canvas'ı ekrana sığdırır.
- **Mobil Uyumluluk:** Hem dikey hem yatay ekranda oynanabilir. Çok dar dikey ekranlarda yatay mod önerisi gösterilebilir ancak oynanış engellenmez.

## 2. Modül Haritası (`src/game/`)

| Dosya | Sorumluluk |
| :--- | :--- |
| `constants.js` | Mantıksal çözünürlük, `COLORS` paleti, `PHYSICS` sabitleri, `GAME_STATES` |
| `assets.js` | `AssetManager` — isteğe bağlı PNG sprite/arka plan yükleme ve fallback yönetimi |
| `input.js` | `InputManager` — klavye (`keydown`/`keyup`) ve multi-touch (`pointerdown`/`pointerup`) birleşik girdi durumu |
| `audio.js` | `AudioManager` — Web Audio API prosedürel ses sentezi ve sessiz/sesli durum yönetimi |
| `storage.js` | `StorageManager` — `localStorage` üzerinden bölüm kilidi, kemik sayısı ve en iyi süre |
| `physics.js` | AABB çarpışma tespiti, eksen bazlı çözünürlük, zemin/platform temas kontrolleri |
| `player.js` | `Lily` sınıfı — hareket, zıplama, itme, havlama bekleme süresi, animasyon ve squash-stretch durumu |
| `entities.js` | Oda varlıkları (`Pouf`, `RobotVacuum`, `BouncyCouch`, `FallingPillow`, `CreakyFloor`, `GrumpyCat`, `Bed`, `TargetLoot`, `BonusLoot`) |
| `levels.js` | 3 bölümün veri odaklı tanımları (platformlar, varlıklar, hedef süre, kaçış süresi, tema) |
| `renderer.js` | Katmanlı cozy 2D çizim, gün ışığı huzmeleri, parçacıklar, `HAV!` balonu, kırmızı vignette |
| `ui.js` | Açılış ekranı, bölüm seçimi, oyun içi HUD, sonuç modalları ve dokunmatik butonlar |
| `game.js` | `Game` sınıfı — tüm modülleri koordine eden ana döngü ve durum makinesi |

## 3. Veri Odaklı Bölüm Formatı (Yeni Oda Ekleme)

Yeni bir bölüm eklemek için `src/game/levels.js` içindeki `LEVELS` dizisine yeni bir nesne eklemek yeterlidir:

```js
{
  id: 'yeni-oda',
  index: 4,
  title: 'Bölüm 4 - Balkon',
  subtitle: 'Operasyon: Saksı',
  roomTheme: 'balcony',
  parTime: 35,
  escapeTime: 12,
  spawn: { x: 80, y: 420 },
  bed: { x: 40, y: 430, w: 96, h: 42 },
  target: { x: 840, y: 180, kind: 'cookie', label: 'Ödül' },
  bonus: { x: 500, y: 120, kind: 'sock' },
  platforms: [
    { x: 0, y: 472, w: 960, h: 68, kind: 'floor' },
    // ...
  ],
  entities: [
    // { type: 'pouf', x: 260, y: 424, w: 56, h: 48 },
  ]
}
```

## 4. Yeni Mekanik Ekleme Akışı

1. `src/game/entities.js` içine yeni varlık sınıfını/fabrikasını ekleyin (`update(dt, context)` ve `renderData` alanlarıyla).
2. `src/game/renderer.js` içine prosedürel çizim fonksiyonunu (ve varsa `assets.js` manifestine sprite anahtarını) ekleyin.
3. İlgili bölümde `entities` listesine ekleyin.
