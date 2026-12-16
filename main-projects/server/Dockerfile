FROM eclipse-temurin:25-jdk-alpine
ARG JAR_FILE=target/*.jar
COPY ${JAR_FILE} app.jar
EXPOSE 3001

HEALTHCHECK --interval=30s --timeout=5s --start-period=30s --retries=3 \
    CMD wget -q -O- http://localhost:3001/actuator/health || exit 1

ENTRYPOINT ["java","-jar","/app.jar"]