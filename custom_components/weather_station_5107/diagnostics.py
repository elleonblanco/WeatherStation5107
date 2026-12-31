"""Diagnostics, with everything private removed."""

from __future__ import annotations

from typing import Any

from homeassistant.core import HomeAssistant

from .const import CONF_PROTOCOL
from .coordinator import StationConfigEntry


async def async_get_config_entry_diagnostics(
    hass: HomeAssistant, entry: StationConfigEntry
) -> dict[str, Any]:
    """Return the raw data points, which help identify unknown sensors."""
    return {
        "protocol": entry.data[CONF_PROTOCOL],
        "options": dict(entry.options),
        "data_points": {str(dp): v for dp, v in entry.runtime_data.data.items()},
    }
