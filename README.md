# Real-Time Collaboration Engine

Real-Time Collaboration Engine is a production-ready backend for collaborative applications that need low-latency, multi-user communication.It combines **NestJS** and **Socket.io** for authenticated real-time messaging, room presence, typing indicators, and system broadcast flows.The platform uses **Redis Pub/Sub** to synchronize events across instances for horizontal scaling, while **PostgreSQL** persists users, rooms, and messages.Together with JWT-based auth, REST endpoints, and strict TypeScript contracts, it provides a reliable foundation for chat and collaborative editing systems.

## Features

- **WebSocket Gateway** (`/collab`) — room management, messaging, presence, typing indicators
- **OAuth2-style JWT Auth** — REST login/register, token passed on WS handshake
- **Redis Pub/Sub** — multi-instance event synchronization for horizontal scaling
- **Message Persistence** — PostgreSQL via TypeORM; edit and soft-delete support
- **REST API** — room CRUD, message history, online users, metrics, system broadcast
- **Strict TypeScript** — typed payloads for all WebSocket events

## Quick Start

```bash
cp .env.example .env   # fill in your secrets
npm install
npm run start:dev
```

## WebSocket Events

| Event | Direction | Payload |
|---|---|---|
| `joinRoom` | client → server | `{ roomId, userId }` |
| `leaveRoom` | client → server | `{ roomId, userId }` |
| `sendMessage` | client → server | `{ roomId, senderId, content, timestamp }` |
| `editMessage` | client → server | `{ messageId, content, editorId }` |
| `deleteMessage` | client → server | `{ messageId, deleterId }` |
| `userTyping` | client → server | `{ roomId, userId }` |
| `newMessage` | server → client | Message object |
| `userJoined` | server → client | `{ userId, roomId }` |
| `userLeft` | server → client | `{ userId, roomId }` |
| `presenceUpdate` | server → client | `{ onlineUsers: string[] }` |
| `systemBroadcast` | server → client | `{ content, senderId, timestamp }` |

## REST Endpoints

| Method | Path | Auth | Description |
|---|---|---|---|
| POST | `/auth/register` | ✗ | Register new user |
| POST | `/auth/login` | ✗ | Login, returns JWT |
| GET | `/rooms` | ✓ | List all rooms |
| POST | `/rooms` | ✓ | Create a room |
| GET | `/rooms/:id/messages` | ✓ | Message history |
| POST | `/rooms/:id/messages` | ✓ | HTTP message create |
| GET | `/users/online` | ✓ | Online users |
| GET | `/metrics` | ✓ | Server metrics |
| POST | `/broadcast` | ✓ | System broadcast |

## Architecture

```
Client → JWT Auth (REST) → WebSocket /collab
                              ↓
                       CollabGateway
                       ↙     ↓     ↘
                 Rooms  Messages  Users
                              ↓
                        Redis Pub/Sub ──→ Other instances
                              ↓
                         PostgreSQL
```
