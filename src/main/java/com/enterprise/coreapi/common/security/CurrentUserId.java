package com.enterprise.coreapi.common.security;

import io.swagger.v3.oas.annotations.Parameter;

import java.lang.annotation.Documented;
import java.lang.annotation.ElementType;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.Target;

/**
 * Oturum açmış kullanıcının publicId (UUID) bilgisini JWT veya OAuth2User
 * kimlik bağlamından otomatik çözümleyip controller parametresine enjekte eder.
 */
@Target(ElementType.PARAMETER)
@Retention(RetentionPolicy.RUNTIME)
@Documented
@Parameter(hidden = true)
public @interface CurrentUserId {
}
