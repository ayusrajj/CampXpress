#include "crow.h"
#include "ConcurrencyManager.h"
#include "DatabasePool.h"
#include "Store.h"
#include "OrderState.h"
#include <memory>
#include <unordered_map>
#include <vector>
#include <chrono>
#include <cstdlib>
#include <ctime>

// Simple in-memory user record (also persisted to MySQL)
struct UserRecord {
    std::string google_sub;
    std::string password_hash;
    std::string email;
    std::string name;
    std::string role;
    std::string hostel;
    std::string room_no;
    std::string phone;
    std::string full_address;
    std::string aadhaar;
    std::string delivery_mode;
    std::string store_type;
    bool is_online = false;
};

int main() {
    crow::SimpleApp app;
    
    // Global Components
    ConcurrencyManager inventory_manager;
    DatabasePool db_pool;
    
    // Apply schema fix for store_items (make (store_id, item_id) composite PK)
    db_pool.executeAsync("DROP TABLE IF EXISTS store_items;");
    db_pool.executeAsync(
        "CREATE TABLE IF NOT EXISTS store_items ("
        "item_id VARCHAR(50), "
        "store_id VARCHAR(50), "
        "name VARCHAR(100), "
        "price DECIMAL(10, 2), "
        "current_stock INT, "
        "PRIMARY KEY (store_id, item_id)"
        ");"
    );

    // Orders map
    std::unordered_map<std::string, std::shared_ptr<Order>> active_orders;
    std::mutex orders_mutex;
    int order_counter = 1;

    // User registry (in-memory + MySQL persistence)
    std::unordered_map<std::string, UserRecord> user_registry;
    std::mutex users_mutex;

    // Helper to escape single quotes for SQL
    auto escape_sql = [](const std::string& s) -> std::string {
        std::string result;
        for (char c : s) {
            if (c == '\'') result += "''";
            else result += c;
        }
        return result;
    };

    // Helper: build store_id from hostel + store_type
    auto make_store_id = [](const std::string& hostel, const std::string& store_type) -> std::string {
        return hostel + "_" + store_type;
    };

    // Check if user profile already exists
    CROW_ROUTE(app, "/api/user/check").methods(crow::HTTPMethod::GET)
    ([&users_mutex, &user_registry, &db_pool, &escape_sql](const crow::request& req){
        auto email = req.url_params.get("email");
        auto google_sub = req.url_params.get("google_sub");
        if (!email && !google_sub) {
            return crow::response(400, "Missing email or google_sub parameter");
        }

        std::string query = "SELECT google_sub, password_hash, email, name, role, hostel, room_no, phone, full_address, aadhaar, delivery_mode, store_type, is_online FROM users WHERE ";
        if (email) {
            query += "email = '" + escape_sql(std::string(email)) + "'";
        } else if (google_sub && std::string(google_sub) != "null" && std::string(google_sub) != "") {
            query += "google_sub = '" + escape_sql(std::string(google_sub)) + "'";
        } else {
            return crow::response(400, "Invalid parameters");
        }
        query += " LIMIT 1;";

        auto rows = db_pool.executeSelect(query);

        if (rows.empty()) {
            return crow::response(404, "User not found");
        }

        auto row = rows[0];

        UserRecord u;
        u.google_sub = row[0].isNull() ? "" : std::string(row[0].get<std::string>());
        u.password_hash = row[1].isNull() ? "" : std::string(row[1].get<std::string>());
        u.email = row[2].isNull() ? "" : std::string(row[2].get<std::string>());
        u.name = row[3].isNull() ? "" : std::string(row[3].get<std::string>());
        u.role = row[4].isNull() ? "" : std::string(row[4].get<std::string>());
        u.hostel = row[5].isNull() ? "" : std::string(row[5].get<std::string>());
        u.room_no = row[6].isNull() ? "" : std::string(row[6].get<std::string>());
        u.phone = row[7].isNull() ? "" : std::string(row[7].get<std::string>());
        u.full_address = row[8].isNull() ? "" : std::string(row[8].get<std::string>());
        u.aadhaar = row[9].isNull() ? "" : std::string(row[9].get<std::string>());
        u.delivery_mode = row[10].isNull() ? "" : std::string(row[10].get<std::string>());
        u.store_type = row[11].isNull() ? "" : std::string(row[11].get<std::string>());
        u.is_online = row[12].isNull() ? false : (row[12].get<int>() != 0);

        {
            std::lock_guard<std::mutex> lock(users_mutex);
            if (!u.email.empty()) {
                user_registry[u.email] = u;
            }
        }

        crow::json::wvalue res;
        res["google_sub"] = u.google_sub;
        res["email"] = u.email;
        res["name"] = u.name;
        res["role"] = u.role;
        res["hostel"] = u.hostel;
        res["room_no"] = u.room_no;
        res["phone"] = u.phone;
        res["full_address"] = u.full_address;
        res["aadhaar"] = u.aadhaar;
        res["delivery_mode"] = u.delivery_mode;
        res["store_type"] = u.store_type;
        res["is_online"] = u.is_online;
        return crow::response(res);
    });

    // Register new user profile
    CROW_ROUTE(app, "/api/user/register").methods(crow::HTTPMethod::POST)
    ([&users_mutex, &user_registry, &db_pool, &escape_sql](const crow::request& req){
        auto x = crow::json::load(req.body);
        if (!x) return crow::response(400, "Invalid JSON");

        UserRecord u;
        u.google_sub = x.has("google_sub") && x["google_sub"].t() == crow::json::type::String ? std::string(x["google_sub"].s()) : "";
        std::string raw_password = x.has("password") && x["password"].t() == crow::json::type::String ? std::string(x["password"].s()) : "";
        u.password_hash = raw_password.empty() ? "" : std::to_string(std::hash<std::string>{}(raw_password));
        u.email = x.has("email") ? std::string(x["email"].s()) : "";
        u.name = x.has("name") ? std::string(x["name"].s()) : "";
        u.role = x.has("role") ? std::string(x["role"].s()) : "";
        u.hostel = x.has("hostel") && x["hostel"].t() == crow::json::type::String ? std::string(x["hostel"].s()) : "";
        u.room_no = x.has("room_no") && x["room_no"].t() == crow::json::type::String ? std::string(x["room_no"].s()) : "";
        u.phone = x.has("phone") && x["phone"].t() == crow::json::type::String ? std::string(x["phone"].s()) : "";
        u.full_address = x.has("full_address") && x["full_address"].t() == crow::json::type::String ? std::string(x["full_address"].s()) : "";
        u.aadhaar = x.has("aadhaar") && x["aadhaar"].t() == crow::json::type::String ? std::string(x["aadhaar"].s()) : "";
        u.delivery_mode = x.has("delivery_mode") && x["delivery_mode"].t() == crow::json::type::String ? std::string(x["delivery_mode"].s()) : "";
        u.store_type = x.has("store_type") && x["store_type"].t() == crow::json::type::String ? std::string(x["store_type"].s()) : "";
        u.is_online = false; // New users start offline

        if (u.email.empty() || u.role.empty() || (u.google_sub.empty() && raw_password.empty())) {
            return crow::response(400, "Missing required fields: email, role, and either google_sub or password");
        }

        // Save to in-memory registry
        {
            std::lock_guard<std::mutex> lock(users_mutex);
            user_registry[u.email] = u;
        }

        // Persist to MySQL asynchronously
        std::string query = "INSERT INTO users (google_sub, password_hash, email, name, role, hostel, room_no, phone, full_address, aadhaar, delivery_mode, store_type, is_online) VALUES (" +
            (u.google_sub.empty() ? "NULL" : "'" + escape_sql(u.google_sub) + "'") + ", " +
            (u.password_hash.empty() ? "NULL" : "'" + escape_sql(u.password_hash) + "'") + ", '" +
            escape_sql(u.email) + "', '" +
            escape_sql(u.name) + "', '" +
            escape_sql(u.role) + "', " +
            (u.hostel.empty() ? "NULL" : "'" + escape_sql(u.hostel) + "'") + ", " +
            (u.room_no.empty() ? "NULL" : "'" + escape_sql(u.room_no) + "'") + ", " +
            (u.phone.empty() ? "NULL" : "'" + escape_sql(u.phone) + "'") + ", " +
            (u.full_address.empty() ? "NULL" : "'" + escape_sql(u.full_address) + "'") + ", " +
            (u.aadhaar.empty() ? "NULL" : "'" + escape_sql(u.aadhaar) + "'") + ", " +
            (u.delivery_mode.empty() ? "NULL" : "'" + escape_sql(u.delivery_mode) + "'") + ", " +
            (u.store_type.empty() ? "NULL" : "'" + escape_sql(u.store_type) + "'") + ", " +
            "FALSE" +
            ") ON DUPLICATE KEY UPDATE name = VALUES(name), password_hash = IFNULL(VALUES(password_hash), password_hash), " +
            "role = VALUES(role), hostel = VALUES(hostel), room_no = VALUES(room_no), phone = VALUES(phone), " +
            "full_address = VALUES(full_address), aadhaar = VALUES(aadhaar), delivery_mode = VALUES(delivery_mode), " +
            "store_type = VALUES(store_type);";
        db_pool.executeAsync(query);

        std::cout << "[USER] Registered: " << u.email << " as " << u.role << std::endl;

        crow::json::wvalue res;
        res["status"] = "registered";
        res["email"] = u.email;
        return crow::response(201, res);
    });

    // Login for email/password users
    CROW_ROUTE(app, "/api/user/login_email").methods(crow::HTTPMethod::POST)
    ([&users_mutex, &user_registry, &db_pool, &escape_sql](const crow::request& req){
        auto x = crow::json::load(req.body);
        if (!x || !x.has("email") || !x.has("password")) return crow::response(400, "Invalid JSON or missing fields");

        std::string email = x["email"].s();
        std::string raw_password = x["password"].s();
        std::string hashed_password = std::to_string(std::hash<std::string>{}(raw_password));

        std::string query = "SELECT google_sub, password_hash, email, name, role, hostel, room_no, phone, full_address, aadhaar, delivery_mode, store_type, is_online FROM users WHERE email = '" + escape_sql(email) + "';";
        auto rows = db_pool.executeSelect(query);

        if (rows.empty()) {
            return crow::response(404, "User not found. Please register.");
        }

        auto row = rows[0];
        std::string db_hash = row[1].isNull() ? "" : std::string(row[1].get<std::string>());
        
        if (db_hash != hashed_password) {
            return crow::response(401, "Invalid password.");
        }

        UserRecord u;
        u.google_sub = row[0].isNull() ? "" : std::string(row[0].get<std::string>());
        u.password_hash = db_hash;
        u.email = row[2].isNull() ? "" : std::string(row[2].get<std::string>());
        u.name = row[3].isNull() ? "" : std::string(row[3].get<std::string>());
        u.role = row[4].isNull() ? "" : std::string(row[4].get<std::string>());
        u.hostel = row[5].isNull() ? "" : std::string(row[5].get<std::string>());
        u.room_no = row[6].isNull() ? "" : std::string(row[6].get<std::string>());
        u.phone = row[7].isNull() ? "" : std::string(row[7].get<std::string>());
        u.full_address = row[8].isNull() ? "" : std::string(row[8].get<std::string>());
        u.aadhaar = row[9].isNull() ? "" : std::string(row[9].get<std::string>());
        u.delivery_mode = row[10].isNull() ? "" : std::string(row[10].get<std::string>());
        u.store_type = row[11].isNull() ? "" : std::string(row[11].get<std::string>());
        u.is_online = row[12].isNull() ? false : (row[12].get<int>() != 0);

        {
            std::lock_guard<std::mutex> lock(users_mutex);
            user_registry[email] = u;
        }

        crow::json::wvalue res;
        res["google_sub"] = u.google_sub;
        res["email"] = u.email;
        res["name"] = u.name;
        res["role"] = u.role;
        res["hostel"] = u.hostel;
        res["room_no"] = u.room_no;
        res["phone"] = u.phone;
        res["full_address"] = u.full_address;
        res["aadhaar"] = u.aadhaar;
        res["delivery_mode"] = u.delivery_mode;
        res["store_type"] = u.store_type;
        res["is_online"] = u.is_online;
        return crow::response(res);
    });

    // Toggle online/offline status for Vendor or Delivery Agent
    CROW_ROUTE(app, "/api/user/toggle_online").methods(crow::HTTPMethod::POST)
    ([&users_mutex, &user_registry, &db_pool, &escape_sql](const crow::request& req){
        auto x = crow::json::load(req.body);
        if (!x || !x.has("email")) return crow::response(400, "Missing email");

        std::string email = x["email"].s();
        bool is_online = x.has("is_online") && x["is_online"].b();

        // Update in-memory
        {
            std::lock_guard<std::mutex> lock(users_mutex);
            if (user_registry.find(email) != user_registry.end()) {
                user_registry[email].is_online = is_online;
            }
        }

        // Update in MySQL
        std::string query = "UPDATE users SET is_online = " + std::string(is_online ? "TRUE" : "FALSE") + 
                           " WHERE email = '" + escape_sql(email) + "';";
        db_pool.executeAsync(query);

        std::cout << "[STATUS] " << email << " is now " << (is_online ? "ONLINE" : "OFFLINE") << std::endl;

        crow::json::wvalue res;
        res["status"] = "ok";
        res["is_online"] = is_online;
        return crow::response(res);
    });

    // Get store status for all hostels x store_types
    // Returns which combinations have registered vendors and their online status
    CROW_ROUTE(app, "/api/store_status").methods(crow::HTTPMethod::GET)
    ([&db_pool](const crow::request& req){
        // Query all registered vendors with their hostel, store_type, is_online
        std::string query = "SELECT hostel, store_type, is_online, name, email FROM users WHERE role = 'VENDOR' AND hostel IS NOT NULL AND store_type IS NOT NULL;";
        auto rows = db_pool.executeSelect(query);

        std::vector<crow::json::wvalue> res_list;
        for (auto& row : rows) {
            crow::json::wvalue o;
            o["hostel"] = row[0].isNull() ? "" : std::string(row[0].get<std::string>());
            o["store_type"] = row[1].isNull() ? "" : std::string(row[1].get<std::string>());
            o["is_online"] = row[2].isNull() ? false : (row[2].get<int>() != 0);
            o["vendor_name"] = row[3].isNull() ? "" : std::string(row[3].get<std::string>());
            o["vendor_email"] = row[4].isNull() ? "" : std::string(row[4].get<std::string>());
            std::string hostel = row[0].isNull() ? "" : std::string(row[0].get<std::string>());
            std::string stype = row[1].isNull() ? "" : std::string(row[1].get<std::string>());
            o["store_id"] = hostel + "_" + stype;
            res_list.push_back(std::move(o));
        }

        return crow::response(crow::json::wvalue(res_list));
    });

    // Get online delivery agents
    CROW_ROUTE(app, "/api/delivery_agents/online").methods(crow::HTTPMethod::GET)
    ([&db_pool](const crow::request& req){
        std::string query = "SELECT name, email, delivery_mode, phone FROM users WHERE role = 'DELIVERY_AGENT' AND is_online = TRUE;";
        auto rows = db_pool.executeSelect(query);

        std::vector<crow::json::wvalue> res_list;
        for (auto& row : rows) {
            crow::json::wvalue o;
            o["name"] = row[0].isNull() ? "" : std::string(row[0].get<std::string>());
            o["email"] = row[1].isNull() ? "" : std::string(row[1].get<std::string>());
            o["delivery_mode"] = row[2].isNull() ? "" : std::string(row[2].get<std::string>());
            o["phone"] = row[3].isNull() ? "" : std::string(row[3].get<std::string>());
            res_list.push_back(std::move(o));
        }

        return crow::response(crow::json::wvalue(res_list));
    });

    // Fetch ALL item inventory status for a specific store
    CROW_ROUTE(app, "/api/inventory/store/<string>")
    ([&db_pool](const std::string& store_id){
        std::string query = "SELECT item_id, current_stock FROM store_items WHERE store_id = '" + store_id + "';";
        auto rows = db_pool.executeSelect(query);
        
        crow::json::wvalue res;
        for (auto& row : rows) {
            std::string item_id = row[0].get<std::string>();
            int stock = row[1].get<int>();
            res[item_id] = stock;
        }
        return crow::response(res);
    });

    // Update stock status for a specific store item
    CROW_ROUTE(app, "/api/inventory/store/<string>").methods(crow::HTTPMethod::POST)
    ([&inventory_manager, &db_pool](const crow::request& req, const std::string& store_id){
        auto x = crow::json::load(req.body);
        if (!x || !x.has("item_id") || !x.has("in_stock")) return crow::response(400, "Invalid JSON");
        
        std::string item_id = x["item_id"].s();
        bool in_stock = x["in_stock"].b();
        int stock_level = in_stock ? 1000 : 0; // 1000 means plenty in stock
        
        // Update memory lock
        inventory_manager.setStock(store_id + "_" + item_id, stock_level);
        
        // Persist to MySQL
        std::string query = "INSERT INTO store_items (store_id, item_id, current_stock) VALUES ('" + 
                            store_id + "', '" + item_id + "', " + std::to_string(stock_level) + ") " +
                            "ON DUPLICATE KEY UPDATE current_stock = " + std::to_string(stock_level) + ";";
        db_pool.executeAsync(query);
        
        return crow::response(200);
    });

    // Place customer order and reserve stock
    CROW_ROUTE(app, "/api/order").methods(crow::HTTPMethod::POST)
    ([&inventory_manager, &db_pool, &orders_mutex, &active_orders, &order_counter, &escape_sql](const crow::request& req){
        auto x = crow::json::load(req.body);
        if (!x) return crow::response(400, "Invalid JSON");

        std::string student_id = x["student_id"].s();
        std::string store_id = x["store_id"].s();
        std::string delivery_location = x.has("delivery_location") ? std::string(x["delivery_location"].s()) : "";
        
        std::vector<std::string> item_ids; // Original item ids
        std::vector<std::string> concurrency_item_ids; // Composite keys
        std::vector<int> quantities;
        std::string items_desc;

        for (const auto& item : x["items"]) {
            std::string item_id = item.has("item_id") ? std::string(item["item_id"].s()) : (item.has("id") ? std::string(item["id"].s()) : "");
            int quantity = item["quantity"].i();
            item_ids.push_back(item_id);
            concurrency_item_ids.push_back(store_id + "_" + item_id);
            quantities.push_back(quantity);
            if (!items_desc.empty()) items_desc += ", ";
            items_desc += std::to_string(quantity) + "x " + item_id;
        }

        bool success = inventory_manager.tryLockAndCheckStock(concurrency_item_ids, quantities);
        if (!success) {
            return crow::response(422, "Insufficient stock or item not found");
        }

        std::string order_id;
        {
            std::lock_guard<std::mutex> lock(orders_mutex);
            auto now = std::chrono::system_clock::now();
            auto ms = std::chrono::duration_cast<std::chrono::milliseconds>(now.time_since_epoch()).count();
            std::string random_chars = "";
            const char charset[] = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
            for (int i = 0; i < 4; ++i) random_chars += charset[rand() % (sizeof(charset) - 1)];
            order_id = "ORD-" + std::to_string(ms % 10000) + random_chars;
            auto new_order = std::make_shared<Order>(
                order_id, 
                std::make_shared<PlacedState>(),
                student_id,
                store_id,
                delivery_location,
                items_desc
            );
            active_orders[order_id] = new_order;
        }

        std::string query = "INSERT INTO orders (order_id, student_id, store_id, delivery_location, current_state) VALUES ('" + 
                            escape_sql(order_id) + "', '" + escape_sql(student_id) + "', '" + escape_sql(store_id) + "', '" + escape_sql(delivery_location) + "', 'PLACED');";
        db_pool.executeAsync(query);

        for (size_t i = 0; i < item_ids.size(); ++i) {
            std::string update_query = "UPDATE store_items SET current_stock = current_stock - " + 
                                       std::to_string(quantities[i]) + " WHERE store_id = '" + store_id + "' AND item_id = '" + item_ids[i] + "';";
            db_pool.executeAsync(update_query);
        }

        crow::json::wvalue res;
        res["order_id"] = order_id;
        res["status"] = "PLACED";
        return crow::response(201, res);
    });

    // Store Manager Accept
    CROW_ROUTE(app, "/api/order/<string>/store_accept").methods(crow::HTTPMethod::POST)
    ([&orders_mutex, &active_orders, &db_pool](const std::string& order_id){
        std::lock_guard<std::mutex> lock(orders_mutex);
        if (active_orders.find(order_id) == active_orders.end()) return crow::response(404);
        auto order = active_orders[order_id];
        order->setStoreAccepted(true);
        std::string query = "UPDATE orders SET store_accepted = TRUE WHERE order_id = '" + order_id + "';";
        db_pool.executeAsync(query);
        if (order->isAgentAccepted() && order->getStateString() == "PLACED") {
            order->advanceState();
            db_pool.executeAsync("UPDATE orders SET current_state = '" + order->getStateString() + "' WHERE order_id = '" + order_id + "';");
        }
        return crow::response(200);
    });

    // Agent Accept (Claim)
    CROW_ROUTE(app, "/api/order/<string>/agent_accept").methods(crow::HTTPMethod::POST)
    ([&orders_mutex, &active_orders, &db_pool](const crow::request& req, const std::string& order_id){
        auto x = crow::json::load(req.body);
        if (!x || !x.has("delivery_agent_id")) return crow::response(400);
        std::string agent_id = x["delivery_agent_id"].s();

        std::lock_guard<std::mutex> lock(orders_mutex);
        if (active_orders.find(order_id) == active_orders.end()) return crow::response(404);
        auto order = active_orders[order_id];
        order->setDeliveryAgentId(agent_id);
        order->setAgentAccepted(true);
        std::string query = "UPDATE orders SET delivery_agent_id = '" + agent_id + "', agent_accepted = TRUE WHERE order_id = '" + order_id + "';";
        db_pool.executeAsync(query);
        if (order->isStoreAccepted() && order->getStateString() == "PLACED") {
            order->advanceState();
            db_pool.executeAsync("UPDATE orders SET current_state = '" + order->getStateString() + "' WHERE order_id = '" + order_id + "';");
        }
        return crow::response(200);
    });

    // Prepare
    CROW_ROUTE(app, "/api/order/<string>/prepare").methods(crow::HTTPMethod::POST)
    ([&orders_mutex, &active_orders, &db_pool](const std::string& order_id){
        std::lock_guard<std::mutex> lock(orders_mutex);
        if (active_orders.find(order_id) == active_orders.end()) return crow::response(404);
        auto order = active_orders[order_id];
        if(order->getStateString() == "ACCEPTED") order->advanceState();
        db_pool.executeAsync("UPDATE orders SET current_state = '" + order->getStateString() + "' WHERE order_id = '" + order_id + "';");
        return crow::response(200);
    });

    // Pack
    CROW_ROUTE(app, "/api/order/<string>/pack").methods(crow::HTTPMethod::POST)
    ([&orders_mutex, &active_orders, &db_pool](const std::string& order_id){
        std::lock_guard<std::mutex> lock(orders_mutex);
        if (active_orders.find(order_id) == active_orders.end()) return crow::response(404);
        auto order = active_orders[order_id];
        if(order->getStateString() == "PREPARING") order->advanceState();
        db_pool.executeAsync("UPDATE orders SET current_state = '" + order->getStateString() + "' WHERE order_id = '" + order_id + "';");
        return crow::response(200);
    });

    // Store Dispatch
    CROW_ROUTE(app, "/api/order/<string>/store_dispatch").methods(crow::HTTPMethod::POST)
    ([&orders_mutex, &active_orders, &db_pool](const std::string& order_id){
        std::lock_guard<std::mutex> lock(orders_mutex);
        if (active_orders.find(order_id) == active_orders.end()) return crow::response(404);
        auto order = active_orders[order_id];
        order->setStoreDispatched(true);
        db_pool.executeAsync("UPDATE orders SET store_dispatched = TRUE WHERE order_id = '" + order_id + "';");
        if (order->isAgentPickedUp() && order->getStateString() == "PACKED") {
            order->advanceState();
            db_pool.executeAsync("UPDATE orders SET current_state = '" + order->getStateString() + "' WHERE order_id = '" + order_id + "';");
        }
        return crow::response(200);
    });

    // Agent Pickup
    CROW_ROUTE(app, "/api/order/<string>/agent_pickup").methods(crow::HTTPMethod::POST)
    ([&orders_mutex, &active_orders, &db_pool](const std::string& order_id){
        std::lock_guard<std::mutex> lock(orders_mutex);
        if (active_orders.find(order_id) == active_orders.end()) return crow::response(404);
        auto order = active_orders[order_id];
        order->setAgentPickedUp(true);
        db_pool.executeAsync("UPDATE orders SET agent_picked_up = TRUE WHERE order_id = '" + order_id + "';");
        if (order->isStoreDispatched() && order->getStateString() == "PACKED") {
            order->advanceState();
            db_pool.executeAsync("UPDATE orders SET current_state = '" + order->getStateString() + "' WHERE order_id = '" + order_id + "';");
        }
        return crow::response(200);
    });

    // Deliver
    CROW_ROUTE(app, "/api/order/<string>/deliver").methods(crow::HTTPMethod::POST)
    ([&orders_mutex, &active_orders, &db_pool](const std::string& order_id){
        std::lock_guard<std::mutex> lock(orders_mutex);
        if (active_orders.find(order_id) == active_orders.end()) return crow::response(404);
        auto order = active_orders[order_id];
        if(order->getStateString() == "DISPATCHED") order->advanceState();
        db_pool.executeAsync("UPDATE orders SET current_state = '" + order->getStateString() + "' WHERE order_id = '" + order_id + "';");
        return crow::response(200);
    });

    // Fetch all active orders
    CROW_ROUTE(app, "/api/orders").methods(crow::HTTPMethod::GET)
    ([&orders_mutex, &active_orders](){
        std::lock_guard<std::mutex> lock(orders_mutex);
        std::vector<crow::json::wvalue> res_list;
        for (const auto& pair : active_orders) {
            crow::json::wvalue o;
            o["order_id"] = pair.second->getId();
            o["student_id"] = pair.second->getStudentId();
            o["store_id"] = pair.second->getStoreId();
            o["delivery_location"] = pair.second->getDeliveryLocation();
            o["items_desc"] = pair.second->getItemsDesc();
            o["status"] = pair.second->getStateString();
            o["delivery_agent_id"] = pair.second->getDeliveryAgentId();
            o["store_accepted"] = pair.second->isStoreAccepted();
            o["agent_accepted"] = pair.second->isAgentAccepted();
            o["store_dispatched"] = pair.second->isStoreDispatched();
            o["agent_picked_up"] = pair.second->isAgentPickedUp();
            res_list.push_back(std::move(o));
        }
        return crow::response(crow::json::wvalue(res_list));
    });

    // Query live state of a placed order
    CROW_ROUTE(app, "/api/order/<string>").methods(crow::HTTPMethod::GET)
    ([&orders_mutex, &active_orders](const std::string& order_id){
        std::lock_guard<std::mutex> lock(orders_mutex);
        if (active_orders.find(order_id) == active_orders.end()) {
            return crow::response(404, "Order not found");
        }
        auto order = active_orders[order_id];
        crow::json::wvalue res;
        res["order_id"] = order_id;
        res["status"] = order->getStateString();
        return crow::response(res);
    });

    // Query order history directly from MySQL
    CROW_ROUTE(app, "/api/history").methods(crow::HTTPMethod::GET)
    ([&db_pool, &escape_sql](const crow::request& req){
        std::string user_id = req.url_params.get("user_id") ? req.url_params.get("user_id") : "";
        std::string role = req.url_params.get("role") ? req.url_params.get("role") : "";

        if (user_id.empty() || role.empty()) {
            return crow::response(400, "user_id and role are required");
        }

        std::string query = "SELECT order_id, student_id, store_id, delivery_location, current_state, UNIX_TIMESTAMP(created_at) * 1000 FROM orders WHERE ";
        if (role == "STUDENT") {
            query += "student_id = '" + escape_sql(user_id) + "'";
        } else if (role == "VENDOR") {
            query += "store_id = '" + escape_sql(user_id) + "'";
        } else if (role == "DELIVERY_AGENT") {
            query += "delivery_agent_id = '" + escape_sql(user_id) + "'";
        } else {
            return crow::response(400, "Invalid role");
        }
        query += " ORDER BY created_at DESC;";

        std::vector<mysqlx::Row> rows = db_pool.executeSelect(query);
        std::vector<crow::json::wvalue> res_list;

        for (auto& row : rows) {
            crow::json::wvalue o;
            o["order_id"] = row[0].isNull() ? "" : std::string(row[0].get<std::string>());
            o["student_id"] = row[1].isNull() ? "" : std::string(row[1].get<std::string>());
            o["store_id"] = row[2].isNull() ? "" : std::string(row[2].get<std::string>());
            o["delivery_location"] = row[3].isNull() ? "" : std::string(row[3].get<std::string>());
            o["status"] = row[4].isNull() ? "" : std::string(row[4].get<std::string>());
            o["created_at"] = row[5].isNull() ? 0 : row[5].get<uint64_t>();
            res_list.push_back(std::move(o));
        }

        return crow::response(crow::json::wvalue(res_list));
    });

    app.port(8081).multithreaded().run();
    return 0;
}
