# WERKAR — Saha Ölçümü, Doğrama Tasarımı ve Üretici Teklif Talebi
2026-12-23 · Onaylı geliştirme yönü. Bu çalışma, mevcut WERKAR yönetim panelinin uzantısıdır. Canlı yayın veya gerçek üretim yetkisi verilmemiştir.

## İş akışı
1. Yetkili saha/proje kullanıcısı aktif projeyi seçer. Her açıklığa benzersiz poz, mahal, ölçü birimi, genişlik, yükseklik, adet ve açılım türü girer.
2. Ölçü türleri ayrı: sahada ölçülen açıklık ve üretici onayı olmayan önerilen kasa. İmalat ölçüsü bu verilerden otomatik türetilmez.
3. PVC/alüminyum, istenen marka/seri, cam, renk, donanım, montaj dahil/hariç veya iki ayrı fiyat ve saha notları talep olarak saklanır. Üreticiye ait doğrulanmamış kombinasyonlar ürün uygunluğu sayılmaz.
4. Pozların şematik dış görünümü ve ölçüleri ile tek RFQ paketi oluşturulur. Üretici kesin ölçü, sistem uyumu, montaj ve kapsamı doğrular. WERKAR otomatik e-posta veya sipariş göndermez.
5. Üreticilerin gelen fiyatları mevcut tedarikçi teklifleri, maliyet, belge ve sipariş akışıyla ilişkilendirilir; özel alış fiyatı ve marj RFQ dosyasına aktarılmaz.

## Geliştirme kapıları
- A — İzole prototip ve proje ekranındaki yerel taslak. mm/inç dönüşümü; sabit, yan açılır, çift açılım, üstten açılım, sürme; poz ekleme/düzeltme/kaldırma; toplam adet ve geometrik alan; proje kimliğine bağlı JSON taslak; yazdırılabilir PDF talebi; TR/EN/DE/FR. Oturum belleği dışında otomatik kayıt yok.
- B — Sunucu tarafı kalıcılık: proje kapsamlı erişim, yetkili kayıt ve okuma; taslak/revizyon tarihçesi, sunucu doğrulaması ve çakışma kontrolü. Yeni migration önce yerel test ve yedek kontrolü. Hiçbir mevcut kayıt değiştirilmez.
- C — Üretici talebi revizyonu: değişmez RFQ anlık görüntüsü, tarih ve gönderen; poz ve belge eşleştirmesi; proje teklifleri içinden üretici cevaplarının kıyaslanması. Dağıtım sadece açık kullanıcı eylemi; otomatik gönderim yok.
- D — Teknik sistem kütüphanesi (pilot SPECTRAL 90): üretici kaynak adresi, sürüm, profil kodu, kesit, ağırlık, cam aralığı ve donanım uyumu. Her bilgi kaynak ve geçerlilik sınırıyla ayrı doğrulanır.
- E — Üretim: üreticinin doğrulanmış kesim/bağlantı kuralları, ölçü toleransı, cam boşlukları, kanat ve yük sınırı, donanım ve makina kuralları ile yetkili teknik kontrol. Onay yoksa yalnız çizimli RFQ üretilebilir.
- F — Staging kullanıcı kabulü, rol ve veri ayrımı, geri dönüş planı, fiziksel mobil/masaüstü kontrolü. Üretim/live ancak ayrı onayla.

Saha doğrulama, yerel mevzuat ve performans değerlendirmesi uzman işidir; şematik çizim teknik veya üretim onayı değildir. Açık GitHub deposuna gerçek teklif, müşteri kimliği, fiyat veya saha ölçü belgesi koyulmaz. Testler sentetik örneklerle yürütülür.

## 23 Aralık sesli görüşme ek kapsamı (onaylı)
- Kapı, pencere, sürme ürün grubu ve mahal/poz notları ayrı; ölçüler ilk girişte mm, cm veya inç (kesirli inç dahil). Girilen asıl birim korunur, alternatif birim anında gösterilir. Birim değiştirme açık dönüşüm kararı gerektirir.
- A4 şablonu KLEİDCO örneğinin okunabilirliği temel alınarak hazırlanır; gerçek WERKAR logosu, proje/revizyon/tarih, çizim, poz/adet, birincil çıktı birimi ve eşdeğer ölçü, saha notu, cam malzemesi/fabrika cam montajı/saha montajı/nakliye kapsamı ayrı. Çıktı dili ekran dilinden bağımsız TR/EN/DE/FR; kullanıcı metinleri kaynak dilinde. Ölçü teyidi ve sipariş/imalat olmadığı uyarısı. Sayfa alanı yetmezse yeni A4 sayfasına geçilir.
- Dünya örnekleri: Windowmaker Measure (çoklu ölçüm/ayrı açıklık ve imalat), Logikal (ortak veri ve sistem kontrolü), Klaes CAD/DoorDesigner (ölçülü çizim ve ayrı kapı tasarımı), SchüCal (doğrulanmış üretici verisiyle malzeme hesabı). Sahada üç nokta ölçü, diyagonal, eşik/duvar derinliği, ölçü kaynağı ve iç/dış referans, fotoğraf izni ve gizlilik, değişmez talep anlık görüntüsü, sürüm ve üretici teyidi B–E aşamalarında ele alınır. Kaynaklar: https://windowmaker.com/windomaker-measure/ ; https://windowmaker.com/product-releases-and-updates/ ; https://www.logikal-software.com/en/solutions/design-calculation ; https://www.klaes.com/en/solutions/cad ; https://www.klaes.com/en/solutions/doordesigner ; https://www.schueco.com/uk/fabricators/digital-solutions/schuecal .
- Paralel tedarikçi iletişim rehberi ayrı dalda: firma/kişi arama, çoklu yetkili, durum ve güvenli iletişim; Outlook/M365 ve gerçek gönderim sonraki aşama. Gerçek kişi verisi public GitHub'a alınmaz. Tedarikçi dalı feature/supplier-directory-dec23, commit 364f01f1c3353a7485585507aa056f7138b0d23a; migration 0025 bu modüle ayrılmıştır. Saha kalıcılığı için numara ancak güncel migration ledger doğrulandıktan sonra seçilir.
- Özel önizleme modül haritası, sentetik veri ve gerçek gönderim yok. Canlı ortamdan bağımsız. Saatlik ilerleme ve doğrulanmış commit/test, geri dönüş noktaları; kullanıcıya tekrarlanan boş bildirim yok.
