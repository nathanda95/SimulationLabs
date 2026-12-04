cmake_minimum_required(VERSION 3.28.3)
project(recette_experience_01 LANGUAGES C CXX)

include(FetchContent)
set(BUILD_EXAMPLES OFF CACHE BOOL "" FORCE)
FetchContent_Declare(raylib
  GIT_REPOSITORY https://github.com/raysan5/raylib.git
  GIT_TAG c1ab645ca298a2801097931d1079b10ff7eb9df8
)
FetchContent_MakeAvailable(raylib)

function(add_recipe target scene)
  add_executable(${target} src/main.cpp)
  target_compile_features(${target} PRIVATE cxx_std_20)
  target_compile_definitions(${target} PRIVATE RECIPE_SCENE=${scene})
  target_link_libraries(${target} PRIVATE raylib)
  if(EMSCRIPTEN)
    set_target_properties(${target} PROPERTIES
      OUTPUT_NAME index
      SUFFIX ".html"
      RUNTIME_OUTPUT_DIRECTORY "${CMAKE_CURRENT_SOURCE_DIR}/dist/${target}"
    )
    target_link_options(${target} PRIVATE
      "-sUSE_GLFW=3"
      "SHELL:--shell-file \"${CMAKE_CURRENT_SOURCE_DIR}/shell.html\""
    )
    set_property(TARGET ${target} APPEND PROPERTY LINK_DEPENDS
      "${CMAKE_CURRENT_SOURCE_DIR}/shell.html")
  endif()
endfunction()

add_recipe(phare 0)
add_recipe(rubans 1)
