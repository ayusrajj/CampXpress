#include "ConcurrencyManager.h"
#include <iostream>
#include <algorithm>

ConcurrencyManager::ConcurrencyManager() {}

ConcurrencyManager::~ConcurrencyManager() {}

void ConcurrencyManager::setStock(const std::string& item_id, int stock) {
    std::unique_lock<std::shared_mutex> global_lock(map_mutex);
    if (inventory_locks.find(item_id) == inventory_locks.end()) {
        inventory_locks[item_id] = std::make_unique<ItemLock>(stock);
    } else {
        std::lock_guard<std::mutex> item_lock(inventory_locks[item_id]->mtx);
        inventory_locks[item_id]->stock = stock;
    }
}

int ConcurrencyManager::getStock(const std::string& item_id) {
    std::shared_lock<std::shared_mutex> global_lock(map_mutex);
    auto it = inventory_locks.find(item_id);
    if (it != inventory_locks.end()) {
        std::lock_guard<std::mutex> item_lock(it->second->mtx);
        return it->second->stock;
    }
    return -1; // Item not found
}

bool ConcurrencyManager::tryLockAndCheckStock(const std::vector<std::string>& item_ids, const std::vector<int>& quantities) {
    if (item_ids.size() != quantities.size()) return false;
    if (item_ids.empty()) return true;

    // Need to lock in a consistent order to prevent deadlocks.
    // E.g., sort by item_id lexicographically.
    std::vector<std::pair<std::string, int>> requested_items;
    for (size_t i = 0; i < item_ids.size(); ++i) {
        requested_items.push_back({item_ids[i], quantities[i]});
    }
    std::sort(requested_items.begin(), requested_items.end(), 
              [](const std::pair<std::string, int>& a, const std::pair<std::string, int>& b) {
                  return a.first < b.first;
              });

    std::shared_lock<std::shared_mutex> global_lock(map_mutex);
    
    // Attempt to lock all requested items
    std::vector<std::unique_lock<std::mutex>> locks;
    for (const auto& item : requested_items) {
        auto it = inventory_locks.find(item.first);
        if (it == inventory_locks.end()) {
            return false; // Item not found
        }
        locks.emplace_back(it->second->mtx);
    }

    // Now check if all have sufficient stock
    for (size_t i = 0; i < requested_items.size(); ++i) {
        auto it = inventory_locks.find(requested_items[i].first);
        if (it->second->stock < requested_items[i].second) {
            // Locks will be automatically released when going out of scope
            return false;
        }
    }

    // All sufficient, decrement
    for (size_t i = 0; i < requested_items.size(); ++i) {
        auto it = inventory_locks.find(requested_items[i].first);
        it->second->stock -= requested_items[i].second;
    }

    return true;
}
