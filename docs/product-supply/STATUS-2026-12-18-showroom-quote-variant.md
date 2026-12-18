# Showroom teklif varyantı doğrulaması — 18 Aralık 2026

[Dört ekran inceleme kaydı](SHOWROOM-ACCEPTANCE-2026-12-18.md)

Yerel kaynak: e2a4f14551a6ac88ae535cc1c660d5cfc75366fc. Node v24.24.0 ile `node --test tests/quotation-variants.test.mjs` çalıştı (1 geçti, 0 başarısız). Test bellekte SQLite ve sentetik ürün/proje verileri kullanır.

- Aynı ürünün teknik özellikleri korunurken adet veya alan sırası değiştiğinde varyant kimliği sabit kaldı. Ürün, ölçü veya kaplama değiştiğinde kimlik değişti.
- Yapılandırılmış teklif satırında eksik, hatalı veya tanınmayan varyant 400 döndürdü. Doğrulanmış varyant 201 döndürdü ve kimlik teklif satırına kaydedildi.
- Geçmiş teklif özeti eksik ve NULL varyantı aynı işledi. Geçerli varyant, özet parmak izine yansıdı.

[PR #13](https://github.com/arifkosar-source/werkar-website/pull/13) taslak. Bu sonuç yerel test kapsamındadır. PKS 002 ve URB DV 1001 için gerçek panel ID/SKU eşleşmesi ve yetkili ortamda kabul doğrulaması bekliyor. Sonraki adım doğrulanmış katalog model kodlarını yetkili panel kayıtlarıyla salt okunur karşılaştırmak.
