"""Configure the local THG report frontend."""

from homeassistant import config_entries

from .const import DOMAIN


class ThgHistorieConfigFlow(config_entries.ConfigFlow, domain=DOMAIN):
    """One local frontend entry; existing report entities remain in YAML."""

    VERSION = 1

    async def async_step_user(self, user_input=None):
        """Register the frontend without collecting any school credentials."""
        await self.async_set_unique_id(DOMAIN)
        self._abort_if_unique_id_configured()
        return self.async_create_entry(title="THG Historie", data={})
