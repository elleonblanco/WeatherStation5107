"""5107 Weather Station: a Tuya weather station read over the local network."""

from __future__ import annotations

from homeassistant.const import CONF_DEVICE_ID, CONF_HOST, Platform
from homeassistant.core import HomeAssistant

from .const import CONF_LOCAL_KEY, CONF_PROTOCOL
from .coordinator import StationConfigEntry, StationCoordinator
from .station import Station

PLATFORMS = [Platform.SENSOR]


async def async_setup_entry(hass: HomeAssistant, entry: StationConfigEntry) -> bool:
    """Set up one station."""
    station = Station(
        entry.data[CONF_HOST],
        entry.data[CONF_DEVICE_ID],
        entry.data[CONF_LOCAL_KEY],
        entry.data[CONF_PROTOCOL],
    )
    coordinator = StationCoordinator(hass, entry, station)
    await coordinator.async_config_entry_first_refresh()
    entry.runtime_data = coordinator
    await hass.config_entries.async_forward_entry_setups(entry, PLATFORMS)
    return True


async def async_unload_entry(hass: HomeAssistant, entry: StationConfigEntry) -> bool:
    """Unload one station."""
    unloaded = await hass.config_entries.async_unload_platforms(entry, PLATFORMS)
    if unloaded:
        await entry.runtime_data.async_shutdown()
        await hass.async_add_executor_job(entry.runtime_data.station.close)
    return unloaded
