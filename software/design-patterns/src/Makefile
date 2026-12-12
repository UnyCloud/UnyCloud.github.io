# 设计模式书站 · 24 组 C / C++ 样例一键编译
#
#   make            编译全部到 bin/
#   make run        编译并逐个运行（输出与页面上 RUN 区块一致）
#   make clean      删除 bin/
#   make bin/factory      只编译 C 版
#   make bin/factory_cpp  只编译 C++ 版
#
# 编译参数与页面代码卡顶部注释保持一致：
#   C   : gcc -std=c11   -Wall -Wextra
#   C++ : g++ -std=c++17 -Wall -Wextra

CC       ?= gcc
CXX      ?= g++
CFLAGS   ?= -std=c11 -Wall -Wextra
CXXFLAGS ?= -std=c++17 -Wall -Wextra
BIN      := bin

C_SRCS   := $(wildcard *.c)
CPP_SRCS := $(wildcard *.cpp)
C_BINS   := $(patsubst %.c,$(BIN)/%,$(C_SRCS))
CPP_BINS := $(patsubst %.cpp,$(BIN)/%_cpp,$(CPP_SRCS))

.PHONY: all run clean list

all: $(C_BINS) $(CPP_BINS)

list:
	@echo "C  : $(C_SRCS)"
	@echo "C++: $(CPP_SRCS)"

$(BIN):
	mkdir -p $(BIN)

$(BIN)/%: %.c | $(BIN)
	$(CC) $(CFLAGS) $< -o $@

$(BIN)/%_cpp: %.cpp | $(BIN)
	$(CXX) $(CXXFLAGS) $< -o $@

run: all
	@for b in $(C_BINS) $(CPP_BINS); do \
	  echo "== $$b"; \
	  ./$$b || exit 1; \
	done

clean:
	rm -rf $(BIN)
