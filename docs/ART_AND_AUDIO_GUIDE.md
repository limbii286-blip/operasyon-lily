# Operasyon Lily — Sanat, Animasyon ve Ses Rehberi

## 1. Görsel Tarz: Cozy 2D Çocuk Kitabı İllüstrasyonu

Oyunun görsel dili sert dijital hatlardan uzak, sıcak, davetkar bir çocuk kitabı illüstrasyonu hissi vermelidir:
- **Konturlar:** Saf siyah (`#000000`) yerine yumuşak koyu kahverengi konturlar (`#4a3525`), yuvarlatılmış köşeler (`lineJoin = 'round'`, `lineCap = 'round'`).
- **Aydınlatma:** Pencereden odaya süzülen yarı saydam eğik gün ışığı huzmeleri ve objelerin altında yumuşak elips gölgeler.
- **Derinlik:** Arka plan duvar/mobilya katmanları, orta katman etkileşimli objeler, ön katman Lily ve parçacıklar, en üstte atmosferik ışık ve geri sayım vignette katmanı.
- **Karakter Tasarımı:** Lily'nin gerçek referans fotoğraflarına dayalı oranları, renk paleti, elbise/tasma detayları ve poz rehberi için [Lily Karakter Rehberi](./LILY_CHARACTER_GUIDE.md) dosyasına bakınız.

## 2. Renk Paleti

| Kullanım | Renk Kodu | Açıklama |
| :--- | :--- | :--- |
| **Kontur / Ana Mürekkep** | `#4a3525` | Yumuşak koyu kahverengi çizgiler ve yazılar |
| **Krem Duvar / Zemin** | `#fdf6ec` | Sıcak krem arka plan |
| **Sıcak Bej** | `#f3e3cc` | İkincil duvar / gölgeli krem |
| **Ahşap** | `#c88d55` | Parke, raflar, masa ve tezgah gövdeleri |
| **Koyu Ahşap** | `#9c6638` | Ahşap detaylar ve çerçeveler |
| **Terakota** | `#d97352` | Terakota puf ve sıcak vurgular |
| **Yumuşak Mavi** | `#8fb8ca` | Yastıklar, tekstil ve serin denge tonları |
| **Sıcak Sarı / Gün Işığı** | `#f4d37e` | Gün ışığı huzmeleri, kemik ve ödül vurguları |
| **Adaçayı Yeşili** | `#9ab892` | Saksı bitkileri ve oda detayları |
| **Tehlike / Geri Sayım** | `#d9534f` | Kaçış aşaması kırmızı nabız vignette |

## 3. Animasyon & Game Feel Kuralları

- **Yürüme:** Lily yürürken hafif yukarı-aşağı zıplayarak (*walk bounce*) ilerler.
- **Kuyruk:** Lily uyanıkken kuyruğu sürekli neşeyle sallanır.
- **Squash & Stretch:** Zıplarken dikey esneme (`scaleX < 1, scaleY > 1`), yere inerken yatay yayılma (`scaleX > 1, scaleY < 1`) ve kısa sürede normale dönüş.
- **Toz Parçacıkları:** Koşma başlangıcı, zıplama ve yere inişte patilerden minik krem/bej toz bulutları çıkar.
- **Havlama:** Lily'nin ağzından yayılan genişleyen dairesel ses dalgası ve üstünde kısa süreli çizgi roman tarzı `"HAV!"` balonu görünür.
- **İtme:** Terakota pufu iterken Lily hafif öne eğilir (`lean` açısı).
- **Kaçış Vignette:** Ana hedef alındığında geri sayım bitene kadar ekran kenarlarında yumuşak kırmızı nabız (*pulsing red vignette*) yanıp söner.
- **Yatak Pozu:** Başarılı bitişte Lily yatağa kıvrılır ve üzerinde süzülen `Zzz...` harfleri belirir.

## 4. Sprite-Ready Asset Mimarisi

Başlangıçta tüm karakter, obje ve oda arka planları HTML5 Canvas üzerinde katmanlı vektörel illüstrasyon olarak çizilir. Ancak ileride tek klasöre şeffaf PNG sprite'lar atarak görselleri kod değiştirmeden yükseltebilmek için `src/game/assets.js` modülü **sprite-ready** tasarlanmıştır:

- Görseller `public/assets/sprites/` ve `public/assets/backgrounds/` klasörlerinden yüklenir.
- `Renderer`, herhangi bir varlığı çizerken önce `assets.get(key)` kontrolü yapar:
  - İlgili PNG mevcut ve yüklenmişse `ctx.drawImage(...)` ile PNG'yi çizer.
  - PNG henüz yoksa (varsayılan durum) mevcut prosedürel Canvas illüstrasyon fonksiyonunu çalıştırır.
- İsteğe bağlı PNG dosya anahtarları için `public/assets/README.md` dosyasına bakınız.

## 5. Ses Sistemi (Gerçek Havlama + Web Audio API)

Lily'nin havlama sesi sentezlenmez; gerçek, telifsiz küçük köpek yavrusu kaydından (`public/assets/audio/lily_bark_1.wav`, `lily_bark_2.wav` — Mixkit Sound Effects Free License) çalınır. Diğer tüm hafif etkileşim sesleri `src/game/audio.js` içinde Web Audio API ile prosedürel üretilir:

| Ses Anahtarı | Tetikleyici | Karakter |
| :--- | :--- | :--- |
| `bark` | Havla aksiyonu | Gerçek küçük köpek havlama kaydı (`lily_bark_1.wav` / `lily_bark_2.wav`) |
| `jump` | Zıplama | Yukarı doğru kayan yumuşak sinüs/üçgen ton |
| `land` | Yere iniş | Çok hafif, kısa düşük frekanslı pıtırtı |
| `push` | Puf sürtünmesi | Filtrelenmiş yumuşak beyaz gürültü sürtünmesi |
| `bounce` | Yaylı koltuk minderi | Esnek, neşeli yay sesi (*boing*) |
| `pillowDrop` | Yastık düşmesi | Yumuşak boğuk çarpma |
| `creak` | Gıcırdayan parke | Kısa tahta gıcırtısı |
| `catWake` | Huysuz kedi uyanması | Dikkat çekici kısa miyav/tıslama |
| `pickup` | Ana hedef veya gizli ganimet | Parlak, neşeli 2-3 notalı zil melodisi |
| `tick` | Geri sayım son saniyeleri | Yumuşak saat tik-tak |
| `win` | Yatağa dönüş (başarılı) | Sıcak, rahatlatıcı başarı melodisi |
| `caught` | Süre bitimi / yakalanma | Komik, üzücü düşen akor |

Üst köşede tek dokunuşla çalışan **Ses Aç/Kapa** butonu bulunur ve ilk kullanıcı etkileşiminde `AudioContext` otomatik olarak uyandırılır.
