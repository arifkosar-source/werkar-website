# Werkar canlı yönetim paneli

Kök ayar yalnızca önizleme içindir. Hesap ve D1 bağlantısı sadece yayın betiğinin açıkça seçtiği wrangler.management.jsonc içinde bulunur. Varsayılan wrangler deploy komutunu kullanmayın.

Bu inceleme dalında kök `wrangler.jsonc` yönetim paneline aittir. Web sitesi ayarları karşılaştırma için `wrangler.website.jsonc` içinde korunur. Bu dalı main veya staging dalıyla birleştirmeyin. Yayın öncesi yalnızca `node worker/deploy-production.mjs --check` kullanın. Bu komut yayın yapmaz. Mevcut Worker varsa yeniden oluşturmayın. Ayarları Settings → Builds bölümünde doğrulayın.

## İlk bağlantı

1. Cloudflare D1 ekranında yeni veritabanının tam adını kontrol edin. Beklenen ad `werkar-management-production`, kimlik `e550da6b-9ca0-4cad-9282-774fcc4ac681`. Farklıysa durun. Mevcut iki veritabanına dokunmayın.
2. Google Cloud → Google Auth Platform → Clients bölümünde canlı panel için Web application istemcisi oluşturun. Authorized redirect URIs alanına aşağıdaki adresi ekleyin. Google uygulaması test modundaysa yöneticiyi test kullanıcısı olarak ekleyin.

   `https://werkar-management-production.arifkosar.workers.dev/auth/google/callback`

3. Cloudflare → Workers & Pages → Create application → Import a repository üzerinden yeni Worker oluşturun. Mevcut site veya test panelinin ayarlarını değiştirmeyin. Otomatik algılanan site adını ve varsayılan deploy komutunu kullanmayın.

| Alan | Değer |
|---|---|
| Repository | `arifkosar-source/werkar-website` |
| Worker name | `werkar-management-production` |
| Production branch | `management-production` |
| Root | `/` |
| Build command | `node --test tests/*.test.mjs && node worker/deploy-production.mjs --check` |
| Deploy command | `node worker/deploy-production.mjs --deploy` |
| Non-production branch builds | Kapalı |

4. İlk dağıtımdan önce Build variables and secrets bölümünde şifreli olarak `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` ve `GOOGLE_BOOTSTRAP_ADMIN_EMAIL` değerlerini girin. Son alan ilk yöneticinin onaylı Gmail adresidir. Bunları sohbete veya depoya yazmayın. Derlemenin yeni D1'i listeleme, tablolarını oluşturma ve yeni Worker'ı yayımlama yetkisine ihtiyacı vardır. Node.js 22.16 veya daha yeni sürüm kullanın.
5. Önce `node worker/deploy-production.mjs --verify-db` ile salt okunur geçmiş kontrolü yapın. Eksik adımlar varsa veritabanı yedeğini ve geri dönüş noktasını doğrulayıp yalnızca incelenmiş eksik adımları ayrı uygulayın. Yayın betiği şema değiştirmez. Çakışma varsa durur. Sonra Deploy ile paneli yayınlayın.

## Yayın kontrolü

- Deployments ekranında aktif sürümü ve Bindings altında DB bağlantısını kontrol edin.
- Gizli pencerede https://werkar-management-production.arifkosar.workers.dev/ adresinde giriş istendiğini doğrulayın. İlk yönetici hesabıyla girin. Ardından GOOGLE_BOOTSTRAP_ADMIN_EMAIL değerini hem Build secrets hem Worker Variables and Secrets bölümünden kaldırın. Çıkış yapıp tekrar giriş yapın.
- Yetkisiz bir hesabın proje verilerini göremediğini kontrol edin. Ürün kartlarını ve fiyat hesabını doğrulayın. Toplam 900 CAD gider için %10 satış marjı hedefi 1.000 CAD satış ve 100 CAD kârdır. Gerçek sipariş oluşturmayın.
- Sonraki sürümlerde sorun çıkarsa aynı Worker'ın Deployments bölümünden doğrulanmış önceki sürüme dönün. Worker geri alma işlemi D1 değişikliklerini geri almaz.
