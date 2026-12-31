"""Blocking, read-only access to the station over the local network."""

from __future__ import annotations

from typing import Any

import tinytuya

from .const import PROTOCOLS

# TinyTuya error codes that mean the station was reached but not understood.
_KEY_ERRORS = {"904", "914"}
_MAX_PUSHES = 20


class StationError(Exception):
    """The station didn't answer."""


class StationKeyError(StationError):
    """The station answered, but the key or protocol is wrong."""


class Station:
    """One station. Not thread safe: the coordinator makes one call at a time."""

    def __init__(self, host: str, device_id: str, key: str, protocol: float) -> None:
        """Remember how to reach the station."""
        self._args = (device_id, host, key)
        self._protocol = protocol
        self._device: tinytuya.Device | None = None
        self._dps: dict[int, Any] = {}

    def read(self) -> dict[int, Any]:
        """Return every data point seen so far, with the latest values."""
        if self._device is None:
            self._device = tinytuya.Device(
                *self._args,
                version=self._protocol,
                persist=True,
                connection_timeout=3,
                connection_retry_limit=1,
            )
        try:
            result = self._device.status()
            self._raise_on_error(result)
            self._merge(result)
            # Changes the station pushed between polls are waiting to be read.
            for _ in range(_MAX_PUSHES):
                pushed = self._device.receive()
                if not pushed or "Error" in pushed:
                    break
                self._merge(pushed)
        except StationError:
            self.close()
            raise
        except (OSError, ValueError) as err:
            self.close()
            raise StationError(str(err)) from err
        return dict(self._dps)

    def close(self) -> None:
        """Drop the connection. The station allows very few at once."""
        if self._device is not None:
            self._device.close()
            self._device = None

    def _merge(self, result: Any) -> None:
        if isinstance(result, dict):
            for dp, value in (result.get("dps") or {}).items():
                self._dps[int(dp)] = value

    @staticmethod
    def _raise_on_error(result: Any) -> None:
        if isinstance(result, dict) and "Error" in result:
            if str(result.get("Err")) in _KEY_ERRORS:
                raise StationKeyError(result["Error"])
            raise StationError(result["Error"])


def find_protocol(host: str, device_id: str, key: str) -> float:
    """Return the protocol version the station answers to."""
    failure: StationError = StationError("no readings")
    for protocol in PROTOCOLS:
        station = Station(host, device_id, key, protocol)
        try:
            if station.read():
                return protocol
        except StationKeyError as err:
            failure = err
        except StationError as err:
            if not isinstance(failure, StationKeyError):
                failure = err
        finally:
            station.close()
    raise failure
