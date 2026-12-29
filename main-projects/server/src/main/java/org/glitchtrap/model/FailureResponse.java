package org.glitchtrap.model;

import org.springframework.http.HttpStatus;

public class FailureResponse {
    private HttpStatus status;
    private String message;

    public FailureResponse(HttpStatus status, String message)
    {
        this.status = status;
        this.message = message;
    }

    public HttpStatus getStatus()
    {
        return status;
    }

    public String getMessage()
    {
        return message;
    }
}
