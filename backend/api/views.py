import uuid
from datetime import datetime
from rest_framework.decorators import api_view
from rest_framework.response import Response
from rest_framework import status

# In-memory room storage
rooms = {}

@api_view(["POST"])
def create_room(request):
    room_id = str(uuid.uuid4())[:8]
    room_info = {
        "room_id": room_id,
        "created_at": datetime.now().isoformat(),
        "participants": []
    }
    rooms[room_id] = room_info
    return Response(room_info, status=status.HTTP_201_CREATED)

@api_view(["GET"])
def get_room(request, room_id):
    if room_id in rooms:
        return Response(rooms[room_id], status=status.HTTP_200_OK)
    return Response({"error": "Room not found"}, status=status.HTTP_404_NOT_FOUND)

def index(request):
    from django.http import JsonResponse
    return JsonResponse({"message": "SignMeetAi Backend is running"})
