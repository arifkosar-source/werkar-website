# Katalog PDF değiştirme akışı — 18 Aralık 2026

[Önceki eşzamanlı onay testi](STATUS-2026-12-18-catalogue-concurrent-approval.md)

Yerel e2a4f14551a6ac88ae535cc1c660d5cfc75366fc ağacında mevcut katalog API'si ve 0023 şeması ile tek bir sentetik akış geçti. Bellek içi SQLite üzerinde ilk PDF taslak ve onay aşamalarından geçti, ardından geri çekildi. Doğrudan yeniden onay 409 döndürdü. Yeni PDF ayrı bir taslak üzerinden onaylandı. Beş revizyonda ilk üç kayıt eski PDF yolunu, son iki kayıt yeni yolu korudu.

Test yerel kaynak ağacında çalıştı. GitHub bu yerel kaynak SHA'sını dosya okumasında 404 ile döndürdü. Bu inceleme dalı yalnızca test kanıtını içerir. Sonraki adım aynı akışı uzakta erişilebilir sürüm ve yetkili izole panel üzerinde doğrulamak.
