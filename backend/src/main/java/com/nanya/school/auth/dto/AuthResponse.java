package com.nanya.school.auth.dto;

import com.nanya.school.user.dto.UserResponse;

public record AuthResponse(String token, String tokenType, long expiresInMs, UserResponse user) {
}
