cmake_minimum_required(VERSION 3.15)
project(OmniCampusEngine VERSION 1.0)

set(CMAKE_CXX_STANDARD 20)
set(CMAKE_CXX_STANDARD_REQUIRED ON)
set(CMAKE_CXX_EXTENSIONS OFF)

include(FetchContent)

# Fetch Crow master which has the ASIO io_context fixes
FetchContent_Declare(
  Crow
  GIT_REPOSITORY https://github.com/CrowCpp/Crow.git
  GIT_TAG master
)
FetchContent_MakeAvailable(Crow)

add_executable(omnicampus
    src/main.cpp
    src/ConcurrencyManager.cpp
    src/DatabasePool.cpp
)

# Find MySQL Connector C++
set(MYSQL_INCLUDE_DIR "/opt/homebrew/opt/mysql-connector-c++/include")
set(MYSQL_LIBRARY "/opt/homebrew/opt/mysql-connector-c++/lib/libmysqlcppconnx.dylib")

if (EXISTS ${MYSQL_INCLUDE_DIR} AND EXISTS ${MYSQL_LIBRARY})
    target_include_directories(omnicampus PRIVATE ${MYSQL_INCLUDE_DIR})
    target_link_libraries(omnicampus PRIVATE Crow::Crow ${MYSQL_LIBRARY})
else()
    message(FATAL_ERROR "MySQL Connector C++ not found at hardcoded paths.")
endif()
