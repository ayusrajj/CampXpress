#pragma once
#include <string>
#include <unordered_map>
#include <mutex>
#include <shared_mutex>
#include <vector>

class ConcurrencyManager {
private:
    // Global lock for protecting the map structure itself
    std::shared_mutex map_mutex;
    
    struct ItemLock {
        std::mutex mtx;
        int stock;
        
        ItemLock(int init_stock) : stock(init_stock) {}
        
        // Disable copying
        ItemLock(const ItemLock&) = delete;
        ItemLock& operator=(const ItemLock&) = delete;
    };
    
    // std::unique_ptr or raw pointers to avoid move/copy issues with std::mutex in maps
    std::unordered_map<std::string, std::unique_ptr<ItemLock>> inventory_locks;

public:
    ConcurrencyManager();
    ~ConcurrencyManager();

    // Initialize or update stock for an item
    void setStock(const std::string& item_id, int stock);

    // Get current stock for an item (thread-safe)
    int getStock(const std::string& item_id);

    // Atomic try-lock and check stock pipeline
    // Returns true if all items have sufficient stock and were decremented.
    // Reverts if any item fails validation.
    bool tryLockAndCheckStock(const std::vector<std::string>& item_ids, const std::vector<int>& quantities);
};
