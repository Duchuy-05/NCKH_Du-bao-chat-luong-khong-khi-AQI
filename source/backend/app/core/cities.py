"""Shared display names and representative coordinates for supported cities."""
from __future__ import annotations

from typing import Any


# Tọa độ WGS84 (vĩ độ, kinh độ), là điểm đại diện, không phải trạm đo.
# Địa chỉ mới sau sắp xếp năm 2025: phường trực thuộc thành phố, không ghi quận.
# Đối chiếu OpenStreetMap/Nominatim ngày 01/12/2026; đây là dữ liệu bản đồ
# tham khảo, không thay thế xác nhận địa giới hành chính của cơ quan nhà nước.
# Nominatim trả về đối tượng gần điểm truy vấn; liên kết dưới đây giữ nguyên
# tọa độ đầu vào để có thể tra cứu lại, không dùng tọa độ đối tượng thay thế.
CITIES: dict[str, dict[str, Any]] = {
    # Phường Hoàn Kiếm, TP. Hà Nội — khu vực trụ sở UBND TP., 79 Đinh Tiên Hoàng.
    # https://nominatim.openstreetmap.org/reverse?lat=21.0285&lon=105.8542&format=jsonv2&accept-language=vi
    "hanoi": {"name": "Hà Nội", "latitude": 21.0285, "longitude": 105.8542},
    # Phường Lê Chân, TP. Hải Phòng — khu vực ngõ Đình Đông.
    # https://nominatim.openstreetmap.org/reverse?lat=20.8449&lon=106.6881&format=jsonv2&accept-language=vi
    "haiphong": {"name": "Hải Phòng", "latitude": 20.8449, "longitude": 106.6881},
    # Phường Hòa Cường, TP. Đà Nẵng — khu vực đường vào ga đến sân bay Đà Nẵng.
    # https://nominatim.openstreetmap.org/reverse?lat=16.0544&lon=108.2022&format=jsonv2&accept-language=vi
    "danang": {"name": "Đà Nẵng", "latitude": 16.0544, "longitude": 108.2022},
    # Phường Tân Sơn, TP. Hồ Chí Minh — khu vực đường Phan Huy Ích.
    # https://nominatim.openstreetmap.org/reverse?lat=10.8231&lon=106.6297&format=jsonv2&accept-language=vi
    "hochiminh": {"name": "TP. Hồ Chí Minh", "latitude": 10.8231, "longitude": 106.6297},
    # Phường Long Tuyền, TP. Cần Thơ — nguồn tra cứu không trả về tên đường.
    # https://nominatim.openstreetmap.org/reverse?lat=10.0452&lon=105.7469&format=jsonv2&accept-language=vi
    "cantho": {"name": "Cần Thơ", "latitude": 10.0452, "longitude": 105.7469},
}
