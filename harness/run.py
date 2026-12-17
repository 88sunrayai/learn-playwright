"""Runs a lesson script with optional headed / slow-mo and an automatic final screenshot."""
import glob
import os
import runpy
import sys

from playwright.async_api import BrowserType as AsyncBrowserType
from playwright.sync_api import BrowserType as SyncBrowserType

HEADED = os.environ.get("PW_HEADED") == "1"
SLOWMO = int(os.environ.get("PW_SLOWMO") or 0)
_shots = 0


def _tweak(kwargs):
    if HEADED:
        kwargs["headless"] = False
    if SLOWMO:
        kwargs["slow_mo"] = SLOWMO
    return kwargs


def _pages(browser):
    return [p for c in browser.contexts for p in c.pages if p.url != "about:blank"]


def _wants_shot():
    return not glob.glob("*.png")


_sync_launch = SyncBrowserType.launch


def sync_launch(self, **kwargs):
    browser = _sync_launch(self, **_tweak(kwargs))
    close = browser.close

    def close_with_shot(*a, **k):
        global _shots
        try:
            if _wants_shot():
                for p in _pages(browser):
                    _shots += 1
                    p.screenshot(path=f"stage-{_shots}.png")
        except Exception:
            pass
        return close(*a, **k)

    browser.close = close_with_shot
    return browser


_async_launch = AsyncBrowserType.launch


async def async_launch(self, **kwargs):
    browser = await _async_launch(self, **_tweak(kwargs))
    close = browser.close

    async def close_with_shot(*a, **k):
        global _shots
        try:
            if _wants_shot():
                for p in _pages(browser):
                    _shots += 1
                    await p.screenshot(path=f"stage-{_shots}.png")
        except Exception:
            pass
        return await close(*a, **k)

    browser.close = close_with_shot
    return browser


SyncBrowserType.launch = sync_launch
AsyncBrowserType.launch = async_launch

if __name__ == "__main__":
    script = sys.argv[1]
    sys.argv = sys.argv[1:]
    runpy.run_path(script, run_name="__main__")
