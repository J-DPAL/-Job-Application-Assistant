"""Logging utilities."""

import logging


def _configure_logger() -> logging.Logger:
    logger = logging.getLogger("app")
    if logger.handlers:
        return logger

    logger.setLevel(logging.INFO)
    handler = logging.StreamHandler()
    formatter = logging.Formatter(
        fmt="%(asctime)s %(levelname)s %(name)s %(message)s",
        datefmt="%Y-%m-%d %H:%M:%S",
    )
    handler.setFormatter(formatter)
    logger.addHandler(handler)
    return logger


_LOGGER = _configure_logger()


def info(message: str, *args, **kwargs) -> None:
    """Log an informational message."""
    _LOGGER.info(message, *args, **kwargs)


def warning(message: str, *args, **kwargs) -> None:
    """Log a warning message."""
    _LOGGER.warning(message, *args, **kwargs)


def error(message: str, *args, **kwargs) -> None:
    """Log an error message."""
    _LOGGER.error(message, *args, **kwargs)


def get_logger() -> logging.Logger:
    """Return the configured logger for advanced usage."""
    return _LOGGER
