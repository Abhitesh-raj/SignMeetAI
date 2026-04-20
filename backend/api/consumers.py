import json
from channels.generic.websocket import AsyncWebsocketConsumer

class SignalingConsumer(AsyncWebsocketConsumer):
    async def connect(self):
        self.room_id = self.scope["url_route"]["kwargs"]["room_id"]
        self.room_group_name = f"room_{self.room_id}"
        print(f"Signaling connected to room: {self.room_id}")

        await self.channel_layer.group_add(self.room_group_name, self.channel_name)
        await self.accept()

        await self.channel_layer.group_send(
            self.room_group_name,
            {"type": "signal_message", "message": {"type": "peer_connected"}}
        )

    async def disconnect(self, close_code):
        print(f"Signaling disconnected from room: {self.room_id}")
        await self.channel_layer.group_send(
            self.room_group_name,
            {"type": "signal_message", "message": {"type": "peer_disconnected"}}
        )
        await self.channel_layer.group_discard(self.room_group_name, self.channel_name)

    async def receive(self, text_data):
        data = json.loads(text_data)
        print(f"Signaling received: {data.get('type')}")
        await self.channel_layer.group_send(
            self.room_group_name,
            {"type": "signal_message", "message": data}
        )

    async def signal_message(self, event):
        await self.send(text_data=json.dumps(event["message"]))


class TranscriptConsumer(AsyncWebsocketConsumer):
    async def connect(self):
        self.room_id = self.scope["url_route"]["kwargs"]["room_id"]
        self.room_group_name = f"transcript_{self.room_id}"
        print(f"Transcript connected to room: {self.room_id}")

        await self.channel_layer.group_add(self.room_group_name, self.channel_name)
        await self.accept()

    async def disconnect(self, close_code):
        print(f"Transcript disconnected from room: {self.room_id}")
        await self.channel_layer.group_discard(self.room_group_name, self.channel_name)

    async def receive(self, text_data):
        data = json.loads(text_data)
        print(f"Transcript received: {data.get('type')}")
        await self.channel_layer.group_send(
            self.room_group_name,
            {"type": "transcript_event", "payload": data}
        )

    async def transcript_event(self, event):
        await self.send(text_data=json.dumps(event["payload"]))
