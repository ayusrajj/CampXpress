#pragma once
#include <string>
#include <vector>

enum class StoreType { CANTEEN, JUICE_CENTRE, STATIONERY };

class Store {
protected:
    std::string store_id;
    std::string hostel_name;
    StoreType type;
public:
    Store(std::string id, std::string hostel, StoreType t) 
        : store_id(id), hostel_name(hostel), type(t) {}
        
    virtual int estimatePreparationTime(const std::vector<std::string>& item_ids) = 0;
    virtual ~Store() = default;
    
    std::string getId() const { return store_id; }
    std::string getHostel() const { return hostel_name; }
    StoreType getType() const { return type; }
};

class CanteenStore : public Store {
public:
    CanteenStore(std::string id, std::string hostel) : Store(id, hostel, StoreType::CANTEEN) {}
    int estimatePreparationTime(const std::vector<std::string>& item_ids) override {
        // Canteen handles dynamic preparation equations
        return 15 + item_ids.size() * 5; // e.g., 15 mins base + 5 mins per item
    }
};

class JuiceCentreStore : public Store {
public:
    JuiceCentreStore(std::string id, std::string hostel) : Store(id, hostel, StoreType::JUICE_CENTRE) {}
    int estimatePreparationTime(const std::vector<std::string>& item_ids) override {
        return 5 + item_ids.size() * 2;
    }
};

class StationeryStore : public Store {
public:
    StationeryStore(std::string id, std::string hostel) : Store(id, hostel, StoreType::STATIONERY) {}
    int estimatePreparationTime(const std::vector<std::string>& item_ids) override {
        // Stationery handles absolute stock constraints, prep time is negligible
        return 2; 
    }
};
