# JAR di-build di dalam Docker: cukup `docker compose up -d --build`,
# tidak perlu Java/Maven di komputer.
FROM maven:3.9-eclipse-temurin-21 AS build
WORKDIR /build
COPY pom.xml .
COPY src ./src
# Cache ~/.m2 supaya dependensi tidak diunduh ulang tiap build.
RUN --mount=type=cache,target=/root/.m2 mvn -B -q clean package -DskipTests

FROM eclipse-temurin:21-jre-alpine
COPY --from=build /build/target/*.jar app.jar
RUN addgroup -S app && adduser -S app -G app
USER app
EXPOSE 3001

HEALTHCHECK --interval=30s --timeout=5s --start-period=30s --retries=3 \
    CMD wget -q -O- http://localhost:3001/actuator/health || exit 1

ENTRYPOINT ["java","-jar","/app.jar"]
