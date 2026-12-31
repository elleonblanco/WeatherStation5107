"""Polls the station."""

from __future__ import annotations

from datetime import timedelta
import logging
from typing import Any

from homeassistant.config_entries import ConfigEntry
from homeassistant.core import HomeAssistant
from homeassistant.helpers.update_coordinator import DataUpdateCoordinator, UpdateFailed

from .const import DOMAIN, SCAN_SECONDS
from .station import Station, StationError

_LOGGER = logging.getLogger(__name__)

type StationConfigEntry = ConfigEntry[StationCoordinator]


class StationCoordinator(DataUpdateCoordinator[dict[int, Any]]):
    """Holds the latest data points."""

    config_entry: StationConfigEntry

    def __init__(
        self, hass: HomeAssistant, entry: StationConfigEntry, station: Station
    ) -> None:
        """Set up polling."""
        super().__init__(
            hass,
            _LOGGER,
            config_entry=entry,
            name=DOMAIN,
            update_interval=timedelta(seconds=SCAN_SECONDS),
        )
        self.station = station

    async def _async_update_data(self) -> dict[int, Any]:
        try:
            return await self.hass.async_add_executor_job(self.station.read)
        except StationError as err:
            raise UpdateFailed(f"The station didn't answer: {err}") from err
