# Showroom inceleme kaydı — 18 Aralık 2026

[Dört ekranın HTML kaynağı](https://github.com/arifkosar-source/werkar-website/blob/6aab770fa40d937c05adb8c6f48b709a82ed77ab/docs/product-supply/showroom-layout-preview.html). Taslak mevcut WERKAR logosu ve CSS ile iki kapı modeli ve Enderpen Highline Classic örneğini içerir.

| Doğrulama | Kanıt |
| --- | --- |
| 320, 390 ve 1280 px genişliklerde yatay taşma ve klavye atlama bağlantısı | [Chrome](https://github.com/arifkosar-source/werkar-website/actions/runs/50213008171) |
| İki kapı detay bağlantısı ve geri dönüşte odak | [Chrome](https://github.com/arifkosar-source/werkar-website/actions/runs/50221399087) |
| Depodaki katalog kopyaları, hedef adres ve dil | [Chrome](https://github.com/arifkosar-source/werkar-website/actions/runs/50228124112) |
| 390 px'de PEKSAN ve Kent katalog yönlendirmesi, ilk görsel ve Türkçe listeye dönüş | [Chrome](https://github.com/arifkosar-source/werkar-website/actions/runs/50235953056) |

## 19 Aralık 2026 — Görsel inceleme paketi

[GitHub Actions görsel paketi](https://github.com/arifkosar-source/werkar-website/actions/runs/50343659118/artifacts/17246693578), ana ekran, kapı koleksiyonları, pencere sistemleri ve ürün detayının 390 ve 1280 px için sekiz Chrome görüntüsünü içerir. [Kaynak ve CI](https://github.com/arifkosar-source/werkar-website/actions/runs/50343659118). CI logonun yüklendiğini ve dört bölüm başlığının görünür olduğunu sınadı. Paketin GitHub'daki saklama süresi 25 Aralık 2026'da doluyor. Görsel onay ve yayın izinleri açık.

## Açık kabul maddeleri

- Dört ekranın görsel onayı 20 Aralık 2026 tarihinde verildi.
- Üretici görsellerinin yayın izinlerinin ayrı ayrı kayda alınması.
- Model/SKU kayıtlarının paneldeki üretici, ürün ve varyant kimlikleriyle doğrulanması.

Sonraki adım, görsel inceleme sonrasında model/SKU eşleşmesini sentetik veriyle hedefli olarak doğrulamak. Bu kayıt önceki Chrome çalıştırmalarına referans verir.

## 19 Aralık 2026 — Panel kimliği kabul kaydı

| Katalog kaydı | Doğrulanan kaynak | Panelde açık doğrulama |
| --- | --- | --- |
| PEKSAN PKS 002 | `catalogs/turkey/peksan/index-mobile/3.jpg` | Tek ürün kaydı, ürün ID'si ve SKU |
| Kent Kapı URB DV 1001 | `catalogs/turkey/kent-kapi-urban/2.jpg` | Tek ürün kaydı, ürün ID'si ve SKU |
| Enderpen Highline Classic | Katalogda PVC profil serisi | Tam pencere modeli ve konfigürasyonu belirlenmeli |

[Katalog kaynak testi](https://github.com/arifkosar-source/werkar-website/blob/c7a9328e328b58cdc61f1680cb81e18e1e718bac/docs/product-supply/SHOWROOM-PILOT-SOURCE-TEST-20261217.md) ve [sentetik teklif/varyant testi](https://github.com/arifkosar-source/werkar-website/blob/29c6c94276d762d5360fb9d87f1ca3da2054be1c/docs/product-supply/STATUS-2026-12-18-showroom-quote-variant.md) mevcut kanıtlardır. [Şema denetiminde](https://github.com/arifkosar-source/werkar-website/blob/f23357f26d264acb84c021fb223b8805b388773a/docs/product-supply/STATUS-2026-12-17-showroom-identity-audit.md) ayrı üretici anahtarı ve katalog revizyonundan ürüne yabancı anahtar bulunmadı.

Sonraki adım, yetkili ortamda iki kapı modelinin ürün kimliği ve SKU'sunu salt okunur teyit etmek. Sıfır veya birden çok eşleşmede kayıt beklemede kalır. Varyant kontrolü doğrulanmış ürünün ölçü ve özellikleriyle yapılır. Bu oturumda yeni test çalıştırılmadı ve panel verisi okunmadı.

## 19 Aralık 2026 — Görsel paket bütünlüğü

[İnceleme paketi](https://github.com/arifkosar-source/werkar-website/actions/runs/50343659118/artifacts/17246693578) indirildi. SHA-256 GitHub kaydıyla eşleşti, ZIP bütünlük kontrolü geçti ve sekiz PNG dosyası başarıyla açıldı. Dört ekranın her biri 390 ve 1280 px tarayıcı genişlikleri için pakette yer alıyor. Bu kontrol dosya bütünlüğü kapsamındadır. Sıradaki adım ekranların görsel kabulü ve üretici görsellerinin izin kaydıdır.

## 20 Aralık 2026 — Kullanıcı onayı

Proje sahibi dört ekranın görsel kabulünü ve yetkili staging oturumuyla salt okunur doğrulamaya devam edilmesini onayladı. Üretici görselleri için dosya bazında kullanım izni ve panelde model/SKU doğrulaması açık. Sonraki adım, yetkili staging oturumunda katalog ve pilot model kontrolleri.

## 20 Aralık 2026 — Yetkili staging kontrolü

Yönetici oturumunda Marka ve Kurumsal Ayarlar → E-Kataloglar → PEKSAN 2026 kartı görüldü. Panel bağlantısından Türkçe okuyucu yeni sekmede açıldı. PDF bağlantısı `peksan.pdf` hedefini gösterdi ve tıklandı. Panel tıklamasından sonra yeni bir PDF görüntüleyici sekmesi gözlenmedi. [PDF'nin doğrudan Chrome doğrulaması](https://github.com/arifkosar-source/werkar-website/commit/9d8fc6ee6074a9d44486913fcf8320ca37b42963) ayrı kanıttır.

Ürün tarayıcısındaki iki pilot detay kartında PEKSAN PKS 002 → WK-PEKSAN-1 → katalog sayfası 3 ve Kent Kapı URB DV 1001 → WK-KENT-53 → katalog sayfası 2 eşleşmeleri görüldü. Bunlar katalog kartı kodlarıdır. Kalıcı panel ürün ID/SKU kaydı ve proje varyant bağlantısı henüz teyit edilmedi. Sıradaki adım kalıcı ürün kayıtlarını salt okunur eşleştirmek. Veri yazılmadı.

## 20 Aralık 2026 — Uygulama planı onayı

Proje sahibi ürün eşleştirme, izole sentetik proje ve teklif pilotu, dört showroom ekranının inceleme dalında uygulanması ve testlerden sonra yayın kararına sunulması planını onayladı. Kalıcı ürün ID/SKU teyidi ilk teknik adımdır. Üretici görsel kullanım belgeleri ve test edilen sürümün canlı yayın kararı kendi aşamalarında bekler.

## 20 Aralık 2026 — Kalıcı ürün seçenekleri

Yetkili staging oturumunda aktif proje veya veri değiştirilmeden Proje ürünleri, Tedarikçi ürünleri ve Uygunluk belgeleri ürün seçimleri ile görünen ürün tabloları incelendi. WK-PEKSAN-1 ve WK-KENT-53 için eşleşme görülmedi. Bu gözlem mevcut panel kapsamıyla sınırlıdır ve veritabanı genelinde kayıt yokluğu anlamına gelmez. Kalıcı ID/SKU eşleştirmesi açık. Sıradaki bağımsız adım izole sentetik teklif pilotu, paralel kabul koşulu yetkili kayıt kapsamında iki ürünün teyididir.

## 20 Aralık 2026 — Teknik ve mali inceleme yetkileri

Pilot kod sürümü [4dc4275](https://github.com/arifkosar-source/werkar-website/commit/4dc4275ae99512a5375146231be3a58794890d15) ile yerelde `node --test tests/review-authorization.test.mjs` çalıştırıldı: 3/3 başarılı. İlgisiz ve pasif roller reddedildi. Teknik ve mali incelemede eşleşen roller kabul edildi. Nihai onaya hazırlık kontrolünün aktif yöneticiyle sınırlı ve salt okunur olduğu doğrulandı. Uygulama kodu veya staging verisi değişmedi. Sonraki adım sentetik teklif üzerinde inceleme kanıtının siparişe uygunluğa etkisini doğrulamak. Gerçek ürün ID/SKU eşleşmesi açık.

## 20 Aralık 2026 — Görsel teyit ve ana sayfa bağlantısı

Proje sahibi kendisine tekrar sunulan dört ekran taslağını “Uygundur” diyerek teyit etti. Türkçe ana sayfanın Teknik kaynaklar bölümüne izole inceleme dalında taslak bağlantısı eklendi (8198c5b2735cb57fcad5712bbdefa0fd070e6787). GitHub üzerinden iki dosya geri okunarak bağlantı hedefi ve taslak içi bağlantılar doğrulandı. Sonraki adım İngilizce, Almanca ve Fransızca önizleme metinleriyle masaüstü ve mobil tarayıcı testi. Yayın yapılmadı.

## 20 Aralık 2026 — Onaylanan taslağın bağlantı hedefi

Türkçe ana sayfa bağlantısının hedefi, onaya sunulan iki ayrı ürün detayını içeren GitHub sürümü 6aab770 ile eşitlendi (68942477ee17085ad3ebf5d025f2397d52c7b52b). Statik kontrolde tüm bölüm bağlantıları, iki ürün detay bağlantısı ve benzersiz HTML kimlikleri doğrulandı. Yerel Chromium başlatıcısının tarayıcı ikili dosyası eksik olduğu için bu sürümün tarayıcı testi yapılmadı. Sırada EN/DE/FR metinleri ve çalışan tarayıcı ortamında dört dil testi var. Yayın yapılmadı.

## 20 Aralık 2026 — Pages paketleme doğrulaması

fc38d9e inceleme dalı yerelde klonlandı. static.yml içindeki Prepare public website adımı aynen çalıştırıldı. Dört ana sayfa üretildi, docs dizini ve beş özel panel dosyası pakete girmedi. Türkçe ana sayfanın docs altındaki showroom hedefi mevcut yayın filtresinde bulunmadığı için doğrudan birleştirmeye hazır değil. Sadece yerel özel pakete onaylı statik HTML kopyalanıp Türkçe bağlantı yerel hedefe yönlendirildi. Dosya eşitliği ve hedefin varlığı doğrulandı. Paket yüklenmedi. Sırada diğer üç dil ve mobil/masaüstü gezinme testi var.

## 20 Aralık 2026 — Dört dilde özel paket kontrolü

İngilizce, Almanca ve Fransızca taslaklar review dalına eklendi (8821758). Yerel özel Pages paketinde dört dilin ana sayfa bağlantısı, hedef HTML dili, dört bölüm ve iki ayrı ürün detay bağlantısı statik kontrolü geçti (4/4). Dil geçişleri yerel paket kopyasında doğrulandı. docs dizini pakete alınmadı ve yükleme yapılmadı. Sırada bu özel paket için mobil ve masaüstü tarayıcı doğrulaması var.

## 20 Aralık 2026 — Özel Pages tarayıcı doğrulaması

f27f217 ile kaydedilen dört dilin yerel Pages inceleme paketi Chromium 158 ile 390 ve 1280 pikselde doğrulandı (8/8). Her senaryoda ana sayfadan aynı dilde showroom açıldı, kapı ve pencere bölümleri ile PEKSAN ve Kent Kapı detaylarına tıklandı, bölüm hedefleri ve yatay taşma kontrol edildi. Test yerel sunucuda çalıştı ve harici ağ istekleri engellendi. Katalogların harici açılışı bu testin kapsamına girmedi. Paket yüklenmedi. Sırada üretici görsel izin kanıtı ve ürün kimliği eşleştirmesi var.

## 20 Aralık 2026 — Güncel ana sayfayla uyumluluk

Güncel ana sayfa sürümü e85e069 ayrı bir yerel çalışma ağacına alındı. Bu sürümün Pages paketleme adımı çalıştırıldı. Dört showroom hedefi ve ana sayfa bağlantıları yalnızca yerel pakete eklendi. Chromium 158 ile TR/EN/DE/FR ana sayfadan showroom’a, kapı/pencere ve iki ürün detayına geçişler 390 ve 1280 pikselde tekrar doğrulandı (8/8). docs dizini pakete girmedi. Güncel ana sayfanın GitHub Actions çalışması 50656851606 başarılı. Bu çalışma yayın veya ana dal değişikliği içermiyor. Sırada dosya bazlı üretici izni ve kalıcı ürün kimlikleri var.

## 21 Aralık 2026 — Yerel katalog gezinmesi

5ec5793 ile üretilen özel pakette Chromium 390 px ile PEKSAN, Kent Kapı ve Enderpen katalog bağlantıları TR/EN/DE/FR için tıklandı (12/12). Test, mevcut Pages hedeflerinin yolunu ve dil parametresini koruyarak yalnız yerel eşdeğerleri açtı. Her hedef HTTP 200 döndü ve dil parametresi korundu. Harici yayın, PDF içeriği, kalıcı ürün kimlikleri veya kullanım izni bu testle doğrulanmadı. Sırada yetkili salt okunur ürün eşleştirmesi var.

## 21 Aralık 2026 — Yeni ana sayfa arama sürümüyle uyumluluk

Ana sayfa aramasını 15 ürün grubuna genişleten d7c3a4b ayrı yerel çalışma ağacına alındı. Özel Pages paketi 5ec5793 paketleyicisiyle bu sürümden yeniden üretildi. Chromium 390 ve 1280 pikselde TR/EN/DE/FR ana sayfa → showroom → bölüm ve iki ürün detayı geçişleri 8/8 başarılı. Bu test arama sonuçlarının içeriğini kapsamıyor. Paket yerelde kaldı. Sonraki adım kalıcı ürün kimliklerini üretici kanıtıyla eşlemek.

## 21 Aralık 2026 — Canlı showroom ve özel inceleme ayrımı

Ana dal d7c3a4b üzerinden gerçek Pages hazırlama adımı yerelde çalıştırıldı. Kök `showroom.html` ve dört ana sayfa bağlantısı pakette var. `docs` ve `showroom-review*.html` kamu paketinde yok. [Pages yayını 50690936970](https://github.com/arifkosar-source/werkar-website/actions/runs/50690936970) başarılı. Canlı `showroom.html?lang=tr` salt okunur GET gövdesi d7c3a4b dosyasıyla bayt düzeyinde eşleşti. Canlı dosya PEKSAN, Kent Kapı ve Enderpen katalog kaynak görsellerine başvuruyor. Önceki dosya bazlı izin envanterinde izin teyidi açık (738e69f). Bu turda yayın veya ana dal değişikliği yapılmadı. Sırada mevcut canlı görsel dosyalarının izin kapsamını teyit etmek ve kalıcı ürün eşlemesini sürdürmek var.

## 21 Aralık 2026 — Profil karşılaştırması ve görsel yükleme

Ana dal 31c187b ile bayt düzeyinde aynı `showroom.html` yerel Pages paketinde gerçek dosyalarla Chromium 390 ve 1280 px üzerinden çalıştırıldı. TR/EN/DE/FR senaryoları 8/8 geçti. Üç teknik satırın dört dildeki değerleri, altı görsel öğesinin yüklenmesi, Kent Kapı detayına geçişte klavye odağı ve yatay taşma kontrol edildi. Bu test üretici teknik beyanlarının veya yayın izninin doğrulaması değildir. Yayın yapılmadı. Sıradaki adım üretici izin belgeleri ile pilot ürün eşlemelerinin tamamlanması.
