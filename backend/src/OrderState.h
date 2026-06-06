#pragma once
#include <string>
#include <memory>
#include <iostream>

class Order;

// State Interface
class OrderState {
public:
    virtual ~OrderState() = default;
    virtual void nextState(Order* order) = 0;
    virtual std::string toString() const = 0;
};

// Order Context
class Order {
private:
    std::shared_ptr<OrderState> state;
    std::string order_id;
    std::string student_id;
    std::string store_id;
    std::string delivery_location;
    std::string items_desc;
    std::string delivery_agent_id;
    bool store_accepted;
    bool agent_accepted;
    bool store_dispatched;
    bool agent_picked_up;

public:
    Order(std::string id, std::shared_ptr<OrderState> initialState, 
          std::string stud_id, std::string st_id, std::string loc, std::string items)
        : order_id(id), state(initialState), student_id(stud_id), 
          store_id(st_id), delivery_location(loc), items_desc(items), delivery_agent_id(""),
          store_accepted(false), agent_accepted(false), store_dispatched(false), agent_picked_up(false) {}
    
    void setState(std::shared_ptr<OrderState> newState) {
        state = newState;
    }
    
    void advanceState() {
        if(state) state->nextState(this);
    }
    
    std::string getStateString() const {
        return state ? state->toString() : "UNKNOWN";
    }

    std::string getId() const { return order_id; }
    std::string getStudentId() const { return student_id; }
    std::string getStoreId() const { return store_id; }
    std::string getDeliveryLocation() const { return delivery_location; }
    std::string getItemsDesc() const { return items_desc; }
    
    std::string getDeliveryAgentId() const { return delivery_agent_id; }
    void setDeliveryAgentId(const std::string& agent_id) { delivery_agent_id = agent_id; }

    bool isStoreAccepted() const { return store_accepted; }
    bool isAgentAccepted() const { return agent_accepted; }
    bool isStoreDispatched() const { return store_dispatched; }
    bool isAgentPickedUp() const { return agent_picked_up; }

    void setStoreAccepted(bool v) { store_accepted = v; }
    void setAgentAccepted(bool v) { agent_accepted = v; }
    void setStoreDispatched(bool v) { store_dispatched = v; }
    void setAgentPickedUp(bool v) { agent_picked_up = v; }
};

// Concrete States
class PlacedState : public OrderState {
public:
    void nextState(Order* order) override;
    std::string toString() const override { return "PLACED"; }
};

class AcceptedState : public OrderState {
public:
    void nextState(Order* order) override;
    std::string toString() const override { return "ACCEPTED"; }
};

class PreparingState : public OrderState {
public:
    void nextState(Order* order) override;
    std::string toString() const override { return "PREPARING"; }
};

class PackedState : public OrderState {
public:
    void nextState(Order* order) override;
    std::string toString() const override { return "PACKED"; }
};

class DispatchedState : public OrderState {
public:
    void nextState(Order* order) override;
    std::string toString() const override { return "DISPATCHED"; }
};

class DeliveredState : public OrderState {
public:
    void nextState(Order* order) override {
        // Terminal state, cannot advance further
    }
    std::string toString() const override { return "DELIVERED"; }
};

// Inline implementations to prevent duplicate symbols
inline void PlacedState::nextState(Order* order) {
    order->setState(std::make_shared<AcceptedState>());
}

inline void AcceptedState::nextState(Order* order) {
    order->setState(std::make_shared<PreparingState>());
}

inline void PreparingState::nextState(Order* order) {
    order->setState(std::make_shared<PackedState>());
}

inline void PackedState::nextState(Order* order) {
    order->setState(std::make_shared<DispatchedState>());
}

inline void DispatchedState::nextState(Order* order) {
    order->setState(std::make_shared<DeliveredState>());
}
