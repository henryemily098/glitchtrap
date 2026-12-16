# proxy-gateway

Perantara (forward proxy) antara **Lavalink** dan platform target (mis. YouTube).
Lavalink dikonfigurasi untuk memakai `proxy-gateway` sebagai HTTP proxy-nya.
`proxy-gateway` sendiri meneruskan tiap request ke salah satu **upstream proxy**
dari daftar yang kamu sediakan, dan **berganti upstream secara otomatis**
setiap periode waktu tertentu (round-robin).

```
Lavalink  --->  proxy-gateway  --->  [upstream proxy A / B / C ...]  --->  YouTube dkk
                (port 8080)          (berganti tiap interval)
```

## Cara pakai

1. Siapkan daftar upstream proxy. Format URL yang didukung:

   - `socks4://[userid@]host:port` — upstream **SOCKS4** (default kalau scheme dikosongkan, mis. `host:port` saja juga dianggap SOCKS4)
   - `socks4a://[userid@]host:port` — sama seperti di atas, ditulis eksplisit
   - `http://[user:pass@]host:port` — upstream **HTTP proxy** (pakai method CONNECT), dipertahankan untuk kompatibilitas kalau kamu masih ada proxy tipe ini

   Kamu bisa campur kedua tipe dalam satu daftar; scheme di tiap URL menentukan protokol tunneling yang dipakai per-proxy itu.

   Ada 2 cara mengisi daftarnya (pilih salah satu):

   - **Env var** `PROXY_LIST` (dipisah koma):
     ```bash
     export PROXY_LIST="socks4://1.2.3.4:1080,socks4://user@5.6.7.8:1080"
     ```
   - **File** `proxies.json` di working directory (lihat `proxies.json.example`):
     ```json
     ["socks4://1.2.3.4:1080", "socks4://user@5.6.7.8:1080"]
     ```
     `PROXY_LIST` selalu diprioritaskan kalau keduanya ada.

2. Atur interval rotasi (opsional, default `5m`):
   ```bash
   export PROXY_ROTATE_INTERVAL=10m   # contoh lain: 30s, 1h
   ```

3. Atur host/port bind proxy-gateway (opsional, default `0.0.0.0:8080`):
   ```bash
   export PROXY_GATEWAY_HOST=0.0.0.0
   export PROXY_GATEWAY_PORT=8080
   ```

4. Jalankan:
   ```bash
   go mod tidy   # sekali saja, untuk memastikan go.sum lengkap
   go run .
   ```

5. Di konfigurasi Lavalink (`application.yml`), arahkan proxy ke sini, contoh
   untuk plugin youtube-source yang mendukung HTTP proxy:
   ```yaml
   plugins:
     youtube:
       httpProxy: "http://<ip-server-proxy-gateway>:8080"
   ```
   (Cek dokumentasi plugin/source yang kamu pakai untuk nama field proxy yang tepat —
   ada yang lewat konfigurasi Lavalink langsung, ada yang lewat env var JVM
   `-Dhttp.proxyHost` / `-Dhttp.proxyPort`.)

## Cara kerja rotasi

- `src/rotator.go` menyimpan daftar upstream proxy dan sebuah goroutine timer
  yang menggeser index ke proxy berikutnya (round-robin) setiap `interval`.
- SOCKS4 bekerja di level TCP (tunnel langsung ke tujuan), beda dengan HTTP
  proxy yang bekerja di level request line. Karena itu `src/proxy.go` TIDAK
  memakai mekanisme `proxy.Tr.Proxy` bawaan Go (yang cuma paham upstream
  ber-protokol HTTP) — baik request HTTP polos (lewat `Tr.DialContext`)
  maupun request HTTPS/CONNECT (lewat `proxy.ConnectDial`) sama-sama
  dialihkan lewat `dialViaUpstream`, yang otomatis pilih SOCKS4 atau HTTP
  CONNECT sesuai scheme upstream yang sedang aktif menurut rotator.
- `src/socks4.go` berisi implementasi handshake **SOCKS4/SOCKS4a** manual
  (tanpa dependency eksternal, karena `golang.org/x/net/proxy` hanya
  mendukung SOCKS5). Kalau host tujuan berupa domain (bukan IP), otomatis
  dikirim lewat ekstensi SOCKS4a supaya resolve dilakukan di sisi upstream.
- `src/dialer.go` juga masih menyimpan jalur HTTP CONNECT (`httpConnectDial`)
  untuk upstream lama yang masih bertipe HTTP proxy.

## Keterbatasan saat ini

- SOCKS4 di spesifikasi aslinya hanya untuk alamat IPv4 (ekstensi SOCKS4a
  menambahkan dukungan hostname, sudah dipakai otomatis di sini). SOCKS6/IPv6
  belum didukung.
- Upstream SOCKS4 dengan autentikasi hanya mendukung field USERID sederhana
  sesuai spesifikasi SOCKS4 (bukan username+password seperti SOCKS5).
- Rotasi murni berbasis waktu (round-robin sequential). Kalau kamu mau
  strategi lain (random, skip proxy yang lagi error/rate-limited, dsb),
  itu juga bisa ditambahkan di `rotator.go`.

## Catatan build

Kode ini sudah saya build & jalankan (verifikasi rotasi jalan tiap interval)
menggunakan copy lokal dependency karena sandbox saya tidak bisa akses
`proxy.golang.org`/`golang.org` secara langsung. Di mesinmu dengan akses
internet normal, cukup jalankan `go mod tidy && go run .` seperti biasa.
