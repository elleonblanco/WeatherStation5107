import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
import weather_station as ws


def rows(dps, **kw):
    return {r["key"]: r for r in ws.decode(dps, **kw)}


def test_real_indoor_reading():
    r = rows({"101": 187})["indoor_temperature"]
    assert ws.display(r["value"], r["unit"], metric=False) == "65.7 °F"


def test_stuck_placeholder_is_dropped():
    assert rows({"1": -200}) == {}


def test_wind_scale_is_adjustable():
    assert rows({"110": 20})["wind_speed"]["value"] == 20
    assert rows({"110": 20}, wind_divisor=10)["wind_speed"]["value"] == 2


def test_unknown_points_are_kept():
    assert rows({"200": "x"})["dp_200"]["known"] is False
