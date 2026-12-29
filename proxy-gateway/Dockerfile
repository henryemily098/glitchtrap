FROM golang:1.23-alpine AS build
WORKDIR /app
COPY go.mod go.sum ./
RUN go mod download
COPY . .
RUN CGO_ENABLED=0 go build -o proxy-gateway .

# Final image cuma isi binary hasil compile - tidak bawa toolchain Go,
# jauh lebih kecil (~10-15MB) dan tidak ada source code di dalamnya.
FROM alpine:latest
WORKDIR /app
COPY --from=build /app/proxy-gateway .

EXPOSE 8080
ENTRYPOINT ["./proxy-gateway"]