package src

import (
	"encoding/json"
	"log"
	"os"
	"strconv"
	"strings"
	"time"
)

// Config menampung seluruh konfigurasi runtime proxy-gateway.
type Config struct {
	Host           string        // alamat bind proxy-gateway
	Port           int           // port bind proxy-gateway
	Proxies        []string      // daftar upstream proxy (format: scheme://user:pass@host:port)
	RotateInterval time.Duration // seberapa sering upstream proxy berganti
}

const (
	defaultHost     = "0.0.0.0"
	defaultPort     = 8080
	defaultInterval = 5 * time.Minute
	proxyListFile   = "proxies.json"
)

// LoadConfig membaca konfigurasi dari environment variable, dengan fallback
// ke file proxies.json untuk daftar upstream proxy.
//
// Environment variable yang didukung:
//   - PROXY_GATEWAY_HOST     : host bind (default: 0.0.0.0)
//   - PROXY_GATEWAY_PORT     : port bind (default: 8080)
//   - PROXY_ROTATE_INTERVAL  : durasi rotasi, contoh "5m", "30s", "1h" (default: 5m)
//   - PROXY_LIST             : daftar upstream proxy dipisah koma,
//     contoh "http://user:pass@1.2.3.4:8080,http://5.6.7.8:8080"
//
// Jika PROXY_LIST kosong, proxy-gateway akan mencoba membaca daftar dari
// file proxies.json (array JSON berisi string URL proxy) di working directory.
func LoadConfig() Config {
	cfg := Config{
		Host:           defaultHost,
		Port:           defaultPort,
		RotateInterval: defaultInterval,
	}

	if h := os.Getenv("PROXY_GATEWAY_HOST"); h != "" {
		cfg.Host = h
	}

	if p := os.Getenv("PROXY_GATEWAY_PORT"); p != "" {
		if v, err := strconv.Atoi(p); err == nil {
			cfg.Port = v
		} else {
			log.Printf("[CONFIG] PROXY_GATEWAY_PORT tidak valid (%v), pakai default %d", err, defaultPort)
		}
	}

	if iv := os.Getenv("PROXY_ROTATE_INTERVAL"); iv != "" {
		if d, err := time.ParseDuration(iv); err == nil {
			cfg.RotateInterval = d
		} else {
			log.Printf("[CONFIG] PROXY_ROTATE_INTERVAL tidak valid (%v), pakai default %s", err, defaultInterval)
		}
	}

	if list := os.Getenv("PROXY_LIST"); list != "" {
		for _, p := range strings.Split(list, ",") {
			p = strings.TrimSpace(p)
			if p != "" {
				cfg.Proxies = append(cfg.Proxies, p)
			}
		}
	} else {
		cfg.Proxies = loadProxiesFromFile(proxyListFile)
	}

	if len(cfg.Proxies) == 0 {
		log.Fatal("[CONFIG] Tidak ada upstream proxy dikonfigurasi. Set env PROXY_LIST atau buat file proxies.json (lihat proxies.json.example)")
	}

	return cfg
}

func loadProxiesFromFile(path string) []string {
	data, err := os.ReadFile(path)
	if err != nil {
		return nil
	}

	var list []string
	if err := json.Unmarshal(data, &list); err != nil {
		log.Printf("[CONFIG] Gagal parse %s: %v", path, err)
		return nil
	}

	return list
}
