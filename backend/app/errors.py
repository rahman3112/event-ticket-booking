"""Domain errors raised by the service layer and mapped to HTTP responses by routers."""


class DomainError(Exception):
    status_code = 400

    def __init__(self, message: str):
        super().__init__(message)
        self.message = message


class ConflictError(DomainError):
    status_code = 409


class NotFoundError(DomainError):
    status_code = 404


class ForbiddenError(DomainError):
    status_code = 403


class AuthenticationError(DomainError):
    status_code = 401


class ValidationError(DomainError):
    status_code = 400
