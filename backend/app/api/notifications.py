"""
notifications.py — WebSocket-based push notifications.

Connected clients receive real-time booking confirmation messages
immediately after a booking is created (no polling required).

Usage:
    - Frontend connects to ws://localhost:8000/api/notifications/ws/{user_id}
    - Backend calls notify_user(user_id, payload) after booking
"""

import json
from typing import Dict

from fastapi import APIRouter, WebSocket, WebSocketDisconnect

router = APIRouter(prefix="/api/notifications", tags=["Notifications"])

# Active WebSocket connections keyed by user_id
_connections: Dict[int, WebSocket] = {}


class ConnectionManager:
    """Manages active WebSocket connections."""

    async def connect(self, user_id: int, websocket: WebSocket):
        await websocket.accept()
        _connections[user_id] = websocket

    def disconnect(self, user_id: int):
        _connections.pop(user_id, None)

    async def send(self, user_id: int, message: dict):
        """Send a JSON message to a specific user (no-op if not connected)."""
        ws = _connections.get(user_id)
        if ws:
            try:
                await ws.send_text(json.dumps(message))
            except Exception:
                self.disconnect(user_id)

    async def broadcast(self, message: dict):
        """Send a message to all connected users."""
        for uid, ws in list(_connections.items()):
            try:
                await ws.send_text(json.dumps(message))
            except Exception:
                self.disconnect(uid)


manager = ConnectionManager()


@router.websocket("/ws/{user_id}")
async def websocket_endpoint(websocket: WebSocket, user_id: int):
    """
    WebSocket endpoint — each logged-in user connects here on page load.
    They receive real-time push notifications (e.g. booking confirmed).
    """
    await manager.connect(user_id, websocket)
    try:
        # Keep connection alive; client can send "ping" to test
        while True:
            data = await websocket.receive_text()
            if data == "ping":
                await websocket.send_text(json.dumps({"type": "pong"}))
    except WebSocketDisconnect:
        manager.disconnect(user_id)


async def notify_user(user_id: int, notification: dict):
    """
    Call this after a booking to push a notification to the user.
    Example:
        await notify_user(user_id, {
            "type": "booking_confirmed",
            "message": "Your booking TKT-XXXX is confirmed!",
            "booking_ref": "TKT-XXXX",
        })
    """
    await manager.send(user_id, notification)
