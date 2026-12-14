# Cyber Clash · mobile

A Flutter + [Flame](https://flame-engine.org) port of the arena, with the same weaknesses and patch logic as the web game. It still uses the v1 lane syntax (`sqlmap left`); the IP-based network from web 1.1 isn't ported yet.

Built and tested with **Flutter 3.38** (pinned in CI).

```bash
flutter create . --platforms=ios,android,web   # one time: generate platform folders
flutter pub get
flutter analyze && flutter test
flutter run
```

| File | What |
|---|---|
| `lib/features/arena/arena_models.dart` | Towers, units, weaknesses |
| `lib/features/arena/arena_view_model.dart` | Game state and the command interpreter |
| `lib/features/arena/cyber_clash_game.dart`, `arena_painter.dart` | Flame game and flat-style painter |
| `lib/features/arena/arena_view.dart` | Terminal and HUD widgets |
