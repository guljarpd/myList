SHELL := /bin/bash
COMPOSE_CMD := $(shell if command -v docker-compose >/dev/null 2>&1; then echo docker-compose; elif docker compose version >/dev/null 2>&1; then echo docker\ compose; else echo docker\ compose; fi)

.PHONY: up down build seed logs reset

build:
\t$(COMPOSE_CMD) build

up:
\t$(COMPOSE_CMD) up -d --build

seed:
\t$(COMPOSE_CMD) run --rm seed

logs:
\t$(COMPOSE_CMD) logs -f --tail=200

down:
\t$(COMPOSE_CMD) down

reset:
\t$(COMPOSE_CMD) down -v || true
\t$(COMPOSE_CMD) up -d --build
\t$(COMPOSE_CMD) run --rm seed
