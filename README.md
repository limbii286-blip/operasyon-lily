# Operasyon Lily

**"Evde Kimse Yokken"** temalı, mobil tarayıcı odaklı (masaüstünde de oynanabilen) 2D yandan görünümlü platform-bulmaca (*side-scrolling puzzle-platformer*) web oyunu.

Oyuncu, Lily adlı yaramaz ama çok tatlı bir köpeği kontrol ederek evin farklı odalarında gizli mama ve çorap operasyonları yürütür. Hedef ganimeti kaptıktan sonra geri sayım başlar ve Lily'nin yakalanmadan kendi yatağına dönüp *"Ben hep burada yatıyordum"* pozu (`Zzz...`) vermesi gerekir.

## Teknoloji Yığını

- **Paketleyici:** Vite (Vanilla ES Modules)
- **Görüntüleme:** HTML5 Canvas (60 FPS sabit adımlı döngü, responsive 16:9 ölçekleme)
- **Ses:** Web Audio API (harici ses dosyası gerektirmeyen prosedürel ses efektleri)
- **Kayıt:** `localStorage` (bölüm ilerlemesi, 3 Kemik skoru, en iyi süre)

## Hızlı Başlangıç

```bash
npm install
npm run dev
```

Üretim derlemesi almak için:

```bash
npm run build
npm run preview
```

## Klasör Yapısı

```text
operasyon-lily/
├── index.html                  # Mobil uyumlu tam ekran HTML giriş noktası
├── package.json                # Vite bağımlılığı ve scriptler
├── vite.config.js              # Vite yapılandırması
├── docs/                       # Tasarım, sanat, ses ve mimari rehberleri
│   ├── GAME_DESIGN.md          # Oyun tasarımı, bölümler ve mekanikler
│   ├── ART_AND_AUDIO_GUIDE.md  # Görsel tarz, animasyon, sprite-ready yapı ve sesler
│   ├── ARCHITECTURE.md         # Teknik mimari ve yeni oda/mekanik ekleme rehberi
│   └── ROADMAP.md              # Adım adım geliştirme yol haritası
├── public/
│   └── assets/                 # İsteğe bağlı özel PNG sprite ve arka plan dosyaları
│       ├── README.md
│       ├── sprites/
│       └── backgrounds/
└── src/
    ├── main.js                 # Uygulama giriş noktası
    ├── styles/
    │   └── main.css            # Cozy tema değişkenleri ve responsive yerleşim
    └── game/
        ├── constants.js        # Sabitler, renk paleti, fizik ayarları, oyun durumları
        ├── assets.js           # Sprite-ready görsel yükleyici (PNG + prosedürel fallback)
        ├── input.js            # Çoklu dokunmatik sanal butonlar + klavye kontrolleri
        ├── audio.js            # Web Audio API prosedürel ses motoru
        ├── storage.js          # LocalStorage ilerleme ve Kemik kaydı
        ├── physics.js          # AABB çarpışma ve platform fiziği yardımcıları
        ├── player.js           # Lily karakteri, durum makinesi ve animasyon verileri
        ├── entities.js         # Etkileşimli oda objeleri (puf, süpürge, yastık, kedi vb.)
        ├── levels.js           # Veri odaklı bölüm tanımları
        ├── renderer.js         # Cozy 2D illüstrasyon çizici ve efektler
        ├── ui.js               # Ekranlar, HUD ve dokunmatik arayüz yöneticisi
        └── game.js             # Ana oyun döngüsü ve durum yönetimi
```

## Rehber Dokümanlar

- [Oyun Tasarım Dokümanı (GDD)](./docs/GAME_DESIGN.md)
- [Sanat, Animasyon ve Ses Rehberi](./docs/ART_AND_AUDIO_GUIDE.md)
- [Teknik Mimari Rehberi](./docs/ARCHITECTURE.md)
- [Geliştirme Yol Haritası](./docs/ROADMAP.md)
