FROM eclipse-temurin:17-jre

# Pakai jar & plugin yang SUDAH kamu download sendiri, bukan auto-download
# saat container start - lebih cepat nyala & versi-nya konsisten/reproducible
# (nggak tiba-tiba ganti versi plugin karena Lavalink resolve dependency
# ke Maven repo tiap kali container fresh dibuat).
WORKDIR /opt/Lavalink
COPY Lavalink.jar ./Lavalink.jar
COPY plugins ./plugins
COPY application.yml ./application.yml

EXPOSE 2333

HEALTHCHECK --interval=15s --timeout=5s --start-period=30s --retries=3 \
    CMD wget -q -O- --header="Authorization: ${LAVALINK_AUTH}" http://localhost:2333/v4/info || exit 1

ENTRYPOINT ["java", "-jar", "Lavalink.jar"]