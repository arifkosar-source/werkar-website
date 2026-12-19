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
