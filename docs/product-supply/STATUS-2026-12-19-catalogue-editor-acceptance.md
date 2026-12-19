# Katalog editörü kabul kaydı — 19 Aralık 2026

| Kontrol | Kanıt |
| --- | --- |
| Node 22: PDF değişimi, eşzamanlı onay ve editör süreci | [Başarılı CI](https://github.com/arifkosar-source/werkar-website/actions/runs/50446143750) |
| Chrome 390/1280 px: taslak, onay, geri çekme ve iki katalog kaydının ayrımı | [Başarılı CI](https://github.com/arifkosar-source/werkar-website/actions/runs/50462686521) |

Chrome testi gerçek katalog API işleyicisini Node 22 ve bellek içi SQLite ile çalıştırır. Uzak Worker yönlendirmesi, kimlik doğrulaması ve D1 bağlaması kabul kapsamı dışında kaldı. [PR #13](https://github.com/arifkosar-source/werkar-website/pull/13) taslak ve tarayıcı testleri inceleme dalında.

Sonraki kabul için katalog revizyonu kodunu ve şemasını içeren yetkili izole Worker gerekir. Önce yetkili oturum ve katalog listesini salt okunur kontrol et. Ardından tek bir sentetik kayıtla Marka Merkezi üzerinden taslak, onay ve geri çekmeyi doğrula. Bu belge mevcut CI sonuçlarını kaydeder.

## 19 Aralık 2026 — Güncel Stage 4 kaynak kontrolü

[Stage 4 sürümü 89169ea](https://github.com/arifkosar-source/werkar-website/commit/89169ea8eb3becfb81dd95976d1e6be39a141b58) katalog API yönlendirmesini, 0023 şemasını ve marka seçicili katalog editörünü içeriyor. İnceleme dalındaki üç test bu kaynakla yerelde denendi. PDF değiştirme ve eşzamanlı onay geçti. Editör testi yerel DOM taklidinde `brand.setAttribute is not a function` hatasıyla durdu. Sonraki adım mevcut Chrome senaryosunu Stage 4 marka seçicisine uyarlamak. Uzak Worker dağıtımı ve yetkili oturum ayrıca doğrulanmalı.
