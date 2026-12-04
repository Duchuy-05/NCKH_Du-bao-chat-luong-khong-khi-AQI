# AirVision

AirVN là hệ thống dự báo chất lượng không khí (AQI) cho 5 thành phố lớn của Việt Nam: Hà Nội, Hải Phòng, Đà Nẵng, TP. Hồ Chí Minh và Cần Thơ.

Hệ thống gồm:
- **Dữ liệu:** lấy chuỗi giờ về chất lượng không khí và thời tiết từ Open-Meteo, làm sạch, tính VN_AQI theo giờ và theo ngày, rồi lưu vào PostgreSQL.
- **Mô hình:** mỗi thành phố có hai bộ mô hình Support Vector Regression (SVR) riêng: một bộ dự báo 7 ngày (daily) và một bộ dự báo 24 giờ (hourly).
- **API:** FastAPI cung cấp dự báo, AQI hiện tại, khuyến cáo sức khỏe và endpoint huấn luyện lại mô hình.
- **Giao diện:** React + Vite hiển thị AQI hiện tại, bản đồ theo thành phố, dự báo 7 ngày, dự báo 24 giờ và khuyến cáo sức khỏe.

## Mục lục

1. [Công nghệ](#công-nghệ)
2. [Kiến trúc và luồng dữ liệu](#kiến-trúc-và-luồng-dữ-liệu)
3. [Giao diện](#giao-diện)
4. [Phương pháp xây dựng dữ liệu và huấn luyện](#phương-pháp-xây-dựng-dữ-liệu-và-huấn-luyện)
5. [Cấu trúc thư mục](#cấu-trúc-thư-mục)
6. [Cài đặt và chạy bằng Docker Compose](#cài-đặt-và-chạy-bằng-docker-compose)
7. [Chạy backend và frontend riêng](#chạy-backend-và-frontend-riêng)
8. [API chính](#api-chính)
9. [Hạn chế](#hạn-chế)
10. [Hướng phát triển](#hướng-phát-triển)

## Công nghệ

| Thành phần | Công nghệ |
| --- | --- |
| Frontend | React 19, TypeScript, Vite, Tailwind CSS 4, Recharts, React Router |
| Backend API | FastAPI, Uvicorn, Pydantic |
| Machine learning | scikit-learn (SVR, StandardScaler, TransformedTargetRegressor, GridSearchCV, TimeSeriesSplit), pandas, NumPy, joblib |
| Cơ sở dữ liệu | PostgreSQL 16, SQLAlchemy, Alembic (migration) |
| Nguồn dữ liệu | Open-Meteo Air Quality API (CAMS), Open-Meteo Archive và Forecast API |
| Triển khai | Docker Compose; frontend build bằng Node 22 và phục vụ bằng Nginx; backend chạy Python 3.10 |

## Giao diện

Giao diện có ba trang chính, chuyển đổi qua thanh điều hướng phía trên và hỗ trợ tiếng Việt/tiếng Anh cùng chế độ sáng/tối.

**1. Trang chủ.** Banner lớn "Chất lượng không khí các thành phố lớn ở Việt Nam" kèm thẻ tóm tắt thành phố nổi bật, hiển thị AQI hiện tại, mức chất lượng (ví dụ "Tốt") và dự báo ngày mai. Phía dưới là lưới thẻ 5 thành phố, mỗi thẻ có AQI hiện tại, thời điểm cập nhật và AQI dự báo ngày mai. Nút "Tải lại dữ liệu" làm mới toàn bộ số liệu. Hai khối lối tắt dẫn tới "Dự báo chi tiết" (SVR 7 ngày và 24 giờ) và "Khuyến cáo sức khỏe".

![Trang chủ](source/frontend/src/assets/home.png)

**2. Bản đồ dự báo.** Bản đồ Việt Nam với các điểm thành phố được tô màu và ghi số theo VN_AQI hiện tại, kèm nhãn quần đảo Hoàng Sa và Trường Sa. Bên phải là danh sách AQI hiện tại và AQI ngày mai của từng thành phố; thành phố đang chọn được làm nổi bật. Có chú thích rõ các điểm trên bản đồ là tọa độ đại diện dùng để lấy dữ liệu Open-Meteo, không phải vị trí trạm quan trắc.

![Bản đồ dự báo](source/frontend/src/assets/forescast_map.png)

**3. Dự báo AQI.** Chọn thành phố ở góc phải trên. Hàng thẻ hiển thị dự báo AQI cho 7 ngày kế tiếp, mỗi thẻ có giá trị và nhãn mức độ (Tốt, Trung bình, Kém...). Bên dưới là biểu đồ đường "Diễn biến AQI dự báo 7 ngày" từ mô hình SVR. Trang này có ghi chú rằng đây là giá trị dự báo cho tọa độ đại diện của thành phố, không phải phép đo trực tiếp.

![Dự báo AQI](source/frontend/src/assets/aqi_forecast.png)

## Kiến trúc và luồng dữ liệu

```text
Open-Meteo (chất lượng không khí + thời tiết)
        │
        ▼
ingest_open_meteo  ──► làm sạch ──► tính VN_AQI giờ/ngày ──► PostgreSQL
                                                              │
                              ┌───────────────────────────────┤
                              ▼                               ▼
                 train_all_cities (SVR daily/hourly)   API FastAPI
                              │                               │
                              ▼                               ▼
              source/backend/models/*.joblib        Frontend React (Nginx)
```

Một số điểm quan trọng trong luồng:

- **Dữ liệu huấn luyện và dự báo đều đọc từ PostgreSQL.** Không có bước trung gian dạng Parquet.
- **Đồng bộ dữ liệu định kỳ:** khi API khởi động, một tác vụ nền làm mới dữ liệu tháng trước và tháng hiện tại cho cả 5 thành phố. Mặc định tác vụ chạy lúc 06:00 và 18:00 (giờ Việt Nam), bám theo chu kỳ cập nhật CAMS. Một advisory lock trong PostgreSQL ngăn nhiều worker chạy đồng thời.
- **AQI hiện tại** (`/api/air-quality/current`) lấy trực tiếp giá trị giờ mới nhất từ Open-Meteo, không qua database.
- **Khuyến cáo sức khỏe** được đọc từ bảng trong PostgreSQL và xoay vòng theo khung giờ.

## Phương pháp xây dựng dữ liệu và huấn luyện

### 1. Làm sạch và tính AQI

- Nồng độ ô nhiễm âm được coi là thiếu (missing), không dùng làm giá trị hợp lệ.
- Ngoại lai trong dữ liệu thời tiết bị loại bỏ; các khoảng trống ngắn được nội suy.
- Dữ liệu được làm sạch trước khi ghi vào database, và VN_AQI được tính trước khi upsert.
- **PM2.5 và PM10 theo giờ** dùng trung bình Nowcast 12 giờ; **PM theo ngày** dùng trung bình 24 giờ.
- **Các khí khác (CO, NO₂, SO₂, O₃) theo ngày** dùng giá trị lớn nhất theo quy định (giờ cao nhất, hoặc trung bình 8 giờ lớn nhất với O₃).
- `air_quality_observations.aqi` lưu AQI theo giờ; `aqi_daily_observations.aqi` lưu AQI theo ngày cùng các đặc trưng thời tiết đã tổng hợp.
- Giá trị AQI theo ngày chỉ được lưu khi ngày đó đã kết thúc (theo giờ Việt Nam). Dữ liệu giờ của hôm nay vẫn được lưu để dùng cho dự báo theo giờ.

### 2. Đặc trưng (features)

- **Daily:** trễ (lag) 1, 2, 3, 5, 7, 14, 21, 30 ngày; trễ theo mùa cùng ngày-tháng năm trước (±3 ngày); thống kê trượt (trung bình, độ lệch chuẩn, min, max) cửa sổ 3, 7, 14, 30 ngày; đặc trưng mùa (season), gió mùa Đông Bắc, và các đặc trưng thời tiết tổng hợp.
- **Hourly:** trễ 1, 2, 3, 6, 12, 24, 48, 72, 168 giờ; trễ theo chu kỳ 24 giờ, 3 ngày và 7 ngày; thống kê trượt cửa sổ 24 giờ, 72 giờ và 7 ngày; đặc trưng thời tiết và mùa.
- Mã thành phố được mã hóa one-hot khi huấn luyện.

Mọi lag và cửa sổ trượt chỉ dùng dữ liệu quá khứ (đã shift), nhằm tránh rò rỉ thông tin tương lai.

### 3. Mô hình SVR

- **Pipeline:** `StandardScaler` cho đặc trưng, và `TransformedTargetRegressor` cho biến mục tiêu. Scaler chỉ được fit trên tập train của từng fold, tránh data leakage.
- **Kernel RBF**, siêu tham số tối ưu bằng `GridSearchCV` trên C, gamma và epsilon.
- **Kiểm định chéo:** `TimeSeriesSplit(n_splits=5)`, giữ đúng thứ tự thời gian.
- **Daily (7 ngày):** có 7 mô hình một đầu ra, mỗi mô hình ứng với một horizon h = 1…7. Mỗi horizon chỉ dùng các mẫu cùng mùa với ngày dự báo, kết hợp cửa sổ 30 ngày gần nhất và cùng khoảng ngày-tháng ở các năm lịch sử. Không thay thế ngày thiếu bằng ngày khác và không fallback sang mùa khác.
- **Hourly (24 giờ):** dự báo từng giờ t+1 đến t+24.
- Mỗi artifact lưu tham số tốt nhất, số mẫu, mùa, khoảng thời gian huấn luyện, và các metric MAE/RMSE trên chuỗi kiểm định theo thời gian.

### 4. Quy trình huấn luyện

```powershell
# Từ thư mục backend, sau khi đã có dữ liệu trong PostgreSQL
python -m app.training.SVR.train_all_cities                       # 5 thành phố × daily/hourly (10 lượt)
python -m app.training.SVR.train_all_cities --city hanoi --city danang
python -m app.training.SVR.train_all_cities --target daily
```

- Script huấn luyện tuần tự, bỏ qua lượt lỗi để chạy tiếp và trả mã thoát `1` nếu có lượt thất bại.
- Mỗi lần huấn luyện thành công tạo một file `models/<city>-<target>-YYYYMMDD-<run-id>.joblib`. Bộ dự báo luôn dùng artifact mới nhất của thành phố.
- Có thể gọi huấn luyện qua API: `POST /admin/train?target=all&city=danang` (yêu cầu header `X-Internal-Api-Key`).

## Cấu trúc thư mục

```text
NCKH/
├── README.md
├── docker-compose.yml          # PostgreSQL, backend, frontend
├── .env.example                # Biến môi trường cho Docker Compose
├── docs/                       # Tài liệu bổ sung (kiến trúc, hướng dẫn, ghi chú thiết kế...)
└── source/
    ├── backend/
    │   ├── Dockerfile
    │   ├── requirements.txt
    │   ├── .env.example            # Biến môi trường cho chạy backend trực tiếp
    │   ├── alembic.ini
    │   ├── migrations/             # Alembic: schema, bảng AQI, khuyến cáo, lịch sử huấn luyện
    │   ├── models/                 # Artifact .joblib theo thành phố (tạo khi huấn luyện)
    │   ├── app/
    │   │   ├── main.py             # Khởi tạo FastAPI, route, tác vụ đồng bộ nền
    │   │   ├── core/               # Cấu hình, danh sách thành phố, kết nối DB
    │   │   ├── data/               # Ingestion Open-Meteo, tính AQI, làm sạch, loader PostgreSQL
    │   │   ├── features/           # Đặc trưng theo ngày, theo giờ, thời tiết, mùa
    │   │   ├── models/             # Lớp SVR và schema Pydantic
    │   │   ├── training/SVR/       # Huấn luyện daily/hourly và train_all_cities
    │   │   └── services/           # Dự báo, AQI hiện tại, đồng bộ Open-Meteo, khuyến cáo
    │   ├── script/                 # Script tiện ích đối chiếu baseline
    │   └── tests/                  # Unit test backend
    └── frontend/
        ├── Dockerfile              # Build Vite, phục vụ bằng Nginx
        ├── nginx.conf
        ├── .env.example            # VITE_API_BASE_URL
        ├── package.json
        ├── vite.config.ts
        ├── src/
        │   ├── pages/              # Trang chủ, bản đồ, dự báo AQI, khuyến cáo, giới thiệu
        │   ├── components/         # Header, footer, bản đồ thành phố, modal...
        │   ├── hooks/              # Lấy dữ liệu dự báo, AQI, khuyến cáo
        │   ├── services/apiClient/ # Gọi API backend
        │   ├── adapters/           # Chuyển đổi response API sang kiểu dữ liệu giao diện
        │   ├── context/            # Ngôn ngữ, theme sáng/tối
        │   └── utils/              # Hàm AQI, định dạng, scroll reveal
        └── tests/                  # Test cho API client, adapter, kiểu dữ liệu
```

## Cài đặt và chạy bằng Docker Compose

Yêu cầu: Docker Desktop hoặc Docker Engine có Docker Compose.

Từ thư mục gốc:

```powershell
Copy-Item .env.example .env
docker compose up --build -d
```

Compose sẽ khởi chạy PostgreSQL, chạy `alembic upgrade head`, rồi khởi động FastAPI. Frontend chỉ start sau khi backend pass health check.

| Dịch vụ | Địa chỉ |
| --- | --- |
| Frontend | http://localhost:5173 |
| Swagger UI | http://localhost:3000/docs |
| Health check | http://localhost:3000/health |
| PostgreSQL | localhost:5432 |

**Lần đầu chạy**, database còn trống nên cần nạp dữ liệu lịch sử và huấn luyện mô hình:

```powershell
docker compose exec backend python -m app.data.ingest_open_meteo
docker compose exec backend python -m app.training.SVR.train_all_cities
```

- Lệnh nạp dữ liệu mặc định lấy từ `2022-10-01` đến hôm qua, cho cả 5 thành phố. Có thể dùng `--start-date`, `--end-date`, `--city`.
- Huấn luyện mất thời gian đáng kể vì phải chạy grid search cho 10 lượt.
- Dữ liệu PostgreSQL nằm trong volume `pgdata`. Model nằm trong `source/backend/models/` (được mount vào container).

Dừng dịch vụ:

```powershell
docker compose down          # giữ lại dữ liệu
docker compose down -v       # XÓA cả volume PostgreSQL
```

Biến quan trọng trong `.env` gốc:

| Biến | Ý nghĩa |
| --- | --- |
| `POSTGRES_*`, `POSTGRES_PORT` | Thông tin PostgreSQL trong container |
| `INTERNAL_API_KEY` | Khóa bảo vệ endpoint huấn luyện. Đổi trước khi đưa lên môi trường thật |
| `VITE_API_BASE_URL` | URL API mà **trình duyệt** gọi tới. Được nhúng lúc build frontend, nên đổi xong phải build lại |
| `CORS_ALLOW_ORIGINS` | Các origin frontend được phép gọi API |
| `DATA_SYNC_ENABLED`, `DATA_SYNC_TIMES` | Bật/tắt và lịch đồng bộ Open-Meteo nền |

## Chạy backend và frontend riêng

Phù hợp khi phát triển: sửa code và xem thay đổi ngay, không phải build lại container.

### Yêu cầu

- Python 3.10 trở lên
- Node.js 18 trở lên
- PostgreSQL đang chạy (có thể chạy riêng container `postgres` từ compose)

### Backend

```powershell
Copy-Item source/backend/.env.example source/backend/.env
# Sửa DATABASE_URL trong source/backend/.env, ví dụ:
# postgresql+psycopg://airvision:<mật khẩu>@localhost:5432/airvision

cd source/backend
python -m venv .venv
.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt

python -m alembic upgrade head
python -m app.data.ingest_open_meteo
python -m app.training.SVR.train_all_cities

uvicorn app.main:app --reload --port 3000
```

Lưu ý:
- Nếu không đặt `DATABASE_URL`, có thể dùng `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASSWORD`.
- Khi API chạy, tác vụ đồng bộ nền sẽ tự cập nhật dữ liệu gần đây. Có thể tắt bằng `DATA_SYNC_ENABLED=false`.

### Frontend

Mở một terminal khác:

```powershell
Copy-Item source/frontend/.env.example source/frontend/.env
cd source/frontend
npm ci
npm run dev
```

Frontend mặc định gọi `http://localhost:3000/api`. Muốn đổi, sửa `VITE_API_BASE_URL` trong `source/frontend/.env`. Các lệnh khác:

```powershell
npm run build      # build ra thư mục dist/
npm run preview    # xem bản build
npm run lint       # kiểm tra kiểu TypeScript (tsc --noEmit)
```

### Chạy test

```powershell
# Backend (cần cài pytest trước: python -m pip install pytest)
cd source/backend
python -m pytest tests

# Frontend: các file test nằm trong source/frontend/tests nhưng package.json chưa có script test
```

## API chính

| Endpoint | Mô tả |
| --- | --- |
| `GET /health` | Trạng thái service và tình trạng có model của từng thành phố |
| `GET /api/air-quality/current?city=hanoi` | AQI hiện tại tính từ nồng độ Open-Meteo |
| `GET /api/air-quality/predict/daily?algo=svr&city=hanoi` | Dự báo 7 ngày |
| `GET /api/air-quality/predict/hourly?algo=svr&city=hanoi` | Dự báo 24 giờ |
| `GET /api/air-quality/health` | Trạng thái dịch vụ ML cho frontend |
| `GET /api/health-advice` | Khuyến cáo sức khỏe từ PostgreSQL |
| `GET /forecast/daily`, `GET /forecast/hourly` | Phiên bản dự báo nội bộ, yêu cầu `X-Internal-Api-Key` nếu đã cấu hình |
| `POST /admin/train?target=daily\|hourly\|all&city=...` | Huấn luyện lại mô hình, bắt buộc có `X-Internal-Api-Key` |

Mã thành phố hợp lệ: `hanoi`, `haiphong`, `danang`, `hochiminh`, `cantho`.

Ví dụ huấn luyện lại một thành phố trên PowerShell:

```powershell
$headers = @{ "X-Internal-Api-Key" = "khóa-của-bạn" }
Invoke-RestMethod -Method Post -Uri "http://localhost:3000/admin/train?target=all&city=danang" -Headers $headers
```

## Hạn chế

- **Không phải đo trực tiếp tại trạm quan trắc.** Toàn bộ giá trị (kể cả AQI hiện tại) lấy từ mô hình CAMS qua Open-Meteo, dựa trên tọa độ đại diện của thành phố. Giao diện đã ghi chú điều này.
- **Phụ thuộc nguồn dữ liệu ngoài.** Nếu Open-Meteo lỗi hoặc đổi định dạng, việc nạp dữ liệu và AQI hiện tại sẽ bị ảnh hưởng. Đồng bộ nền chỉ ghi log lỗi theo từng thành phố và không dừng API.
- **Huấn luyện nặng.** Grid search và TimeSeriesSplit cho 10 lượt mất nhiều thời gian, và endpoint `/admin/train` chạy đồng bộ trong request nên có thể timeout. Nên dùng script dòng lệnh cho lần huấn luyện đầy đủ.
- **Dự báo daily chỉ dùng một phần lịch sử.** Cửa sổ huấn luyện bị giới hạn theo mùa và theo ngày-tháng, nên với một số thành phố hoặc mùa có ít mẫu thì mô hình có thể không huấn luyện được.
- **Không có tài khoản, đăng nhập hay lưu lịch sử dự báo.** Chỉ có một khóa nội bộ đơn giản cho endpoint huấn luyện.
- **Bảo mật cấu hình mặc định.** `.env.example` dùng mật khẩu và khóa mẫu; phải đổi trước khi triển khai.
- **Frontend chưa có script test.** Các file trong `source/frontend/tests` chưa được chạy tự động qua `npm`.
- **Chưa có đánh giá độ chính xác công khai.** Metric MAE/RMSE được lưu trong từng artifact nhưng chưa tổng hợp thành báo cáo.
- **Dự báo hourly chỉ 24 giờ, daily chỉ 7 ngày.** Chưa có dự báo dài hơn hoặc khoảng tin cậy.

## Hướng phát triển

- **Dữ liệu:** bổ sung trạm quan trắc chính thức (ví dụ mạng quan trắc môi trường) để kiểm chứng và hiệu chỉnh dự báo; mở rộng sang nhiều thành phố hơn.
- **Mô hình:** so sánh SVR với các mô hình như Gradient Boosting, LightGBM hoặc mô hình chuỗi thời gian (Prophet, LSTM/Temporal Fusion Transformer); thêm khoảng tin cậy cho dự báo.
- **Đánh giá:** tổng hợp MAE/RMSE theo thành phố, theo mùa và theo horizon; tự động so sánh với baseline (persistence, trung bình lịch sử).
- **Vận hành:** chuyển huấn luyện sang job nền hoặc lịch cron riêng, lưu model vào object storage thay vì thư mục local; thêm monitoring và cảnh báo khi đồng bộ thất bại.
- **Bảo mật:** thêm xác thực người dùng và phân quyền cho endpoint huấn luyện; quản lý secret qua biến môi trường của nền tảng triển khai.
- **Người dùng:** lưu lịch sử dự báo để so sánh với thực tế; cho phép người dùng đăng ký nhận cảnh báo khi AQI vượt ngưỡng.
- **Kiểm thử:** đưa test frontend vào `npm test`, thêm CI chạy test backend và build frontend.
