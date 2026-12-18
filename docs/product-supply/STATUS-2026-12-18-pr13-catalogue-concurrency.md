# PR #13 katalog eşzamanlı onay doğrulaması — 18 Aralık 2026

[PR #13 kaynak sürümündeki](https://github.com/arifkosar-source/werkar-website/commit/bc83c75d5a384d8990a37ae34138c688185e6cd7) katalog API'si, 0023 şeması ve eşzamanlı onay testi GitHub'dan alındı. Yerel Node ve bellek içi SQLite ile `node --test tests/catalogue-concurrent-approval.test.mjs` geçti (1/1). İki sentetik yönetici aynı taslağı onayladığında bir yeni onaylı revizyon oluşturuldu. Diğer istek 409 yanıtı aldı. Önceki doğrulama yalnız yerel kaynak ağacına dayanıyordu.

Sonraki adım, yetkili ve izole panelde katalog revizyonu kabulü. Mevcut kanıt yerel SQLite testiyle sınırlı.
