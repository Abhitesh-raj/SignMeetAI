from django.urls import path
from . import consumers

websocket_urlpatterns = [
    path("ws/signal/<str:room_id>/", consumers.SignalingConsumer.as_asgi()),
    path("ws/transcript/<str:room_id>/", consumers.TranscriptConsumer.as_asgi()),
]
