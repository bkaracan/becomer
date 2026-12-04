package com.enterprise.coreapi.common.security;

import com.enterprise.coreapi.security.sso.SsoProperties;
import jakarta.servlet.http.HttpServletRequest;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.GetMapping;

/**
 * Spring Boot backend üzerinde /login adresine yönlendirilen veya doğrudan erişilen
 * istekleri yapılandırılmış frontend (sso.frontend-url) login sayfasına yönlendirir.
 */
@Controller
@RequiredArgsConstructor
public class LoginRedirectController {

    private final SsoProperties ssoProperties;

    @GetMapping("/login")
    public String redirectToFrontend(HttpServletRequest request) {
        String queryString = request.getQueryString();
        String target = "redirect:" + ssoProperties.getNormalizedFrontendUrl() + "/auth/login";
        return (queryString != null && !queryString.isBlank()) ? target + "?" + queryString : target;
    }
}
