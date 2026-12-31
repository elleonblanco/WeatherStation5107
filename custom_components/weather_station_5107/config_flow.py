"""Setup screens."""

from __future__ import annotations

from collections.abc import Mapping
from typing import Any

import voluptuous as vol

from homeassistant.config_entries import (
    SOURCE_RECONFIGURE,
    ConfigEntry,
    ConfigFlow,
    ConfigFlowResult,
    OptionsFlowWithReload,
)
from homeassistant.const import CONF_DEVICE_ID, CONF_HOST
from homeassistant.core import callback
from homeassistant.helpers.selector import (
    SelectSelector,
    SelectSelectorConfig,
    TextSelector,
    TextSelectorConfig,
    TextSelectorType,
)

from .const import (
    CONF_LOCAL_KEY,
    CONF_PROTOCOL,
    CONF_WIND_DIVISOR,
    DEFAULT_WIND_DIVISOR,
    DOMAIN,
)
from .station import StationError, StationKeyError, find_protocol

SCHEMA = vol.Schema(
    {
        vol.Required(CONF_HOST): str,
        vol.Required(CONF_DEVICE_ID): str,
        vol.Required(CONF_LOCAL_KEY): TextSelector(
            TextSelectorConfig(type=TextSelectorType.PASSWORD)
        ),
    }
)


class StationConfigFlow(ConfigFlow, domain=DOMAIN):
    """Add a station, or change its address or key."""

    async def async_step_user(
        self, user_input: dict[str, Any] | None = None
    ) -> ConfigFlowResult:
        """Handle a new station."""
        return await self._async_form("user", user_input, user_input)

    async def async_step_reconfigure(
        self, user_input: dict[str, Any] | None = None
    ) -> ConfigFlowResult:
        """Handle a new address or key."""
        entry = self._get_reconfigure_entry()
        shown = user_input or {
            k: entry.data[k] for k in (CONF_HOST, CONF_DEVICE_ID)
        }
        return await self._async_form("reconfigure", user_input, shown)

    async def _async_form(
        self,
        step_id: str,
        user_input: dict[str, Any] | None,
        shown: Mapping[str, Any] | None,
    ) -> ConfigFlowResult:
        errors: dict[str, str] = {}
        if user_input is not None:
            data = {k: v.strip() for k, v in user_input.items()}
            await self.async_set_unique_id(data[CONF_DEVICE_ID])
            if self.source == SOURCE_RECONFIGURE:
                self._abort_if_unique_id_mismatch()
            else:
                self._abort_if_unique_id_configured()
            try:
                data[CONF_PROTOCOL] = await self.hass.async_add_executor_job(
                    find_protocol,
                    data[CONF_HOST],
                    data[CONF_DEVICE_ID],
                    data[CONF_LOCAL_KEY],
                )
            except StationKeyError:
                errors["base"] = "wrong_key"
            except StationError:
                errors["base"] = "cannot_connect"
            else:
                if self.source == SOURCE_RECONFIGURE:
                    return self.async_update_reload_and_abort(
                        self._get_reconfigure_entry(), data=data
                    )
                return self.async_create_entry(title="Weather Station", data=data)
        return self.async_show_form(
            step_id=step_id,
            data_schema=self.add_suggested_values_to_schema(SCHEMA, shown),
            errors=errors,
        )

    @staticmethod
    @callback
    def async_get_options_flow(config_entry: ConfigEntry) -> StationOptionsFlow:
        """Return the options screen."""
        return StationOptionsFlow()


class StationOptionsFlow(OptionsFlowWithReload):
    """Wind scale, until it has been confirmed on a windy day."""

    async def async_step_init(
        self, user_input: dict[str, Any] | None = None
    ) -> ConfigFlowResult:
        """Show the options."""
        if user_input is not None:
            return self.async_create_entry(
                data={CONF_WIND_DIVISOR: int(user_input[CONF_WIND_DIVISOR])}
            )
        current = self.config_entry.options.get(CONF_WIND_DIVISOR, DEFAULT_WIND_DIVISOR)
        return self.async_show_form(
            step_id="init",
            data_schema=vol.Schema(
                {
                    vol.Required(CONF_WIND_DIVISOR, default=str(current)): SelectSelector(
                        SelectSelectorConfig(
                            options=["1", "10"], translation_key=CONF_WIND_DIVISOR
                        )
                    )
                }
            ),
        )
