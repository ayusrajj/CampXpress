#include "DatabasePool.h"

DatabasePool::DatabasePool() : stop_flag(false) {
    worker_thread = std::thread(&DatabasePool::workerLoop, this);
}

DatabasePool::~DatabasePool() {
    {
        std::lock_guard<std::mutex> lock(queue_mutex);
        stop_flag = true;
    }
    condition.notify_one();
    if (worker_thread.joinable()) {
        worker_thread.join();
    }
}

void DatabasePool::connect() {
    try {
        pool = std::make_unique<mysqlx::Client>("mysqlx://root:Ayus%4039829693@127.0.0.1:33060/campxpress", mysqlx::ClientOption::POOL_MAX_SIZE, 10);
        std::cout << "[DB_THREAD] MySQL Client Pool created successfully." << std::endl;
    } catch (const mysqlx::Error &err) {
        std::cerr << "[DB_THREAD] MySQL Connection Error: " << err << std::endl;
    } catch (std::exception &ex) {
        std::cerr << "[DB_THREAD] STD Error: " << ex.what() << std::endl;
    } catch (const char *ex) {
        std::cerr << "[DB_THREAD] Exception: " << ex << std::endl;
    }
}

void DatabasePool::executeAsync(const std::string& query) {
    {
        std::lock_guard<std::mutex> lock(queue_mutex);
        query_queue.push(query);
    }
    condition.notify_one();
}

void DatabasePool::workerLoop() {
    connect();

    while (true) {
        std::string query;
        {
            std::unique_lock<std::mutex> lock(queue_mutex);
            condition.wait(lock, [this] { return stop_flag || !query_queue.empty(); });
            
            if (stop_flag && query_queue.empty()) {
                break;
            }
            
            query = query_queue.front();
            query_queue.pop();
        }
        
        try {
            if (pool) {
                mysqlx::Session sess = pool->getSession();
                sess.sql(query).execute();
                std::cout << "[DB_THREAD] Successfully executed: " << query << std::endl;
            } else {
                std::cerr << "[DB_THREAD] No connection, skipped: " << query << std::endl;
            }
        } catch (const mysqlx::Error &err) {
            std::cerr << "[DB_THREAD] SQL Error: " << err << " Query: " << query << std::endl;
        } catch (...) {
            std::cerr << "[DB_THREAD] Unknown SQL Exception for query: " << query << std::endl;
        }
    }
}

std::vector<mysqlx::Row> DatabasePool::executeSelect(const std::string& query) {
    std::vector<mysqlx::Row> results;
    if (!pool) return results;
    
    try {
        mysqlx::Session sess = pool->getSession();
        mysqlx::SqlResult result = sess.sql(query).execute();
        
        for (mysqlx::Row row : result.fetchAll()) {
            results.push_back(row);
        }
    } catch (const mysqlx::Error &err) {
        std::cerr << "[DB_THREAD] executeSelect SQL Error: " << err << " Query: " << query << std::endl;
    } catch (...) {
        std::cerr << "[DB_THREAD] executeSelect Unknown SQL Exception for query: " << query << std::endl;
    }
    
    return results;
}
