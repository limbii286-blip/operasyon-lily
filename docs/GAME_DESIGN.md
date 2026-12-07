# Operasyon Lily — Oyun Tasarım Dokümanı (GDD)

## 1. Konsept ve Tema

- **Başlık:** Operasyon Lily
- **Tür:** 2D Yandan Görünümlü Platform-Bulmaca (*Side-Scrolling Puzzle-Platformer*)
- **Tema:** *"Evde Kimse Yokken"* — Evdeki insanlar dışarı çıktığında Lily gizli operasyonlarına başlar.
- **Hedef Platform:** Öncelikli olarak mobil tarayıcı (dikey ve yatay uyumlu, çoklu dokunmatik), ek olarak masaüstü tarayıcı (klavye destekli).

## 2. Ana Oyun Döngüsü

1. **Keşif ve Bulmaca Aşaması (`PLAYING`):**
   - Lily odadaki kendi yatağından başlar.
   - Odadaki engelleri ve bulmaca mekaniklerini çözerek yasaklı ana hedefe (kurabiye tabağı, ödül maması, tek çorap vb.) ulaşır.
   - İsteğe bağlı olarak odadaki gizli ekstra ganimeti (ör. kayıp çorap) toplar.
2. **Kaçış ve Geri Sayım Aşaması (`ESCAPE`):**
   - Ana hedef alındığı anda **"Sude geliyor! Operasyonu tamamla!"** uyarısı görünür ve geri sayım sayacı başlar.
   - Ekran kenarlarında yumuşak kırmızı nabız (*vignette*) efekti belirir.
3. **Bitiş (`WON` / `CAUGHT`):**
   - **Başarılı:** Süre dolmadan Lily kendi yatağına döner, kıvrılıp *"Ben hep burada yatıyordum"* pozu verir ve üzerinde `Zzz...` animasyonu çıkar.
   - **Yakalandın:** Süre sıfırlanırsa veya uyuyan huysuz kedi Eko uyandırılırsa operasyon başarısız olur (`Yakalandın!`).

## 3. Skor Sistemi (3 Kemik)

Her bölümde en fazla **3 Kemik** kazanılabilir:

| Kemik | Koşul | Açıklama |
| :--- | :--- | :--- |
| **1. Kemik** | Operasyonu Tamamla | Ana hedefi alıp süre bitmeden yatağa dönmek. |
| **2. Kemik** | Hızlı Operasyon | Bölümü belirlenen hedef sürenin (`parTime`) altında bitirmek. |
| **3. Kemik** | Gizli Ganimet | Odadaki gizli ekstra ganimeti (ör. kayıp çorap) toplayıp bölümü bitirmek. |

## 4. Kontroller

### Mobil (Çoklu Dokunmatik / Multi-Touch)
- **Sol Alt Köşe:** Yumuşak görünümlü **Sol** ve **Sağ** yön butonları.
- **Sağ Alt Köşe:** **Havla** ve **Zıpla** aksiyon butonları.
- Oyuncu aynı anda yürüyüp zıplayabilir veya yürüyüp havlayabilir (`pointerId` takibi ile sorunsuz multi-touch).

### Masaüstü (Klavye)
- **Hareket:** `Sol/Sağ Ok` veya `A / D`
- **Zıplama:** `Yukarı Ok`, `W` veya `Boşluk (Space)`
- **Havlama:** `E` veya `F`
- **Bölümü Sıfırla:** `R`

## 5. Etkileşimli Mekanikler

| Mekanik | Açıklama |
| :--- | :--- |
| **Terakota Puf** | Lily burnuyla/gövdesiyle pufu yatayda itebilir. İterken Lily hafif öne eğilir. Üzerine çıkılıp yüksek yerlere zıplamak için basamak olarak kullanılır. |
| **Robot Süpürge** | Belirlenen zeminde devriye gezer. Lily yakınındayken **Havla** kullanırsa robot süpürge 2.5 saniye şaşırıp durur ve geçit verir; temas halinde Lily'yi geriye iter / yavaşlatır. |
| **Yaylı Koltuk Minderi** | Üzerine zıplandığında minder esner ve Lily'yi normal zıplamadan çok daha yükseğe fırlatır. |
| **Düşen Yastık** | Yüksek rafta duran yastık, yakından **Havla** ile titreştirildiğinde yere düşer ve basamak görevi görür. |
| **Gıcırdayan Parke & Huysuz Kedi Eko** | Gıcırdayan parke tahtalarının üzerine basıldığında ses çıkar ve odada uyuyan huysuz kedi Eko uyanır (yakalanma / bölüm tekrarı). Üstünden zıplayarak geçmek gerekir. |

## 6. Başlangıç Bölümleri (3 Bölüm)

### Bölüm 1 — Mutfak (Operasyon: Kurabiye)
- **Ana Hedef:** Mutfak tezgahındaki kurabiye tabağı.
- **Akış:** Yerdeki terakota pufu mutfak tezgahının önüne it, devriye gezen robot süpürgeyi havlayarak 2.5 saniye durdur, pufun üstünden zıplayıp kurabiyeyi kap ve geri sayım bitmeden yatağa dön.
- **Gizli Ganimet:** Tezgah altı/köşe raftaki gizli ganimet.

### Bölüm 2 — Salon (Operasyon: Üst Raf)
- **Ana Hedef:** Yüksek kitaplık/duvar rafındaki ödül maması.
- **Akış:** Yaylı koltuk minderlerinden yararlanarak yukarı çık, üst raftaki yastığı **Havla** ile titreştirip yere düşür, düşen yastığı basamak yaparak ödül mamasını kap ve yatağa dön.
- **Gizli Ganimet:** Koltuk arkası/raf arasındaki kayıp çorap.

### Bölüm 3 — Yatak Odası (Operasyon: Tek Çorap)
- **Ana Hedef:** Şifonyer/yatak üstü raftaki tek çorap.
- **Akış:** Gıcırdayan parke tahtalarının üstünden zıplayarak huysuz kedi Eko'yu uyandırmadan ilerle, puf itme ve robot süpürge durdurma mekaniklerini birleştirerek tek çorabı kap ve yatağa dön.
- **Gizli Ganimet:** Dolap/raf köşesindeki ekstra ganimet.

## 7. Ekran Akışı

1. **Açılış Ekranı:** *"Operasyon Lily"* başlığı, oyna butonu, ses ayarı.
2. **Bölüm Seçimi:** 3 odanın kartları, her oda için kazanılan Kemik sayısı (0-3) ve en iyi süre (`localStorage` kaydı).
3. **Oyun İçi HUD:** Görev durumu metni, geri sayım/süre, sıfırla butonu, ses aç/kapa butonu, menüye dönüş.
4. **Sonuç Ekranları:** *"Operasyon Başarılı!"* (Kemik animasyonları, süre, sonraki bölüm/tekrar) ve *"Yakalandın!"* (neden yakalandığı + hızlı tekrar).
