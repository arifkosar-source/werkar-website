# PR #13 katalog eşzamanlı onay doğrulaması — 18 Aralık 2026

[PR #13 kaynak sürümündeki](https://github.com/arifkosar-source/werkar-website/commit/bc83c75d5a384d8990a37ae34138c688185e6cd7) katalog API'si, 0023 şeması ve eşzamanlı onay testi GitHub'dan alındı. Yerel Node ve bellek içi SQLite ile `node --test tests/catalogue-concurrent-approval.test.mjs` geçti (1/1). İki sentetik yönetici aynı taslağı onayladığında bir yeni onaylı revizyon oluşturuldu. Diğer istek 409 yanıtı aldı. Önceki doğrulama yalnız yerel kaynak ağacına dayanıyordu.

Sonraki adım, yetkili ve izole panelde katalog revizyonu kabulü. Mevcut kanıt yerel SQLite testiyle sınırlı.

## 19 Aralık 2026 — Entegrasyon kapsamı

[PR #13 kaynak sürümü ile doğrulanmış inceleme sürümünün farkı](https://github.com/arifkosar-source/werkar-website/compare/bc83c75d5a384d8990a37ae34138c688185e6cd7...5c82891264a9a4cd170ea8138d19ca505de6c614) yalnızca PDF değiştirme testi, inceleme dalına özgü CI ve bu durum kaydını içeriyor. Uygulama ve şema farkı yok. [İki katalog testi başarılı](https://github.com/arifkosar-source/werkar-website/actions/runs/50396788349). Sonraki adım, PR #13 incelemesinde test dosyasını mevcut CI kapsamına almak ve yetkili izole panelde kabulü tamamlamak.

### 19 Aralık 2026 — Stage 4 CI kapsamı

[Stage 4 iş akışı](https://github.com/arifkosar-source/werkar-website/blob/bc83c75d5a384d8990a37ae34138c688185e6cd7/.github/workflows/stage4-tests.yml) `tests/*.test.mjs` ile PDF değiştirme testini dosya adı üzerinden kapsıyor. PR #13'ün mevcut hedefi `review/werkar-supply-release`, iş akışının pull request hedefleri ise `main` ve `stage-4-project-management`. Bu nedenle yeni test için doğrulanmış inceleme CI'sı [50396788349](https://github.com/arifkosar-source/werkar-website/actions/runs/50396788349) kabul kanıtı olarak saklanıyor. Sonraki entegrasyonda test dosyasını taşı; ana iş akışındaki test komutunu değiştirmek gerekmiyor. Yetkili izole panel kabulü açık.

### 19 Aralık 2026 — Panel bağlantısı düzeltmesi

Önceki inceleme tam API yolunu aradığı için mevcut panel bağlantısını gözden kaçırdı. `js/management.js` içindeki `catalogueEditor()`, Marka Merkezi altında mevcut genel istemciye kaynak adı olarak `catalogues` geçiriyor. İstemci tam yolu oluşturuyor. Taslak, onay ve geri çekme kontrolleri kaynakta mevcut.

Yerel Node VM testi, sentetik yöneticiye editör eklendiğini ve Yenile düğmesinin katalog GET çağrısı yaptığını doğruladı. Denetçi için editör eklenmedi. Sonraki adım mevcut ekranı izole tarayıcıda sentetik verilerle uçtan uca doğrulamak.
