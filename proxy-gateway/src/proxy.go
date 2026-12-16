package src

import (
	"context"
	"fmt"
	"log"
	"net"
	"net/http"

	"github.com/elazarl/goproxy"
)

// createProxy membangun goproxy.ProxyHttpServer yang meneruskan setiap
// request (HTTP polos maupun HTTPS lewat CONNECT) ke upstream proxy yang
// sedang aktif menurut rotator.
//
// Catatan: SOCKS4 bekerja di level TCP (tunnel langsung ke tujuan), beda
// dengan HTTP proxy yang bekerja di level request line. Karena itu untuk
// request HTTP polos kita TIDAK pakai mekanisme proxy.Tr.Proxy bawaan Go
// (itu cuma paham upstream ber-protokol HTTP) — melainkan override
// Tr.DialContext supaya baik request HTTP maupun CONNECT/HTTPS sama-sama
// lewat dialViaUpstream, yang otomatis pilih SOCKS4 atau HTTP CONNECT
// sesuai scheme upstream yang sedang aktif.
func createProxy(rotator *ProxyRotator) *goproxy.ProxyHttpServer {
	proxy := goproxy.NewProxyHttpServer()
	proxy.Verbose = true

	dial := NewRotatingDial(rotator)

	// Request HTTP biasa (bukan CONNECT): dial langsung ke tujuan, tapi
	// lewat tunnel upstream aktif.
	proxy.Tr.Proxy = nil
	proxy.Tr.DialContext = func(ctx context.Context, network, addr string) (net.Conn, error) {
		return dial(network, addr)
	}

	// Request HTTPS (CONNECT tunnel): dial dilakukan lewat upstream aktif.
	proxy.ConnectDial = dial

	return proxy
}

func connectProxy(proxy *goproxy.ProxyHttpServer, host string, port int) {
	fmt.Printf("[SERVER] Proxy gateway berjalan pada %s:%d\n", host, port)
	log.Fatal(http.ListenAndServe(fmt.Sprintf(":%d", port), proxy))
}
