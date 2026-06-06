# 🚀 CampXpress

CampXpress is a comprehensive, real-time campus delivery and store management platform built to streamline food and stationery ordering for university students. It bridges the gap between students, campus store vendors, and student delivery agents with a lightning-fast C++ API and a modern, glassmorphic React frontend.

## 📸 Platform Previews

### 🎓 Student Menu & Flash Deliveries
Students can browse menus from all campus canteens, juice centres, and stationery shops in real-time. Unavaliable items are automatically greyed out by the vendor's stock toggles.
![Student Menu](assets/student_menu.png)

### 🏪 Vendor Store Dashboard
Store managers have a dedicated dashboard to control their live incoming order pipeline, toggle their store online/offline, and instantly update stock availability using iOS-style toggle switches.
![Vendor Dashboard](assets/vendor_dashboard.png)

### 🚴‍♂️ Agent & Student Profiles
Every user has a dedicated profile to track their Order History. Delivery agents can also see their delivery mode (Walk/Cycle) and live status. Order history updates dynamically based on the state machine (Placed, Delivered, Cancelled).
<p align="center">
  <img src="assets/student_profile.png" width="48%" />
  <img src="assets/delivery_profile.png" width="48%" />
</p>

## 🌟 Key Features

### 🎓 For Students
- **Real-Time Ordering**: Browse menus from various campus stores.
- **Live Order Tracking**: A beautiful visual tracking pipeline from `Placed` -> `Preparing` -> `Dispatched` -> `Delivered`.
- **Order Cancellation**: Seamlessly cancel orders before they are dispatched with an instant database rollback.

### 🏪 For Store Vendors
- **Store Dashboard**: Receive and process orders in a real-time pipeline.
- **Inventory Management**: iOS-style toggle switches to mark items "In Stock" or "Out of Stock" instantly, preventing students from ordering unavailable items.
- **Store Status**: Quickly toggle the store's "Online" or "Offline" status to control the influx of incoming orders.

### 🚴‍♂️ For Delivery Agents
- **Active Job Board**: Claim available campus delivery jobs directly from the live feed.
- **Agent Dashboard**: Accept jobs, confirm pickups, and mark orders as delivered securely.

## 🛠 Tech Stack

- **Frontend**: React.js, Tailwind CSS, Vite
- **Backend**: C++17 (Crow Framework), Multi-threaded Asynchronous Request Handling
- **Database**: MySQL (Dockerized), `mysqlx` X DevAPI, Connection Pooling
- **Concurrency**: Fine-grained mutex locking for high-throughput thread-safe inventory and order state management

## 📦 Getting Started

### Prerequisites
- [Docker](https://docs.docker.com/get-docker/) & Docker Compose
- Node.js (v16+)
- C++ Compiler with C++17 support (GCC/Clang)
- CMake & Make

### 1. Database Setup
Start the containerized MySQL database:
```bash
docker-compose up -d
```
The database will automatically initialize using the schema provided in `db/schema.sql`.

### 2. Backend Setup
Build and run the high-performance C++ API:
```bash
cd backend
mkdir build && cd build
cmake ..
make -j4
./omnicampus
```
The backend server will start on `http://0.0.0.0:8081`.

### 3. Frontend Setup
Start the Vite development server:
```bash
cd frontend
npm install
npm run dev
```
Navigate to `http://localhost:5176` (or the port provided by Vite) to access the application.

## 🏗 Architecture & Engineering Details
- **Thread Safety**: The backend implements `ConcurrencyManager.h` using strict `std::mutex` and `std::lock_guard` to ensure atomic stock decrements and avoid race conditions during peak lunch/dinner hours.
- **Database Connection Pooling**: Utilizes a custom `DatabasePool.cpp` async worker thread pattern to offload slow database writes, ensuring near-zero latency for frontend polling requests.
- **State Machine Pattern**: Orders follow a strict, object-oriented state-machine flow (`PlacedState` -> `AcceptedState` -> `PreparingState` -> `PackedState` -> `DispatchedState` -> `DeliveredState` or `CancelledState`). This ensures orders cannot skip necessary delivery validations.

## 🎨 Design Aesthetics
The frontend uses custom-configured Tailwind CSS to deliver a premium, glassmorphic UI with micro-animations, vibrant color palettes, and iOS-style interaction patterns.

---

<p align="center">
  Made with ❤️ by <a href="https://www.linkedin.com/in/ayusrajj" target="_blank"><b>Ayush Raj, IIT Guwahati</b></a>
</p>
