# 17 Aralık 2026 — Showroom ürün kaynakları

Kaynak sürüm [cf098f3](https://github.com/arifkosar-source/werkar-website/tree/cf098f3ff4f2e67a8a1413570fbd6563b9509723). Eşleşmeler mevcut `js/catalogue-cards.js` kayıtlarından alındı. Görsel dosyaları `images/catalogue-products/` altında.

| Üretici | Model veya katalog etiketi | Görsel | Katalog sayfası | Taslaktaki kullanım |
|---|---|---|---|---|
| PEKSAN | PKS 002 | peksan-1.jpg | `catalogs/turkey/peksan/index-mobile/3.jpg` | Lake iç kapı adayı |
| Kent Kapı | URB DV 1001 | kent-53.jpg | `catalogs/turkey/kent-kapi-urban/2.jpg` | Urban Diva kapı adayı |
| TALI | Seamless lock | catalog-60.jpg | `catalogs/china/tali-doors/index-mobile/2.jpg` | Opsiyonel kilit örneği |
| Enderpen | Highline Classic | catalog-63.jpg | `catalogs/turkey/enderpen/WERKAR_Enderpen_2027-mobile/6.jpg` | PVC profil örneği |

Node ile dört kart kaydı ve sekiz JPEG dosyasının varlığı ve dosya imzası doğrulandı. Eşleşme mevcut katalog kartına dayanır. Tam pencere konfigürasyonu, sertifika, stok ve yeni showroom kullanım izni açık.

Sonraki adım, kapı ve pencere taslaklarına uygun kapsamı belirlemek için kayıtları katalog sayfalarında görsel olarak kontrol etmek. Mevcut marka kaynakları `images/brand/werkar-logo-acik-yatay.svg` ve `css/site-content.css` altında.

## 19 Aralık 2026 — Görsel taslağın kaynak kontrolü

[Chrome paketinin HTML kaynağı](https://github.com/arifkosar-source/werkar-website/blob/e1bded25fe2b9e76c527c92151e4a7910115ff12/docs/product-supply/showroom-layout-preview.html) ile aynı commit'teki logo ve CSS karşılaştırıldı. Tek `img` öğesinin gömülü logosu `werkar-logo-acik-yatay.svg` ile bayt düzeyinde eşleşti. `site-content.css` taslağın gömülü stillerinde bulundu. PEKSAN PKS 002, Kent Kapı URB DV 1001 ve Enderpen Highline Classic adları HTML'de yer alıyor. Bu sürüm üretici ürün fotoğrafı içermiyor ve TALI kilit örneği kaynak envanterinde kalıyor.

Sonraki adım, fotoğraf eklenmeden önce ilgili dosya ve kullanım kanalı için izin kanıtını kaydetmek. Katalog kaynağının bulunması kullanım iznini doğrulamaz. Kontrol statik HTML kapsamındadır.

## 20 Aralık 2026 — Kent Kapı ve TALI yayın kapsamı

[Mevcut katalog yayın kaydı](https://github.com/arifkosar-source/werkar-website/blob/main/docs/catalogue-source-status.md), Kent Kapı Urban Seri ve TALI kataloglarının önceki yayını için proje sahibinin onayını kaydediyor. Kent Kapı için kaynak üreticinin dijital kataloğu, TALI için kullanıcıdan gelen PDF. Bu kapsamda tekil showroom kartı görseli için üretici izni kaydı bulunamadı.

| Kart adayı | Kaynak türü | Açık doğrulama |
| --- | --- | --- |
| Kent Kapı URB DV 1001, `kent-53.jpg` | Üretici kataloğuna bağlı model | Bu görselin showroom kartında kullanımı için izin |
| TALI Seamless lock, `catalog-60.jpg` | Katalogdaki kilit seçeneği | Tam kapı modeli ve görsel eşleşmesi, ardından showroom izni |

[Model kaynak testi](https://github.com/arifkosar-source/werkar-website/blob/3385ee4b5fbf52455dad27eea13db1a5608e6100/docs/product-supply/SHOWROOM-PILOT-PROVENANCE-20261217.md) ve [TALI kaynak kaydı](https://github.com/arifkosar-source/werkar-website/blob/5312bead48fee18c410d6a9d8ba3f3cfc0a8ec6e/docs/product-supply/SHOWROOM-TALI-20261217.md) karşılaştırıldı. Bu turda yeni uygulama testi yok. Sonraki adım Kent görseli için dosya bazında izin kanıtını kaydetmek ve TALI'nın tam model kodunu doğrulamak.

## 20 Aralık 2026 — TALI seri ve model ayrımı

[İki PDF sayfasına ait OCR kaydı](https://github.com/arifkosar-source/werkar-website/blob/4b3e9c131088fd15c75225c426b5a6f161ac80d5/docs/product-supply/SHOWROOM-TALI-SERIES-20261217.md) ana envanterle karşılaştırıldı. Birinci sayfadaki 45 Series, 55 Series ve T-shaped series seri adlarıdır. İkinci sayfadaki yangın ve ses yalıtımı ifadesi katalogdaki üretici başlığıdır. Mevcut kayıtlarda benzersiz model kodu, ilgili modelin görseli ve bağımsız uygunluk belgesi doğrulanmış durumda değildir. Seamless lock kartı aksesuar olarak izlenir.

Sonraki adım üreticinin model tablosunda tam kodu ve görseli eşleştirmek, ardından görsel kullanım izni ve varsa uygunluk belgesini doğrulamak. Bu tur önceki OCR kanıtının belge karşılaştırmasıyla sınırlıydı. Yeni OCR veya uygulama testi çalıştırılmadı.
