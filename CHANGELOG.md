# Changelog

## [0.1.0] - 2025-08-01

### Added
- WebSocket gateway (`/collab` namespace) with full room lifecycle events
- JWT authentication via `POST /auth/login` and `POST /auth/register`
- Redis Pub/Sub for cross-instance event synchronisation
- Redis sorted-set presence tracking with 30s TTL heartbeat
- Message persistence with soft-delete and editor-only edit enforcement
- REST endpoints: rooms CRUD, message history, online users, metrics, broadcast
- Per-socket rate limiting (30 events / 10s) with disconnect cleanup
- `WsExceptionFilter` for structured WebSocket error responses
- `WsJwtGuard` for token validation on protected WS events
- Docker + docker-compose for local development
- GitHub Actions CI: lint → test → build pipeline

### Fixed
- `userTyping` broadcasting to all sockets on undefined roomId
- Rate limit Map memory leak on socket disconnect
- GatewayModule DI exports for MetricsService
