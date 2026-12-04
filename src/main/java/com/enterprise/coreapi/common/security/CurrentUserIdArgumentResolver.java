package com.enterprise.coreapi.common.security;

import com.enterprise.coreapi.common.exception.ApiException;
import com.enterprise.coreapi.common.exception.ErrorCode;
import com.enterprise.coreapi.domain.user.service.UserService;
import lombok.RequiredArgsConstructor;
import org.springframework.core.MethodParameter;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.oauth2.core.user.OAuth2User;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.stereotype.Component;
import org.springframework.web.bind.support.WebDataBinderFactory;
import org.springframework.web.context.request.NativeWebRequest;
import org.springframework.web.method.support.HandlerMethodArgumentResolver;
import org.springframework.web.method.support.ModelAndViewContainer;

import java.util.UUID;

@Component
@RequiredArgsConstructor
public class CurrentUserIdArgumentResolver implements HandlerMethodArgumentResolver {

    private final UserService userService;

    @Override
    public boolean supportsParameter(MethodParameter parameter) {
        return parameter.hasParameterAnnotation(CurrentUserId.class)
                && UUID.class.isAssignableFrom(parameter.getParameterType());
    }

    @Override
    public Object resolveArgument(MethodParameter parameter,
                                  ModelAndViewContainer mavContainer,
                                  NativeWebRequest webRequest,
                                  WebDataBinderFactory binderFactory) {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        return resolveUserPublicId(authentication);
    }

    public UUID resolveUserPublicId(Authentication authentication) {
        if (authentication == null || !authentication.isAuthenticated()) {
            throw new ApiException(ErrorCode.UNAUTHORIZED_ACCESS, "Yetkisiz istek.");
        }

        if (authentication.getPrincipal() instanceof Jwt jwt) {
            String userIdClaim = jwt.getClaimAsString("user_id");
            if (userIdClaim != null && !userIdClaim.isBlank()) {
                return UUID.fromString(userIdClaim);
            }
            return userService.getProfileByEmail(jwt.getSubject()).publicId();
        }

        if (authentication.getPrincipal() instanceof OAuth2User oauth2User) {
            Object userIdAttr = oauth2User.getAttributes().get("user_id");
            if (userIdAttr instanceof String userIdStr && !userIdStr.isBlank()) {
                return UUID.fromString(userIdStr);
            }
            Object emailAttr = oauth2User.getAttributes().get("email");
            if (emailAttr instanceof String email && !email.isBlank()) {
                return userService.getProfileByEmail(email).publicId();
            }
        }

        return userService.getProfileByEmail(authentication.getName()).publicId();
    }
}
