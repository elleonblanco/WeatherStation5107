"""Sensors."""

from __future__ import annotations

from dataclasses import dataclass

from homeassistant.components.sensor import (
    SensorDeviceClass,
    SensorEntity,
    SensorEntityDescription,
    SensorStateClass,
)
from homeassistant.const import (
    LIGHT_LUX,
    PERCENTAGE,
    EntityCategory,
    UnitOfPrecipitationDepth,
    UnitOfPressure,
    UnitOfSpeed,
    UnitOfTemperature,
)
from homeassistant.core import HomeAssistant, callback
from homeassistant.helpers.device_registry import DeviceInfo
from homeassistant.helpers.entity_platform import AddConfigEntryEntitiesCallback
from homeassistant.helpers.typing import StateType
from homeassistant.helpers.update_coordinator import CoordinatorEntity

from .const import CONF_WIND_DIVISOR, DEFAULT_WIND_DIVISOR, DOMAIN
from .coordinator import StationConfigEntry, StationCoordinator

# All reads go through one coordinator.
PARALLEL_UPDATES = 0


@dataclass(frozen=True, kw_only=True)
class StationSensorDescription(SensorEntityDescription):
    """A sensor and the Tuya data point it comes from."""

    dp: int
    divisor: int | None = None


def _temperature(dp: int, key: str) -> StationSensorDescription:
    return StationSensorDescription(
        dp=dp,
        key=key,
        translation_key=key,
        divisor=10,
        device_class=SensorDeviceClass.TEMPERATURE,
        state_class=SensorStateClass.MEASUREMENT,
        native_unit_of_measurement=UnitOfTemperature.CELSIUS,
    )


def _humidity(dp: int, key: str) -> StationSensorDescription:
    return StationSensorDescription(
        dp=dp,
        key=key,
        translation_key=key,
        divisor=10,
        device_class=SensorDeviceClass.HUMIDITY,
        state_class=SensorStateClass.MEASUREMENT,
        native_unit_of_measurement=PERCENTAGE,
    )


def _wind(dp: int, key: str) -> StationSensorDescription:
    # The divisor comes from the options.
    return StationSensorDescription(
        dp=dp,
        key=key,
        translation_key=key,
        device_class=SensorDeviceClass.WIND_SPEED,
        state_class=SensorStateClass.MEASUREMENT,
        native_unit_of_measurement=UnitOfSpeed.KILOMETERS_PER_HOUR,
    )


def _rain(dp: int, key: str) -> StationSensorDescription:
    return StationSensorDescription(
        dp=dp,
        key=key,
        translation_key=key,
        divisor=100,
        device_class=SensorDeviceClass.PRECIPITATION,
        native_unit_of_measurement=UnitOfPrecipitationDepth.MILLIMETERS,
        suggested_display_precision=2,
    )


def _text(
    dp: int, key: str, category: EntityCategory | None = None
) -> StationSensorDescription:
    return StationSensorDescription(
        dp=dp, key=key, translation_key=key, entity_category=category
    )


SENSORS = (
    _temperature(101, "indoor_temperature"),
    _humidity(102, "indoor_humidity"),
    _temperature(103, "outdoor_temperature"),
    _humidity(104, "outdoor_humidity"),
    StationSensorDescription(
        dp=109,
        key="pressure",
        translation_key="pressure",
        divisor=10,
        device_class=SensorDeviceClass.ATMOSPHERIC_PRESSURE,
        state_class=SensorStateClass.MEASUREMENT,
        native_unit_of_measurement=UnitOfPressure.HPA,
    ),
    _wind(110, "wind_speed"),
    _wind(111, "wind_gust"),
    _text(112, "wind_direction"),
    _rain(113, "rain_1h"),
    _rain(114, "rain_24h"),
    StationSensorDescription(
        dp=115,
        key="uv_index",
        translation_key="uv_index",
        divisor=10,
        state_class=SensorStateClass.MEASUREMENT,
    ),
    StationSensorDescription(
        dp=116,
        key="light",
        translation_key="light",
        divisor=10,
        device_class=SensorDeviceClass.ILLUMINANCE,
        state_class=SensorStateClass.MEASUREMENT,
        native_unit_of_measurement=LIGHT_LUX,
    ),
    _temperature(117, "dew_point"),
    _temperature(123, "feels_like"),
    _temperature(124, "heat_index"),
    _temperature(125, "wind_chill"),
    _text(126, "comfort"),
    _rain(134, "rain"),
    _text(140, "indoor_battery", EntityCategory.DIAGNOSTIC),
    _text(141, "outdoor_battery", EntityCategory.DIAGNOSTIC),
)


async def async_setup_entry(
    hass: HomeAssistant,
    entry: StationConfigEntry,
    async_add_entities: AddConfigEntryEntitiesCallback,
) -> None:
    """Add a sensor for each data point, as the station first sends it."""
    coordinator = entry.runtime_data
    added: set[int] = set()

    @callback
    def add_new() -> None:
        new = [s for s in SENSORS if s.dp in coordinator.data and s.dp not in added]
        added.update(s.dp for s in new)
        async_add_entities(StationSensor(coordinator, s) for s in new)

    add_new()
    entry.async_on_unload(coordinator.async_add_listener(add_new))


class StationSensor(CoordinatorEntity[StationCoordinator], SensorEntity):
    """One reading."""

    _attr_has_entity_name = True
    entity_description: StationSensorDescription

    def __init__(
        self, coordinator: StationCoordinator, description: StationSensorDescription
    ) -> None:
        """Set up the sensor."""
        super().__init__(coordinator)
        entry = coordinator.config_entry
        self.entity_description = description
        self._divisor = description.divisor
        if description.device_class is SensorDeviceClass.WIND_SPEED:
            self._divisor = entry.options.get(CONF_WIND_DIVISOR, DEFAULT_WIND_DIVISOR)
        self._attr_unique_id = f"{entry.unique_id}_{description.key}"
        self._attr_device_info = DeviceInfo(
            identifiers={(DOMAIN, str(entry.unique_id))},
            name="Weather Station",
            manufacturer="Xiamen King Height",
            model="5107 Wi-Fi",
        )

    @property
    def native_value(self) -> StateType:
        """Return the scaled reading."""
        raw = self.coordinator.data.get(self.entity_description.dp)
        if self._divisor is None:
            return raw
        if isinstance(raw, bool) or not isinstance(raw, (int, float)):
            return None
        return round(raw / self._divisor, 2)
