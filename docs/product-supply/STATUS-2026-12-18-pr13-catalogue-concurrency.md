# PR #13 katalog eşzamanlı onay doğrulaması — 18 Aralık 2026

[PR #13 kaynak sürümündeki](https://github.com/arifkosar-source/werkar-website/commit/bc83c75d5a384d8990a37ae34138c688185e6cd7) katalog API'si, 0023 şeması ve eşzamanlı onay testi GitHub'dan alındı. Yerel Node ve bellek içi SQLite ile `node --test tests/catalogue-concurrent-approval.test.mjs` geçti (1/1). İki sentetik yönetici aynı taslağı onayladığında bir yeni onaylı revizyon oluşturuldu. Diğer istek 409 yanıtı aldı. Önceki doğrulama yalnız yerel kaynak ağacına dayanıyordu.

Sonraki adım, yetkili ve izole panelde katalog revizyonu kabulü. Mevcut kanıt yerel SQLite testiyle sınırlı.

## 19 Aralık 2026 — Entegrasyon kapsamı

[PR #13 kaynak sürümü ile doğrulanmış inceleme sürümünün farkı](https://github.com/arifkosar-source/werkar-website/compare/bc83c75d5a384d8990a37ae34138c688185e6cd7...5c82891264a9a4cd170ea8138d19ca505de6c614) yalnızca PDF değiştirme testi, inceleme dalına özgü CI ve bu durum kaydını içeriyor. Uygulama ve şema farkı yok. [İki katalog testi başarılı](https://github.com/arifkosar-source/werkar-website/actions/runs/50396788349). Sonraki adım, PR #13 incelemesinde test dosyasını mevcut CI kapsamına almak ve yetkili izole panelde kabulü tamamlamak.
