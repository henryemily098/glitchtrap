package org.glitchtrap.config;

import org.springframework.boot.web.embedded.tomcat.TomcatServletWebServerFactory;
import org.springframework.boot.web.server.WebServerFactoryCustomizer;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class TomcatConfig {

    /**
     * Tomcat 10.1.42+ membatasi maxPartCount = 10 secara default (total semua part
     * multipart: field teks + file upload). Form Welcome & Goodbye mengirim lebih
     * dari 10 part sekaligus, sehingga memicu FileCountLimitExceededException.
     */
    @Bean
    public WebServerFactoryCustomizer<TomcatServletWebServerFactory> tomcatMaxPartCountCustomizer() {
        return factory -> factory.addConnectorCustomizers(connector -> {
            connector.setMaxPartCount(50);
            connector.setMaxPartHeaderSize(1024);
        });
    }
}
