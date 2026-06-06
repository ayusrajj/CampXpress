CREATE TABLE IF NOT EXISTS users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    google_sub VARCHAR(255) UNIQUE,
    password_hash VARCHAR(255),
    email VARCHAR(150) NOT NULL UNIQUE,
    name VARCHAR(100) NOT NULL,
    role ENUM('STUDENT', 'VENDOR', 'DELIVERY_AGENT') NOT NULL,
    
    -- Student fields
    hostel VARCHAR(50),
    room_no VARCHAR(20),
    
    -- Delivery Agent fields
    phone VARCHAR(20),
    full_address VARCHAR(300),
    aadhaar VARCHAR(20),
    delivery_mode ENUM('WALK', 'CYCLE', 'BIKE'),
    
    -- Store Manager fields
    store_type ENUM('CANTEEN', 'JUICE_CENTRE', 'STATIONERY'),
    
    -- Online/Offline status (for Vendor and Delivery Agent)
    is_online BOOLEAN DEFAULT FALSE,
    
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS stores (
    store_id VARCHAR(50) PRIMARY KEY,
    name VARCHAR(100),
    store_type ENUM('CANTEEN', 'JUICE_CENTRE', 'STATIONERY') NOT NULL
);

CREATE TABLE IF NOT EXISTS store_items (
    item_id VARCHAR(50),
    store_id VARCHAR(50),
    name VARCHAR(100),
    price DECIMAL(10, 2),
    current_stock INT,
    PRIMARY KEY (store_id, item_id),
    FOREIGN KEY (store_id) REFERENCES stores(store_id)
);

CREATE TABLE IF NOT EXISTS orders (
    order_id VARCHAR(50) PRIMARY KEY,
    student_id VARCHAR(255),
    store_id VARCHAR(50),
    delivery_agent_id VARCHAR(255),
    delivery_location VARCHAR(150),
    current_state ENUM('PLACED', 'ACCEPTED', 'PREPARING', 'PACKED', 'DISPATCHED', 'DELIVERED') DEFAULT 'PLACED',
    store_accepted BOOLEAN DEFAULT FALSE,
    agent_accepted BOOLEAN DEFAULT FALSE,
    store_dispatched BOOLEAN DEFAULT FALSE,
    agent_picked_up BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
