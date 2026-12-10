from django.contrib.auth import get_user_model
from django.test import TestCase
from django.urls import reverse

from .models import HighScore


class HighScoreTests(TestCase):
    def setUp(self):
        self.player = get_user_model().objects.create_user(username="player")

    def test_first_score_is_saved(self):
        saved = HighScore.record_score(self.player, "snake", 20)

        self.assertTrue(saved)
        record = HighScore.objects.get(user=self.player, game_key="snake")
        self.assertEqual(record.score, 20)

    def test_snake_keeps_the_highest_score(self):
        for score in [10, 30, 20]:
            HighScore.record_score(self.player, "snake", score)

        record = HighScore.objects.get(user=self.player, game_key="snake")
        self.assertEqual(record.score, 30)

    def test_sakoban_keeps_the_lowest_score(self):
        for score in [40, 25, 35]:
            HighScore.record_score(
                self.player, "sakoban", score, higher_is_better=False
            )

        record = HighScore.objects.get(user=self.player, game_key="sakoban")
        self.assertEqual(record.score, 25)

    def test_leaderboard_shows_top_ten_and_personal_best(self):
        # Ten other players have Snake scores from 10 through 100.
        for score in range(10, 101, 10):
            rival = get_user_model().objects.create_user(username=f"rival{score}")
            HighScore.record_score(rival, "snake", score)

        self.client.force_login(self.player)
        url = reverse("leaderboards")
        response = self.client.post(url, {"game_key": "snake", "score": 5})
        self.assertRedirects(response, url, fetch_redirect_response=False)

        response = self.client.get(url)
        self.assertEqual(response.status_code, 200)
        boards = {board["game_key"]: board for board in response.context["boards"]}
        snake = boards["snake"]

        scores = [entry.score for entry in snake["entries"]]
        self.assertEqual(scores, [100, 90, 80, 70, 60, 50, 40, 30, 20, 10])
        self.assertEqual(snake["high_score"], 5)
