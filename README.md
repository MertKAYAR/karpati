# Karpati

Masaüstünde yaşayan keçe kedi ve biriken kar. Windows ve macOS için tek kod (Electron).

## Mac için indirme

[Karpati-Mac-0.3.0.dmg](https://github.com/MertKAYAR/karpati/releases/download/v0.3.0/Karpati-Mac-0.3.0.dmg) dosyası yeterli, depoyu indirmeye gerek yok. İlk açılış adımları: [MAC-KURULUM.txt](MAC-KURULUM.txt)

## Çalıştırma

    npm install
    npm start

## Neler yapar

- Kedi imlecin yanında durur. Tıklayınca pati atar, tekerlekte yuvarlanır, fareyi yaklaşık 3 saniye sallayınca başı döner (`brain.js` içinde `DIZZY_AFTER`), durunca karda oynar ve uyur.
- Yazmaya başlayınca imleçten uzaklaşıp bir pencerenin üstüne ya da görev çubuğuna gider.
- Kar pencerelerin üstünde ve ekranın altında birikir. Pencereyi taşıyınca kar da taşınır, hızlı çekince dökülür.
- Karı basılı tutup sürükleyince kartopu olur. Fırlatırsan kedi peşinden gider. Üç top üst üste konunca kardan adam olur; tıklayınca giydirilir.
- Kedi kartopu yuvarlarken izler. Arada kardan adama sinsice yaklaşıp kafasını kapar (ayarlardan kapatılır). Üstünde durduğu pencere kapanırsa düşer.
- Tam ekran oyun ve videoda kendiliğinden gizlenir.

## Gizlilik

İnternete bağlanmaz. Hangi tuşa basıldığını okumaz, yalnızca yazıldığını fark eder. Pencere başlıklarını ve içeriğini okumaz, yalnızca konumlarını okur.

## Paketleme

    npm run dist:win
    npm run dist:mac     (yalnızca Mac üzerinde; GitHub'da "Mac dosyası" iş akışı derler, dener ve dmg verir)

## Klasörler

- `src/main.js` uygulama, tepsi menüsü, ekran katmanları
- `src/native` Windows ve macOS bağlantıları
- `src/overlay` kedi (`catgl`, `rig`, `brain`), kar (`world`), kardan adam (`snowman`, `wardrobe`)
- `src/panel` ayar penceresi
- `tools` denemeler: `scene.js` sahte masaüstü, `live.js` gerçek Windows, `kapan.js` pencere kapanma ve çökme, `sheet.html` duruşlar ve hareket şeritleri
