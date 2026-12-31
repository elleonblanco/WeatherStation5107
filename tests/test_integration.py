"""Runs the integration in a real Home Assistant, against a pretend station."""

from datetime import timedelta
from unittest.mock import patch

import pytest
from homeassistant.components.frontend import DATA_EXTRA_MODULE_URL
from homeassistant.config_entries import ConfigEntryState
from homeassistant.util import dt as dt_util
from pytest_homeassistant_custom_component.common import (
    MockConfigEntry,
    async_fire_time_changed,
)

from custom_components.weather_station_5107.const import DOMAIN
from custom_components.weather_station_5107.diagnostics import (
    async_get_config_entry_diagnostics,
)

USER = {"host": "10.0.0.5", "device_id": "dev123", "local_key": "secretkey"}
FIRST = {"1": -200, "101": 187, "102": 370, "110": 2, "111": 3, "112": "W"}


class FakeDevice:
    """Speaks 3.5 only, like the real one."""

    offline = False
    pushes: list = []
    speaks = 3.5

    def __init__(self, *args, version, **kwargs):
        self.version = version

    def status(self):
        if self.offline:
            return {"Error": "Network Error: Unable to Connect", "Err": "901"}
        if self.version != self.speaks:
            return {"Error": "Check device key or version", "Err": "914"}
        return {"dps": dict(FIRST)}

    def receive(self):
        return self.pushes.pop(0) if self.pushes else None

    def close(self):
        pass


@pytest.fixture(autouse=True)
def device():
    FakeDevice.offline, FakeDevice.pushes, FakeDevice.speaks = False, [], 3.5
    with patch(
        "custom_components.weather_station_5107.station.tinytuya.Device", FakeDevice
    ):
        yield FakeDevice


async def start(hass, data=None):
    return await hass.config_entries.flow.async_init(
        DOMAIN, context={"source": "user"}, data=data
    )


async def load(hass, **kwargs):
    entry = MockConfigEntry(
        domain=DOMAIN, unique_id="dev123", data={**USER, "protocol": 3.5}, **kwargs
    )
    entry.add_to_hass(hass)
    await hass.config_entries.async_setup(entry.entry_id)
    await hass.async_block_till_done()
    return entry


async def tick(hass):
    async_fire_time_changed(hass, dt_util.utcnow() + timedelta(seconds=31))
    await hass.async_block_till_done(wait_background_tasks=True)


async def test_setup_screen(hass):
    assert (await start(hass))["type"] == "form"
    result = await start(hass, USER)
    await hass.async_block_till_done()
    assert result["type"] == "create_entry"
    assert result["data"]["protocol"] == 3.5
    assert (await start(hass, USER))["reason"] == "already_configured"


async def test_older_protocol_is_found(hass, device):
    device.speaks = 3.3
    assert (await start(hass, USER))["data"]["protocol"] == 3.3


async def test_setup_errors(hass, device):
    device.speaks = None
    result = await start(hass, USER)
    assert result["errors"] == {"base": "wrong_key"}
    device.offline = True
    result = await hass.config_entries.flow.async_configure(result["flow_id"], USER)
    assert result["errors"] == {"base": "cannot_connect"}


async def test_readings_and_late_sensors(hass, device):
    await load(hass)
    get = hass.states.get
    assert get("sensor.weather_station_indoor_temperature").state == "18.7"
    assert get("sensor.weather_station_indoor_humidity").state == "37.0"
    assert get("sensor.weather_station_wind_speed").state == "2.0"
    assert get("sensor.weather_station_wind_direction").state == "W"
    assert get("sensor.weather_station_outdoor_temperature") is None
    device.pushes = [{"dps": {"103": 67}}]
    await tick(hass)
    assert get("sensor.weather_station_outdoor_temperature").state == "6.7"


async def test_offline_then_back(hass, device):
    await load(hass)
    device.offline = True
    await tick(hass)
    name = "sensor.weather_station_indoor_temperature"
    assert hass.states.get(name).state == "unavailable"
    device.offline = False
    async_fire_time_changed(hass, dt_util.utcnow() + timedelta(seconds=70))
    await hass.async_block_till_done(wait_background_tasks=True)
    assert hass.states.get(name).state == "18.7"


async def test_wind_option(hass):
    entry = await load(hass)
    flow = await hass.config_entries.options.async_init(entry.entry_id)
    await hass.config_entries.options.async_configure(
        flow["flow_id"], {"wind_divisor": "10"}
    )
    await hass.async_block_till_done()
    assert hass.states.get("sensor.weather_station_wind_gust").state == "0.3"


async def test_new_address(hass):
    entry = await load(hass)
    flow = await entry.start_reconfigure_flow(hass)
    result = await hass.config_entries.flow.async_configure(
        flow["flow_id"], {**USER, "host": "10.0.0.9"}
    )
    await hass.async_block_till_done()
    assert result["reason"] == "reconfigure_successful"
    assert entry.data["host"] == "10.0.0.9"


async def test_unload_and_diagnostics(hass):
    entry = await load(hass)
    report = str(await async_get_config_entry_diagnostics(hass, entry))
    assert "187" in report
    assert not any(secret in report for secret in USER.values())
    assert await hass.config_entries.async_unload(entry.entry_id)
    assert entry.state is ConfigEntryState.NOT_LOADED


async def test_card_is_served(hass, hass_client):
    await load(hass)
    client = await hass_client()
    page = await client.get("/weather_station_5107/card.js")
    assert page.status == 200
    assert "weather-station-5107-card" in await page.text()
    urls = hass.data[DATA_EXTRA_MODULE_URL].urls
    assert any(url.startswith("/weather_station_5107/card.js?v=") for url in urls)
