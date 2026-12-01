from datetime import date

import pandas as pd

from app.data import ingest_open_meteo as ingest


def test_end_date_includes_midnight_needed_for_daily_aqi(monkeypatch):
    captured = {}

    def fetch(city, start, end):
        index = pd.date_range(start, pd.Timestamp(end) + pd.Timedelta(hours=23), freq="h")
        return pd.DataFrame({"pm2_5": 30.0, "pm10": 40.0}, index=index)

    def store(city, hourly, daily):
        captured["daily"] = daily
        captured["hourly"] = hourly

    monkeypatch.setattr(ingest, "fetch_city_hourly", fetch)
    monkeypatch.setattr(ingest, "store_city_data", store)
    ingest.ingest_city("hanoi", date(2025, 11, 29), date(2025, 11, 30))
    assert pd.notna(captured["daily"].loc["2025-11-30", "aqi"])
    assert captured["daily"].index.max() == pd.Timestamp("2025-11-30")
    assert captured["hourly"].index.max() == pd.Timestamp("2025-12-01")
