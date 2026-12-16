package src

import (
	"bufio"
	"fmt"
	"io"
	"net"
	"net/http"
	"net/url"
)

// dialViaUpstream membuka koneksi tertunnel ke targetAddr lewat satu
// upstream proxy tertentu, memilih protokol tunneling berdasarkan
// upstream.Scheme:
//   - "socks4" / "socks4a" / "" (kosong)  -> handshake SOCKS4/SOCKS4a
//   - "http" / "https"                    -> HTTP CONNECT tunnel
func dialViaUpstream(upstream *url.URL, targetAddr string) (net.Conn, error) {
	switch upstream.Scheme {
	case "socks4", "socks4a", "":
		userID := ""
		if upstream.User != nil {
			userID = upstream.User.Username()
		}
		return socks4Dial(upstream.Host, targetAddr, userID)

	case "http", "https":
		return httpConnectDial(upstream, targetAddr)

	default:
		return nil, fmt.Errorf("%w: %q", errUnsupportedScheme, upstream.Scheme)
	}
}

// httpConnectDial menuneling koneksi ke targetAddr lewat upstream HTTP
// proxy memakai method CONNECT (dipertahankan untuk kompatibilitas kalau
// ada upstream lama yang masih bertipe HTTP, bukan SOCKS4).
func httpConnectDial(upstream *url.URL, targetAddr string) (net.Conn, error) {
	conn, err := net.Dial("tcp", upstream.Host)
	if err != nil {
		return nil, fmt.Errorf("gagal konek ke upstream proxy %s: %w", upstream.Redacted(), err)
	}

	connectReq := &http.Request{
		Method: "CONNECT",
		URL:    &url.URL{Opaque: targetAddr},
		Host:   targetAddr,
		Header: make(http.Header),
	}
	if upstream.User != nil {
		if pass, ok := upstream.User.Password(); ok {
			connectReq.SetBasicAuth(upstream.User.Username(), pass)
		}
	}

	if err := connectReq.Write(conn); err != nil {
		conn.Close()
		return nil, fmt.Errorf("gagal kirim CONNECT ke upstream %s: %w", upstream.Redacted(), err)
	}

	br := bufio.NewReader(conn)
	resp, err := http.ReadResponse(br, connectReq)
	if err != nil {
		conn.Close()
		return nil, fmt.Errorf("gagal baca respons CONNECT dari upstream %s: %w", upstream.Redacted(), err)
	}
	defer resp.Body.Close()

	if resp.StatusCode != http.StatusOK {
		body, _ := io.ReadAll(resp.Body)
		conn.Close()
		return nil, fmt.Errorf("upstream proxy %s menolak CONNECT (%s): %s", upstream.Redacted(), resp.Status, string(body))
	}

	return conn, nil
}

// NewRotatingDial mengembalikan fungsi dial yang, setiap kali dipanggil
// (setiap ada request/tunnel baru dari Lavalink), akan menuneling koneksi
// lewat upstream proxy yang SEDANG AKTIF menurut rotator. Fungsi ini dipakai
// baik untuk request HTTP polos (lewat Transport.DialContext) maupun untuk
// request HTTPS/CONNECT (lewat goproxy.ConnectDial) — dua-duanya butuh
// bentuk fungsi yang sama: (network, addr string) (net.Conn, error).
func NewRotatingDial(rotator *ProxyRotator) func(network, addr string) (net.Conn, error) {
	return func(network, addr string) (net.Conn, error) {
		upstream := rotator.Current()
		return dialViaUpstream(upstream, addr)
	}
}
