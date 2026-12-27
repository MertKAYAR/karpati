# Karpati geliştirme notları

## Çalıştırma

    npm install
    npm start

## Paketleme

    npm run dist:win     (GitHub'da "Windows dosyası" iş akışı derler, kurar, dener ve exe verir)
    npm run dist:mac     (yalnızca Mac üzerinde; GitHub'da "Mac dosyası" iş akışı derler, dener ve dmg verir)

## Klasörler

- `src/main.js` uygulama, tepsi menüsü, ekran katmanları
- `src/native` Windows ve macOS bağlantıları
- `src/overlay` kedi (`catgl`, `rig`, `brain`), kar (`world`), kardan adam (`snowman`, `wardrobe`)
- `src/panel` ayar penceresi
- `tools` denemeler: `scene.js` sahte masaüstü, `live.js` gerçek Windows, `kapan.js` pencere kapanma ve çökme, `sheet.html` duruşlar ve hareket şeritleri, `yonler.html` hayvanlar sekiz yönden, `pati.js` patinin imlece uzaklığı

Kaynaktan denerken (`KARPATI_TEST`) ok gizlenmez; GitHub'daki denemelerde gizlenir ve geri geldiği yoklanır.
