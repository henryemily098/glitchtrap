# Sama dengan image resmi Lavalink 4.3.0: Java 17.
FROM eclipse-temurin:17-jre

RUN groupadd -r lavalink && useradd -r -g lavalink lavalink

WORKDIR /opt/Lavalink
# Taruh Lavalink.jar versi 4.3.0 di folder ini.
COPY Lavalink.jar ./Lavalink.jar
COPY application.yml ./application.yml

# Plugin diunduh Lavalink sesuai application.yml lalu disimpan di volume,
# jadi tidak diunduh ulang tiap container dibuat.
RUN mkdir -p plugins logs && chown -R lavalink:lavalink /opt/Lavalink
USER lavalink

EXPOSE 2333

HEALTHCHECK --interval=15s --timeout=5s --start-period=90s --retries=5 \
    CMD wget -q -O /dev/null --header="Authorization: ${LAVALINK_AUTH}" http://localhost:2333/v4/info || exit 1

ENTRYPOINT ["java", "-jar", "Lavalink.jar"]
