# games/urls.py
from django.urls import path
from .views import SnakeGameView, MinesweeperGameView

urlpatterns = [
    path("snake/", SnakeGameView.as_view(), name="snake"),
    path("minesweeper/", MinesweeperGameView.as_view(), name="minesweeper"),
]