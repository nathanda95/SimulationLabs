cmake_minimum_required(VERSION 3.20)
project(Revision LANGUAGES CXX)

include(FetchContent)
FetchContent_Declare(
    raylib
    GIT_REPOSITORY https://github.com/raysan5/raylib.git
    GIT_TAG master # Ou une version spécifique comme 6.0
)
FetchContent_MakeAvailable(raylib)

add_executable(revision main.cpp)
target_link_libraries(revision raylib)
target_compile_features(revision PRIVATE cxx_std_20)
set_target_properties(revision PROPERTIES CXX_EXTENSIONS OFF)