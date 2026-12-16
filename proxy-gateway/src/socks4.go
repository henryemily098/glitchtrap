package src

import (
	"encoding/binary"
	"errors"
	"fmt"
	"io"
	"net"
	"strconv"
)

const (
	socks4Version    byte = 0x04
	socks4CmdConnect byte = 0x01

	socks4ReplyGranted        byte = 0x5A // 90
	socks4ReplyRejected       byte = 0x5B // 91
	socks4ReplyNoIdentd       byte = 0x5C // 92
	socks4ReplyUserIDMismatch byte = 0x5D // 93
)

// socks4Dial membuka koneksi TCP ke server SOCKS4 di proxyAddr, lalu
// melakukan handshake SOCKS4 (atau SOCKS4a jika targetAddr berupa hostname,
// bukan IPv4) untuk minta di-CONNECT-kan ke targetAddr. Jika upstream
// menyetujui, net.Conn yang dikembalikan sudah tertunnel langsung ke tujuan.
func socks4Dial(proxyAddr, targetAddr, userID string) (net.Conn, error) {
	host, portStr, err := net.SplitHostPort(targetAddr)
	if err != nil {
		return nil, fmt.Errorf("alamat tujuan tidak valid %q: %w", targetAddr, err)
	}

	port, err := strconv.Atoi(portStr)
	if err != nil || port < 0 || port > 65535 {
		return nil, fmt.Errorf("port tujuan tidak valid %q", portStr)
	}

	conn, err := net.Dial("tcp", proxyAddr)
	if err != nil {
		return nil, fmt.Errorf("gagal konek ke SOCKS4 upstream %s: %w", proxyAddr, err)
	}

	req := make([]byte, 0, 16)
	req = append(req, socks4Version, socks4CmdConnect)

	portBytes := make([]byte, 2)
	binary.BigEndian.PutUint16(portBytes, uint16(port))
	req = append(req, portBytes...)

	// Kalau host bukan IPv4 literal, pakai ekstensi SOCKS4a: DSTIP diisi
	// pola 0.0.0.x (x != 0) sebagai penanda "resolve hostname di sisi
	// server", lalu hostname aslinya dikirim setelah USERID.
	useSocks4a := false
	ip := net.ParseIP(host)
	if ip == nil {
		useSocks4a = true
		req = append(req, 0x00, 0x00, 0x00, 0x01)
	} else {
		ip4 := ip.To4()
		if ip4 == nil {
			conn.Close()
			return nil, fmt.Errorf("SOCKS4 hanya mendukung alamat IPv4 (dapat IPv6: %s)", host)
		}
		req = append(req, ip4...)
	}

	req = append(req, []byte(userID)...)
	req = append(req, 0x00) // null-terminator USERID

	if useSocks4a {
		req = append(req, []byte(host)...)
		req = append(req, 0x00) // null-terminator hostname
	}

	if _, err := conn.Write(req); err != nil {
		conn.Close()
		return nil, fmt.Errorf("gagal kirim request SOCKS4 ke %s: %w", proxyAddr, err)
	}

	// Response SOCKS4 selalu 8 byte tetap: VN, CD, DSTPORT(2), DSTIP(4).
	// Baca langsung dari conn (bukan lewat bufio) supaya tidak ada byte
	// tersisa yang "kebuang" begitu koneksi mulai ditunnel data aslinya.
	resp := make([]byte, 8)
	if _, err := io.ReadFull(conn, resp); err != nil {
		conn.Close()
		return nil, fmt.Errorf("gagal baca respons SOCKS4 dari %s: %w", proxyAddr, err)
	}

	switch resp[1] {
	case socks4ReplyGranted:
		return conn, nil
	case socks4ReplyRejected:
		conn.Close()
		return nil, fmt.Errorf("SOCKS4 upstream %s menolak koneksi (request rejected/failed)", proxyAddr)
	case socks4ReplyNoIdentd:
		conn.Close()
		return nil, fmt.Errorf("SOCKS4 upstream %s menolak koneksi (identd tidak bisa dihubungi)", proxyAddr)
	case socks4ReplyUserIDMismatch:
		conn.Close()
		return nil, fmt.Errorf("SOCKS4 upstream %s menolak koneksi (userid tidak cocok)", proxyAddr)
	default:
		conn.Close()
		return nil, fmt.Errorf("SOCKS4 upstream %s menolak koneksi (kode balasan %d)", proxyAddr, resp[1])
	}
}

var errUnsupportedScheme = errors.New("scheme upstream proxy tidak didukung")
