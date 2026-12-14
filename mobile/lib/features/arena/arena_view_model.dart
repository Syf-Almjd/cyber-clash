import 'package:flutter/foundation.dart';
import 'arena_models.dart';
import 'cyber_clash_game.dart';

class ArenaViewModel extends ChangeNotifier {
  ArenaViewModel() {
    game = CyberClashGame(onHudTick: notifyListeners);
  }

  late final CyberClashGame game;
  ArenaCondition selectedCondition = ArenaCondition.coach;
  bool showOnboarding = false;
  int onboardingStep = 0;

  static const onboardingSteps = [
    ('1 / 4 · RECON', 'nmap -sV left', 'Enemy towers hide their weaknesses (???). Send Port Drones to scan them.'),
    ('2 / 4 · EXPLOIT', 'sqlmap left / phish left', 'Match the tower weakness for 1.75x damage. Smash the Mainframe to win!'),
    ('3 / 4 · PATCH', 'patch left --accept phish', 'Pick the ONE weakness your tower keeps (2 BW). Avoid the type Red uses.'),
    ('4 / 4 · CO-OP AI', 'ai what should I do', 'In Coach mode, Pip explains and suggests commands while you decide.'),
  ];

  void selectCondition(ArenaCondition cond) {
    selectedCondition = cond;
    notifyListeners();
  }

  void startMatch() {
    showOnboarding = false;
    game.resetState(selectedCondition, MatchStatus.playing);
    notifyListeners();
  }

  void togglePause() {
    if (game.status == MatchStatus.playing) game.status = MatchStatus.paused;
    else if (game.status == MatchStatus.paused) game.status = MatchStatus.playing;
    notifyListeners();
  }

  void returnToLobby() {
    game.resetState(selectedCondition, MatchStatus.lobby);
    notifyListeners();
  }

  void submitCommand(String raw) {
    game.runCommand(raw);
    notifyListeners();
  }

  void openOnboarding() {
    onboardingStep = 0;
    showOnboarding = true;
    notifyListeners();
  }

  void closeOnboarding() {
    showOnboarding = false;
    notifyListeners();
  }

  void nextOnboarding() {
    if (onboardingStep < onboardingSteps.length - 1) {
      onboardingStep += 1;
      notifyListeners();
    } else {
      startMatch();
    }
  }
}

