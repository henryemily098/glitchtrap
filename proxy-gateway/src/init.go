package src

import (
	"log"
	"net/http"

	"github.com/elazarl/goproxy"
	"github.com/joho/godotenv"
)

func Initizalization() {
	if err := godotenv.Load(); err != nil {
		log.Println("[INFO] File .env tidak ditemukan, membaca system environment langsung.")
	}

	cfg := LoadConfig()

	rotator := NewProxyRotator(cfg.Proxies, cfg.RotateInterval)
	proxy := createProxy(rotator)

	proxy.OnRequest().DoFunc(func(r *http.Request, ctx *goproxy.ProxyCtx) (*http.Request, *http.Response) {
		r.Header.Set("X-GoProxy", "yxorPoG-X")
		log.Printf("[REQUEST] %s %s -> upstream %s", r.Method, r.URL.Host, rotator.Current().Redacted())
		return r, nil
	})

	connectProxy(proxy, cfg.Host, cfg.Port)
}
