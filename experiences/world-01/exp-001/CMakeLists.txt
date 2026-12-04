cmake_minimum_required(VERSION 3.28.3)
project(simulation_template LANGUAGES C CXX)

include(FetchContent)
set(BUILD_EXAMPLES OFF CACHE BOOL "" FORCE)
FetchContent_Declare(raylib
  GIT_REPOSITORY https://github.com/raysan5/raylib.git
  GIT_TAG c1ab645ca298a2801097931d1079b10ff7eb9df8
)
FetchContent_MakeAvailable(raylib)

add_executable(simulation src/main.cpp src/palette.cpp)
target_compile_features(simulation PRIVATE cxx_std_20)
set_target_properties(simulation PROPERTIES CXX_EXTENSIONS OFF)
target_link_libraries(simulation PRIVATE raylib)

if(EMSCRIPTEN)
  set_target_properties(simulation PROPERTIES
    OUTPUT_NAME index
    SUFFIX ".html"
    RUNTIME_OUTPUT_DIRECTORY "${CMAKE_CURRENT_SOURCE_DIR}/dist/web"
  )
  target_link_options(simulation PRIVATE
    "-sUSE_GLFW=3"
    "SHELL:--preload-file \"${CMAKE_CURRENT_SOURCE_DIR}/assets@/assets\""
  )
  file(GLOB_RECURSE simulation_assets CONFIGURE_DEPENDS "${CMAKE_CURRENT_SOURCE_DIR}/assets/*")
  set_property(TARGET simulation APPEND PROPERTY LINK_DEPENDS "${simulation_assets}")
else()
  add_custom_target(simulation_assets ALL
    COMMAND "${CMAKE_COMMAND}" -E copy_directory
      "${CMAKE_CURRENT_SOURCE_DIR}/assets" "$<TARGET_FILE_DIR:simulation>/assets"
    VERBATIM
  )
  add_dependencies(simulation simulation_assets)
endif()
