#pragma once
#include <string>
#include <queue>
#include <mutex>
#include <condition_variable>
#include <thread>
#include <atomic>
#include <iostream>
#include <memory>

// Forward declaration of mysqlx::Session to avoid including full headers here if possible
// However, since it's a unique_ptr, we can include it.
#include <mysqlx/xdevapi.h>

class DatabasePool {
private:
    std::queue<std::string> query_queue;
    std::mutex queue_mutex;
    std::condition_variable condition;
    std::thread worker_thread;
    std::atomic<bool> stop_flag;

    std::unique_ptr<mysqlx::Client> pool;

    void workerLoop();
    void connect();

public:
    DatabasePool();
    ~DatabasePool();

    void executeAsync(const std::string& query);
    std::vector<mysqlx::Row> executeSelect(const std::string& query);
};
