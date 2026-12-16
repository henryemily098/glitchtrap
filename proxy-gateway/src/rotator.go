package src

import (
	"log"
	"net/url"
	"sync"
	"time"
)

// ProxyRotator menyimpan daftar upstream proxy dan secara berkala mengganti
// proxy yang sedang aktif (round-robin) setiap `interval`.
type ProxyRotator struct {
	mu       sync.RWMutex
	proxies  []*url.URL
	index    int
	interval time.Duration
}

// NewProxyRotator membuat rotator dari daftar URL proxy mentah dan langsung
// menjalankan goroutine rotasi di background.
func NewProxyRotator(rawProxies []string, interval time.Duration) *ProxyRotator {
	var parsed []*url.URL
	for _, p := range rawProxies {
		u, err := url.Parse(p)
		if err != nil {
			log.Printf("[ROTATOR] Lewati upstream proxy tidak valid %q: %v", p, err)
			continue
		}
		parsed = append(parsed, u)
	}

	if len(parsed) == 0 {
		log.Fatal("[ROTATOR] Tidak ada upstream proxy yang valid setelah parsing")
	}

	r := &ProxyRotator{
		proxies:  parsed,
		interval: interval,
	}
	r.startRotation()
	return r
}

func (r *ProxyRotator) startRotation() {
	log.Printf("[ROTATOR] Rotasi aktif setiap %s, total upstream: %d", r.interval, len(r.proxies))
	log.Printf("[ROTATOR] Upstream aktif saat ini: %s", r.Current().Redacted())

	// Rotasi otomatis tidak berjalan jika hanya ada satu upstream, atau
	// interval <= 0 (dianggap "tidak rotasi").
	if len(r.proxies) <= 1 || r.interval <= 0 {
		return
	}

	go func() {
		ticker := time.NewTicker(r.interval)
		defer ticker.Stop()
		for range ticker.C {
			r.rotate()
		}
	}()
}

func (r *ProxyRotator) rotate() {
	r.mu.Lock()
	r.index = (r.index + 1) % len(r.proxies)
	current := r.proxies[r.index]
	r.mu.Unlock()

	log.Printf("[ROTATOR] Berganti ke upstream proxy: %s", current.Redacted())
}

// Current mengembalikan upstream proxy yang sedang aktif. Aman dipanggil
// secara konkuren dari banyak goroutine (setiap request masuk).
func (r *ProxyRotator) Current() *url.URL {
	r.mu.RLock()
	defer r.mu.RUnlock()
	return r.proxies[r.index]
}
