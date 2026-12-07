# Lily Karakter Rehberi (Character Sheet)

Lily, oyunun başkahramanı olan gerçek bir **apple-head Chihuahua**'dan birebir esinlenerek modellenmiştir.

## 1. Fiziksel Özellikler ve Oranlar

- **Kafa Yapısı:** Belirgin kubbeli (*apple-head*) kafa, kısa ve hafif sivri burun.
- **Kulaklar:** Başa göre büyük, dik ve hafif dışa açılı "radar" kulaklar; iç kısmı şeftali-pembe (`#e39a8e` / `#cf7d72`), dış kenarları ve uçları hafif daha koyu karamel-bej (`#c49660`).
- **Gözler:** Büyük, yuvarlak, parlak koyu kahverengi gözler (`#2d1a12`), göz çevresinde yumuşak bal-kahve gölgeleme (`#b98b60`) ve iki beyaz ışık parıltısı (*catchlight*).
- **Burun:** Sıcak kakao kahverengisi (`#6b4435`) ve üstünde minik parlama noktası.
- **Tüy Renkleri:** Altın-bej ana tüy (`#d8b384`), sırt boyunca daha sıcak karamel ton (`#c49660`), göğüs/boyun yakasında ve karın altında krem tüy (`#f3e4cc`).
- **Patiler & Kuyruk:** İnce, zarif patiler ve ucu hafif tüylü, yukarı kıvrılarak sallanan krem-bej kuyruk.

## 2. İmza Kıyafet ve Aksesuarlar

- **Varsayılan Kıyafet (`outfit: 'gingham'`):** Pastel mavi-beyaz pötikare (*gingham*) fırfırlı elbise (`#9ec4df` & `#f7fbff`), sırtında minik beyaz-sarı papatya detayı.
- **Tasma:** Renkli boncuklu tasma (`#d96b52`, `#7fb07c`, `#6c9ec4`) ve boynunda sallanan minik sarı zil (`#f4c95d`).
- **Alternatif (`outfit: 'natural'`):** Kıyafetsiz doğal tüy görünümü de `lily.outfit` üzerinden desteklenir.

## 3. Renk Paleti (`LILY_COLORS`)

| Öğe | Renk Kodu | Açıklama |
| :--- | :--- | :--- |
| Kontur | `#4a3525` | Yumuşak koyu kahverengi çizgi |
| Ana Tüy | `#d8b384` | Altın-bej gövde ve kafa |
| Sırt / Kulak Ucu | `#c49660` | Karamel-bej sırt gölgesi |
| Krem Yaka / Karın | `#f3e4cc` | Göğüs, yanak ve kuyruk altı |
| Kulak İçi | `#e39a8e` / `#cf7d72` | Şeftali-pembe iç kulak |
| Burun | `#6b4435` | Sıcak kakao kahverengisi |
| Göz | `#2d1a12` | Parlak koyu kahverengi |
| Dil | `#e57a84` | Sevimli pembe dil |
| Elbise (Pötikare) | `#9ec4df` / `#f7fbff` | Pastel mavi & beyaz pötikare |
| Sarı Zil | `#f4c95d` | Tasmadaki minik zil |

## 4. Pozlar ve Animasyonlar

- **`idle` (Bekleme):** Hafif nefes alma ritmi, doğal göz kırpma, arada kulak seğirmesi ve sürekli sallanan kuyruk.
- **`run` (Koşma):** Zıplayarak ilerleme (*walk bounce*), neşeli açık ağızdan çıkan minik pembe dil ve hızlı kuyruk sallama.
- **`jump` / `fall` (Zıplama / Düşüş):** Squash-and-stretch esnemesi, kulakların rüzgarla geriye/yukarı yatması ve patilerin toplanması.
- **`push` (İtme):** Puf iterken öne doğru eğilme ve kararlı kaş ifadesi.
- **`bark` (Havlama):** Başın hafif geriye kalkması, açık ağız + dil, yayılan dairesel ses dalgası ve çizgi roman tarzı `"HAV!"` balonu.
- **`sleep` (Uyku):** Yatak üzerinde kıvrılmış poğaça (*donut*) pozu, ön patilerin üstüne yaslanmış kafa, kapalı mutlu gözler ve yukarı süzülen `Zzz...` harfleri.
