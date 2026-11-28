"""Exercise integration setup with the HA interfaces stubbed locally."""
import asyncio
from dataclasses import dataclass
import importlib.util
import json
from pathlib import Path
import sys
from types import ModuleType, SimpleNamespace
import unittest
from unittest.mock import AsyncMock, Mock, patch

ROOT = Path(__file__).resolve().parents[1]
COMPONENT = ROOT / "custom_components" / "thg_historie"

@dataclass
class StaticPathConfig:
    url_path: str
    path: str
    cache_headers: bool

class FlowBase:
    def __init_subclass__(cls, **kwargs):
        super().__init_subclass__()

class IntegrationTests(unittest.IsolatedAsyncioTestCase):
    def setUp(self):
        self.add_url = Mock()
        modules = {name: ModuleType(name) for name in (
            "homeassistant", "homeassistant.components",
            "homeassistant.components.frontend", "homeassistant.components.http",
            "homeassistant.helpers", "homeassistant.helpers.config_validation",
            "homeassistant.config_entries",
        )}
        modules["homeassistant.components.frontend"].add_extra_js_url = self.add_url
        modules["homeassistant.components.http"].StaticPathConfig = StaticPathConfig
        modules["homeassistant.helpers.config_validation"].empty_config_schema = lambda domain: domain
        modules["homeassistant.config_entries"].ConfigFlow = FlowBase
        self.modules = patch.dict(sys.modules, modules)
        self.modules.start()
        self.addCleanup(self.modules.stop)
        spec = importlib.util.spec_from_file_location(
            "thg_integration_under_test", COMPONENT / "__init__.py",
            submodule_search_locations=[str(COMPONENT)],
        )
        self.integration = importlib.util.module_from_spec(spec)
        sys.modules[spec.name] = self.integration
        self.addCleanup(lambda: sys.modules.pop(spec.name, None))
        spec.loader.exec_module(self.integration)
        self.hass = SimpleNamespace(data={}, http=SimpleNamespace(async_register_static_paths=AsyncMock()))

    async def test_entry_serves_shipped_card_and_registers_module(self):
        self.assertTrue(await self.integration.async_setup(self.hass, {}))
        self.hass.http.async_register_static_paths.assert_not_called()
        self.assertTrue(await self.integration.async_setup_entry(self.hass, object()))
        paths = self.hass.http.async_register_static_paths.call_args.args[0]
        self.assertEqual(paths[0].url_path, "/thg_historie")
        self.assertFalse(paths[0].cache_headers)
        card = Path(paths[0].path) / "thg-report-card.js"
        self.assertTrue(card.is_file())
        self.assertEqual(card.read_bytes(), (ROOT / "thg-report-card.js").read_bytes())
        self.add_url.assert_called_once_with(self.hass, "/thg_historie/thg-report-card.js?v=1.3.0")

    async def test_yaml_and_entry_do_not_register_twice(self):
        await asyncio.gather(
            self.integration.async_setup(self.hass, {"thg_historie": {}}),
            self.integration.async_setup_entry(self.hass, object()),
            self.integration.async_setup_entry(self.hass, object()),
        )
        self.hass.http.async_register_static_paths.assert_awaited_once()
        self.add_url.assert_called_once()

    async def test_failed_static_setup_can_be_retried(self):
        self.hass.http.async_register_static_paths.side_effect = [RuntimeError("HTTP setup failed"), None]
        with self.assertRaises(RuntimeError):
            await self.integration.async_setup_entry(self.hass, object())
        self.assertFalse(self.hass.data["thg_historie"].get("frontend_registered", False))
        await self.integration.async_setup_entry(self.hass, object())
        self.add_url.assert_called_once()

    async def test_config_flow_has_no_credentials_and_one_unique_entry(self):
        spec = importlib.util.spec_from_file_location("thg_integration_under_test.config_flow", COMPONENT / "config_flow.py")
        flow_module = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(flow_module)
        flow = flow_module.ThgHistorieConfigFlow()
        flow.async_set_unique_id = AsyncMock()
        flow._abort_if_unique_id_configured = Mock()
        flow.async_create_entry = Mock(return_value={"type": "create_entry"})
        self.assertEqual(await flow.async_step_user(), {"type": "create_entry"})
        flow.async_set_unique_id.assert_awaited_once_with("thg_historie")
        flow._abort_if_unique_id_configured.assert_called_once()
        flow.async_create_entry.assert_called_once_with(title="THG Historie", data={})

    def test_hacs_and_manifest_package_the_integration(self):
        manifest = json.loads((COMPONENT / "manifest.json").read_text())
        package = json.loads((ROOT / "package.json").read_text())
        hacs = json.loads((ROOT / "hacs.json").read_text())
        self.assertEqual(manifest["version"], package["version"])
        self.assertEqual(manifest["domain"], "thg_historie")
        self.assertTrue(manifest["config_flow"])
        self.assertEqual(set(manifest["dependencies"]), {"frontend", "http"})
        self.assertEqual(hacs["name"], "THG Historie")

if __name__ == "__main__":
    unittest.main()
