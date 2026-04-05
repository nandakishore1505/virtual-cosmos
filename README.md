# 🌌 Virtual Cosmos

A real-time 2D virtual environment where users can move, interact, and chat based on proximity — just like in real life.

---


## 🧠 Concept

Virtual Cosmos simulates a physical space digitally:

* When users **move closer**, they automatically connect
* When users **move away**, the connection is lost

This creates a natural and intuitive communication system based on **spatial proximity**.

---

## ✨ Features

### 🎮 Movement

* Smooth movement using **WASD / Arrow keys**
* Real-time position updates

### 🌐 Real-Time Multiplayer

* Multiple users visible simultaneously
* Live synchronization using WebSockets

### 📡 Proximity Detection

* Users within a defined radius get connected
* Dynamic connect/disconnect behavior

### 💬 Chat System

* Auto-join chat when near another user
* Auto-leave when moving away
* Clean and responsive chat UI

### 🎨 UI/UX

* Interactive 2D canvas using PixiJS
* Minimal and modern design
* Live connection indicators

---

## 🛠️ Tech Stack

### Frontend

* React (Vite)
* PixiJS (Canvas rendering)
* Tailwind CSS

### Backend

* Node.js
* Express.js
* Socket.IO (real-time communication)

### Storage

* In-memory (for simplicity and speed)

---

## ⚙️ Architecture

```
Client (React + PixiJS)
        ↓
   Socket.IO
        ↓
Server (Node.js + Express)
```

* Client handles rendering and movement
* Server manages user state and communication
* Real-time updates flow via WebSockets

---

## 📂 Project Structure

```
cosmos/
├── client/      # Frontend (React + PixiJS)
├── server/      # Backend (Node + Socket.IO)
├── README.md
```

---

## ▶️ Getting Started (Local Setup)

### 1️⃣ Clone the repository

```
git clone https://github.com/nandakishore1505/virtual-cosmos.git
cd virtual-cosmos
```

---

### 2️⃣ Start Backend

```
cd server
npm install
node server.js
```

Server runs on:

```
http://localhost:3001
```

---

### 3️⃣ Start Frontend

```
cd client
npm install
npm run dev
```

App runs on:

```
http://localhost:5173
```

---

## 🔑 Key Implementation Details

* Each user is identified using a unique **socket ID**
* Proximity is calculated using distance formula:

```
distance = √((x1 - x2)^2 + (y1 - y2)^2)
```

* Chat rooms are dynamically created based on user pairs
* State is synchronized using Socket.IO events

---

## 🚧 Future Improvements

* Move proximity logic to backend (better scalability)
* Add authentication (JWT-based users)
* Persist chat history (MongoDB)
* Group chats & rooms
* Voice/video integration

---

## 🙌 Acknowledgements

Inspired by real-time collaborative environments and virtual interaction platforms.

---

## 📬 Contact

**Munna Nanda Kishore**

* GitHub: https://github.com/nandakishore1505
* LinkedIn: *(add your profile here)*

---

## ⭐ If you like this project

Give it a star ⭐ — it helps!
