package com.nanya.school.common.exception;

public class ResourceNotFoundException extends RuntimeException {
    public ResourceNotFoundException(String resource, Object id) {
        super(resource + " introuvable (id=" + id + ")");
    }

    public ResourceNotFoundException(String message) {
        super(message);
    }
}
