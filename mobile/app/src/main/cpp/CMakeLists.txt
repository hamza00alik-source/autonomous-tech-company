cmake_minimum_required(VERSION 3.22.1)
project(aiit_llm LANGUAGES C CXX)
include(FetchContent)
set(BUILD_SHARED_LIBS OFF CACHE BOOL "" FORCE)
set(LLAMA_BUILD_TESTS OFF CACHE BOOL "" FORCE)
set(LLAMA_BUILD_EXAMPLES OFF CACHE BOOL "" FORCE)
set(LLAMA_BUILD_SERVER OFF CACHE BOOL "" FORCE)
set(LLAMA_CURL OFF CACHE BOOL "" FORCE)
set(GGML_OPENMP OFF CACHE BOOL "" FORCE)
set(GGML_NATIVE OFF CACHE BOOL "" FORCE)
set(GGML_LLAMAFILE OFF CACHE BOOL "" FORCE)
set(GGML_CPU_KLEIDIAI OFF CACHE BOOL "" FORCE)
FetchContent_Declare(llama_cpp
  GIT_REPOSITORY https://github.com/ggml-org/llama.cpp.git
  GIT_TAG a274a3948fa5c917d54a3f28fe8af74bca513688
  GIT_SHALLOW FALSE
  GIT_SUBMODULES_RECURSE TRUE)
FetchContent_MakeAvailable(llama_cpp)
add_library(aiit_llm SHARED native-llm.cpp)
target_compile_features(aiit_llm PRIVATE cxx_std_17)
target_link_libraries(aiit_llm PRIVATE llama log android)
