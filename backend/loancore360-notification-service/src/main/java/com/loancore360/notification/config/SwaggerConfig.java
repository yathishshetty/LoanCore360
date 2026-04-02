package com.loancore360.notification.config;

import io.swagger.v3.oas.models.Components;
import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.info.Contact;
import io.swagger.v3.oas.models.info.Info;
import io.swagger.v3.oas.models.info.License;
import io.swagger.v3.oas.models.security.SecurityRequirement;
import io.swagger.v3.oas.models.security.SecurityScheme;
import io.swagger.v3.oas.models.servers.Server;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import java.util.List;

/**
 * Springdoc / Swagger UI configuration for the Notification Service.
 *
 * <p>Access at: {@code http://localhost:8084/notification-service/swagger-ui.html}
 */
@Configuration
public class SwaggerConfig {

    private static final String BEARER_AUTH = "BearerAuth";

    @Bean
    public OpenAPI loanCore360NotificationOpenAPI() {
        return new OpenAPI()
                .info(new Info()
                        .title("LoanCore360 — Notification Service API")
                        .description("""
                                Module 2.10: Notifications & Alerts
                                Manages in-app notifications for EMI due dates, overdue EMIs,
                                loan approvals/rejections, disbursements, and collection actions.
                                """)
                        .version("v1.0.0")
                        .contact(new Contact()
                                .name("LoanCore360 Platform Team")
                                .email("platform@loancore360.com"))
                        .license(new License()
                                .name("Proprietary")
                                .url("https://loancore360.com")))
                .servers(List.of(
                        new Server().url("/notification-service").description("This server"),
                        new Server().url("http://localhost:8084/notification-service").description("Local")))
                .addSecurityItem(new SecurityRequirement().addList(BEARER_AUTH))
                .components(new Components()
                        .addSecuritySchemes(BEARER_AUTH, new SecurityScheme()
                                .name(BEARER_AUTH)
                                .type(SecurityScheme.Type.HTTP)
                                .scheme("bearer")
                                .bearerFormat("JWT")
                                .description("JWT token from the LoanCore360 IAM Service (Module 2.1)")));
    }
}
