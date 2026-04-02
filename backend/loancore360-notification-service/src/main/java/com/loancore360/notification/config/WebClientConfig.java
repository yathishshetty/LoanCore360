package com.loancore360.notification.config;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.web.reactive.function.client.WebClient;

/**
 * WebClient beans for inter-service HTTP communication.
 * Each bean is pre-configured with the base URL and default headers.
 */
@Configuration
public class WebClientConfig {

    @Value("${loancore360.integration.loan-servicing-service.base-url}")
    private String loanServicingBaseUrl;

    @Value("${loancore360.integration.loan-account-service.base-url}")
    private String loanAccountBaseUrl;

    @Bean(name = "loanServicingWebClient")
    public WebClient loanServicingWebClient(WebClient.Builder builder) {
        return builder
                .baseUrl(loanServicingBaseUrl)
                .defaultHeader(HttpHeaders.CONTENT_TYPE, MediaType.APPLICATION_JSON_VALUE)
                .defaultHeader(HttpHeaders.ACCEPT, MediaType.APPLICATION_JSON_VALUE)
                .build();
    }

    @Bean(name = "loanAccountWebClient")
    public WebClient loanAccountWebClient(WebClient.Builder builder) {
        return builder
                .baseUrl(loanAccountBaseUrl)
                .defaultHeader(HttpHeaders.CONTENT_TYPE, MediaType.APPLICATION_JSON_VALUE)
                .defaultHeader(HttpHeaders.ACCEPT, MediaType.APPLICATION_JSON_VALUE)
                .build();
    }
}
