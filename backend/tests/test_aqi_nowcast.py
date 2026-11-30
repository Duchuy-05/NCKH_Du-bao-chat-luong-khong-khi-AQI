import numpy as np
import pandas as pd
import unittest

from app.data.aqi import _nowcast_series, compute_aqi_hourly


class NowcastTests(unittest.TestCase):
    def test_nowcast_accepts_read_only_values_without_changing_input(self):
        values = np.array([25.0, -1.0, 25.0, 25.0])
        values.flags.writeable = False
        series = pd.Series(values, copy=False)
        original = series.copy(deep=True)

        result = _nowcast_series(series)

        self.assertEqual(result.iloc[-1], 25.0)
        pd.testing.assert_series_equal(series, original)


    def test_hourly_aqi_calculates_particulate_nowcast(self):
        frame = pd.DataFrame(
            {"pm2_5": [25.0] * 12},
            index=pd.date_range("2026-11-29", periods=12, freq="h"),
        )

        result = compute_aqi_hourly(frame)

        self.assertEqual(result["aqi"].iloc[-1], 50)
        self.assertEqual(result["dominant_pollutant"].iloc[-1], "pm2_5")
