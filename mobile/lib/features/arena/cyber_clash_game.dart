import 'dart:math';
import 'package:flame/game.dart';
import 'package:flutter/material.dart';
import 'arena_models.dart';
import 'arena_painter.dart';

class CyberClashGame extends FlameGame {
  CyberClashGame({this.onHudTick});

  static const double arenaW = 540;
  static const double arenaH = 780;
  static const double riverY = 390;
  static const double leftX = 135;
  static const double rightX = 405;

  final VoidCallback? onHudTick;
  final Random _rng = Random(7);

  MatchStatus status = MatchStatus.lobby;
  ArenaCondition condition = ArenaCondition.coach;
  double elapsedSec = 0;
  double blueBw = 5;
  double redBw = 5;
  int blueCrowns = 0;
  int redCrowns = 0;
  int scans = 0;
  int patches = 0;
  int mistakes = 0;
  String? winner;
  String? bossAlert;
  String helperTip = 'Scan Red Firewall first: nmap -sV left';
  String helperCmd = 'nmap -sV left';
  final Map<String, double> cooldowns = {};
  final List<CyberTower> towers = [];
  final List<CyberUnit> units = [];
  final List<TermEntry> logs = [];
  double _redAiTimer = 2.5;
  double _blueAiTimer = 2.0;
  double _hudSync = 0;

  @override
  Future<void> onLoad() async {
    resetState(ArenaCondition.coach, MatchStatus.lobby);
  }

  void resetState(ArenaCondition cond, MatchStatus nextStatus) {
    condition = cond;
    status = nextStatus;
    elapsedSec = 0;
    blueBw = 5;
    redBw = 5;
    blueCrowns = 0;
    redCrowns = 0;
    scans = 0;
    patches = 0;
    mistakes = 0;
    winner = null;
    bossAlert = null;
    cooldowns.clear();
    units.clear();
    logs..clear()..add(const TermEntry('CYBER CLASH (Flame Engine). Type help or nmap -sV left.', Color(0xFF9AA0AD)));
    towers..clear()..addAll([
        CyberTower(id: 'red-left', isBlue: false, lane: 'left', x: leftX, y: 155, maxHp: 1400, radius: 26, weakness: Weakness.phish, weaknessKnown: false),
        CyberTower(id: 'red-right', isBlue: false, lane: 'right', x: rightX, y: 155, maxHp: 1400, radius: 26, weakness: Weakness.sqli, weaknessKnown: false),
        CyberTower(id: 'red-core', isBlue: false, lane: 'core', x: arenaW / 2, y: 104, maxHp: 2400, radius: 34, weakness: Weakness.rootkit, weaknessKnown: false),
        CyberTower(id: 'blue-left', isBlue: true, lane: 'left', x: leftX, y: 625, maxHp: 1400, radius: 26, weakness: Weakness.sqli, weaknessKnown: true),
        CyberTower(id: 'blue-right', isBlue: true, lane: 'right', x: rightX, y: 625, maxHp: 1400, radius: 26, weakness: Weakness.rootkit, weaknessKnown: true),
        CyberTower(id: 'blue-core', isBlue: true, lane: 'core', x: arenaW / 2, y: 694, maxHp: 2400, radius: 34, weakness: Weakness.phish, weaknessKnown: true),
      ]);
    onHudTick?.call();
  }

  void runCommand(String raw) {
    final line = raw.trim();
    if (line.isEmpty || status != MatchStatus.playing || condition == ArenaCondition.automated) return;
    logs.add(TermEntry('\$ $line', const Color(0xFFF3EFE6)));
    final parts = line.split(RegExp(r'\s+'));
    final cmd = parts.first.toLowerCase();

    if (cmd == 'help') {
      for (final c in kCommands.values) {
        logs.add(TermEntry('${c.usage} (${c.cost} BW)', const Color(0xFF9AA0AD)));
      }
      logs.add(const TermEntry('patch <left|right|core> --accept <sqli|phish|rootkit> (2 BW)', Color(0xFF9AA0AD)));
      onHudTick?.call();
      return;
    }

    if (cmd == 'ai') {
      if (condition == ArenaCondition.manual) {
        logs.add(const TermEntry('error: ai is disabled in Manual mode', Color(0xFFE5533D)));
      } else {
        logs.add(TermEntry('AI> $helperTip  (\$ $helperCmd)', const Color(0xFFF2C230)));
      }
      onHudTick?.call();
      return;
    }

    if (cmd == 'patch') {
      _handlePatch(parts.skip(1).toList());
      onHudTick?.call();
      return;
    }

    final def = kCommands[cmd];
    if (def == null) {
      logs.add(TermEntry('error: unknown command "$cmd". Type help.', const Color(0xFFE5533D)));
      onHudTick?.call();
      return;
    }
    if (cmd == 'nmap' && !parts.contains('-sV')) {
      logs.add(const TermEntry('error: add -sV to detect service versions (nmap -sV left)', Color(0xFFE5533D)));
      onHudTick?.call();
      return;
    }
    final lane = parts.any((p) => p.toLowerCase() == 'right') ? 'right' : (parts.any((p) => p.toLowerCase() == 'left') ? 'left' : (parts.any((p) => p.toLowerCase() == 'core') ? 'core' : null));
    if (lane == null) {
      logs.add(TermEntry('error: pick a lane. usage: ${def.usage}', const Color(0xFFE5533D)));
      onHudTick?.call();
      return;
    }
    _deploy(true, def, lane);
    onHudTick?.call();
  }

  void _handlePatch(List<String> args) {
    final lane = args.firstWhere((a) => ['left', 'right', 'core'].contains(a.toLowerCase()), orElse: () => '');
    final idx = args.indexOf('--accept');
    final wStr = idx >= 0 && idx + 1 < args.length ? args[idx + 1].toLowerCase() : '';
    final targetW = Weakness.values.where((w) => w.name == wStr).firstOrNull;
    if (lane.isEmpty || targetW == null) {
      logs.add(const TermEntry('error: usage: patch <left|right|core> --accept <sqli|phish|rootkit>', Color(0xFFE5533D)));
      return;
    }
    final tower = towers.firstWhere((t) => t.id == 'blue-$lane');
    if (tower.destroyed || tower.patchCooldown > 0 || blueBw < 2) {
      logs.add(const TermEntry('error: tower cannot be patched right now (need 2 BW)', Color(0xFFE5533D)));
      return;
    }
    blueBw -= 2;
    tower.weakness = targetW;
    tower.patchCooldown = 6;
    patches += 1;
    logs.add(TermEntry('ok: ${tower.id} now accepts only ${targetW.label} (-2 BW)', const Color(0xFF6FBF73)));
    if (units.any((u) => !u.isBlue && u.attackType == targetW)) {
      mistakes += 1;
      if (condition == ArenaCondition.coach) {
        bossAlert = 'THE BOSS: Wrong patch! Red already has ${targetW.label} units on the field!';
      }
    }
  }

  bool _deploy(bool isBlue, CyberCommandDef def, String lane) {
    final bw = isBlue ? blueBw : redBw;
    if (isBlue && (cooldowns[def.name] ?? 0) > 0) {
      logs.add(TermEntry('error: ${def.name} cooling down', const Color(0xFFE5533D)));
      return false;
    }
    if (bw < def.cost) {
      if (isBlue) logs.add(TermEntry('error: need ${def.cost} BW', const Color(0xFFE5533D)));
      return false;
    }
    if (isBlue) {
      blueBw -= def.cost;
      cooldowns[def.name] = def.cooldown;
      logs.add(TermEntry('ok: ${def.title} deployed on $lane (-${def.cost} BW)', const Color(0xFF6FBF73)));
    } else {
      redBw -= def.cost;
      logs.add(TermEntry('[IDS] ${def.name} detected on $lane lane', const Color(0xFFF2994A)));
    }
    final x = lane == 'left' ? leftX : (lane == 'right' ? rightX : arenaW / 2);
    if (def.isSpell) {
      final target = towers.firstWhere((t) => t.id == '${isBlue ? 'red' : 'blue'}-$lane');
      _damageTower(target, def.dps * 0.75, null);
      return true;
    }
    final y = isBlue ? riverY + 60 : riverY - 60;
    for (var i = 0; i < def.count; i++) {
      final spread = def.count > 1 ? (i - (def.count - 1) / 2) * 20 : 0.0;
      units.add(CyberUnit(isBlue: isBlue, command: def.name, x: x + spread, y: y, maxHp: def.hp, dps: def.dps, speed: def.speed, range: def.range, color: def.color, attackType: def.attackType));
    }
    return true;
  }

  void _damageTower(CyberTower t, double raw, Weakness? atk) {
    if (t.destroyed) return;
    final matched = atk != null && atk == t.weakness;
    t.hp = max(0, t.hp - raw * (matched ? 1.75 : 1));
    if (matched && !t.weaknessKnown) {
      t.weaknessKnown = true;
      if (!t.isBlue) scans += 1;
    }
    if (!t.destroyed) return;
    if (t.lane == 'core') {
      winner = t.isBlue ? 'red' : 'blue';
      if (t.isBlue) redCrowns = 3;
      else blueCrowns = 3;
      status = MatchStatus.ended;
    } else if (t.isBlue) {
      redCrowns = min(3, redCrowns + 1);
    } else {
      blueCrowns = min(3, blueCrowns + 1);
    }
  }

  @override
  void update(double dt) {
    super.update(dt);
    if (status != MatchStatus.playing) return;
    final step = dt.clamp(0.001, 0.05);
    elapsedSec += step;
    final regen = elapsedSec >= 120 ? 0.84 : 0.42;
    blueBw = min(10, blueBw + regen * step);
    redBw = min(10, redBw + regen * step);
    for (final k in cooldowns.keys.toList()) {
      cooldowns[k] = max(0, (cooldowns[k] ?? 0) - step);
    }
    for (final t in towers) {
      t.patchCooldown = max(0, t.patchCooldown - step);
      t.attackCooldown = max(0, t.attackCooldown - step);
    }
    _stepAi(step);
    _stepUnits(step);
    _hudSync += step;
    if (_hudSync >= 0.12) {
      _hudSync = 0;
      onHudTick?.call();
    }
  }

  void _stepAi(double dt) {
    _redAiTimer -= dt;
    if (_redAiTimer <= 0 && redBw >= 4) {
      final pick = ['sqlmap', 'phish', 'edr'][_rng.nextInt(3)];
      _deploy(false, kCommands[pick]!, _rng.nextBool() ? 'left' : 'right');
      _redAiTimer = 3.6;
    }
    if (condition == ArenaCondition.automated) {
      _blueAiTimer -= dt;
      if (_blueAiTimer <= 0 && blueBw >= 4) {
        final pick = ['nmap', 'edr', 'sqlmap'][_rng.nextInt(3)];
        _deploy(true, kCommands[pick]!, _rng.nextBool() ? 'left' : 'right');
        _blueAiTimer = 2.8;
      }
    }
  }

  void _stepUnits(double dt) {
    for (final u in units) {
      if (u.hp <= 0) continue;
      u.attackCooldown = max(0, u.attackCooldown - dt);
      if (u.isBlue && u.command == 'nmap') {
        for (final t in towers.where((x) => !x.isBlue && !x.destroyed && !x.weaknessKnown)) {
          if (hypot(t.x - u.x, t.y - u.y) < 150) {
            t.weaknessKnown = true;
            scans += 1;
            helperTip = '${t.id} is weak to ${t.weakness.label}! Exploit it now.';
            helperCmd = '${t.weakness == Weakness.sqli ? 'sqlmap' : t.weakness.name} ${t.lane}';
          }
        }
      }
      final enemies = towers.where((t) => t.isBlue != u.isBlue && !t.destroyed).toList();
      if (enemies.isEmpty) continue;
      enemies.sort((a, b) => hypot(a.x - u.x, a.y - u.y).compareTo(hypot(b.x - u.x, b.y - u.y)));
      final target = enemies.first;
      final dist = hypot(target.x - u.x, target.y - u.y) - target.radius;
      if (dist <= u.range) {
        if (u.attackCooldown <= 0) {
          u.attackCooldown = 0.75;
          _damageTower(target, u.dps * 0.75, u.attackType);
        }
      } else if (u.speed > 0) {
        final dx = target.x - u.x;
        final dy = target.y - u.y;
        final d = max(1.0, hypot(dx, dy));
        u.x += (dx / d) * u.speed * dt;
        u.y += (dy / d) * u.speed * dt;
      }
    }
    units.removeWhere((u) => u.hp <= 0);
  }

  double hypot(double a, double b) => sqrt(a * a + b * b);

  @override
  void render(Canvas canvas) {
    super.render(canvas);
    paintArena(canvas, size.x, size.y, towers, units);
  }
}
