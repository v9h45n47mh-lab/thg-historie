"""Serve and automatically load the bundled THG report card."""

import asyncio
from pathlib import Path

from homeassistant.components.frontend import add_extra_js_url
from homeassistant.components.http import StaticPathConfig
from homeassistant.helpers import config_validation as cv

from .const import CARD_URL, DOMAIN, FRONTEND_URL

CONFIG_SCHEMA = cv.empty_config_schema(DOMAIN)


async def _async_register_frontend(hass):
    """Register one local frontend, including concurrent YAML/entry setup."""
    data = hass.data.setdefault(DOMAIN, {})
    lock = data.setdefault("frontend_lock", asyncio.Lock())
    async with lock:
        if data.get("frontend_registered"):
            return
        await hass.http.async_register_static_paths([
            StaticPathConfig(
                FRONTEND_URL,
                str(Path(__file__).with_name("frontend")),
                False,
            ),
        ])
        add_extra_js_url(hass, CARD_URL)
        data["frontend_registered"] = True


async def async_setup(hass, config):
    """Support the optional empty thg_historie YAML configuration."""
    if DOMAIN in config:
        await _async_register_frontend(hass)
    return True


async def async_setup_entry(hass, entry):
    """Load the local card after adding THG Historie through the UI."""
    await _async_register_frontend(hass)
    return True


async def async_unload_entry(hass, entry):
    """Allow entry removal; static frontend registration lasts until restart."""
    return True
