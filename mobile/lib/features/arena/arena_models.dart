import 'package:flutter/material.dart';

enum ArenaCondition { manual, automated, coach }
enum Weakness { sqli, phish, rootkit }
enum MatchStatus { lobby, playing, paused, ended }

extension WeaknessInfo on Weakness {
  String get label => switch (this) {
    Weakness.sqli => 'SQLi',
    Weakness.phish => 'PHISH',
    Weakness.rootkit => 'ROOT',
  };

  Color get color => switch (this) {
    Weakness.sqli => const Color(0xFFF2994A),
    Weakness.phish => const Color(0xFFE86A9A),
    Weakness.rootkit => const Color(0xFF9B6BD6),
  };
}

class CyberCommandDef {
  const CyberCommandDef({
    required this.name,
    required this.title,
    required this.usage,
    required this.cost,
    required this.cooldown,
    required this.hp,
    required this.dps,
    required this.speed,
    required this.range,
    required this.count,
    required this.color,
    this.attackType,
    this.isSpell = false,
  });

  final String name;
  final String title;
  final String usage;
  final int cost;
  final double cooldown;
  final double hp;
  final double dps;
  final double speed;
  final double range;
  final int count;
  final Color color;
  final Weakness? attackType;
  final bool isSpell;
}

const kCommands = <String, CyberCommandDef>{
  'nmap': CyberCommandDef(name: 'nmap', title: 'Port Drones', usage: 'nmap -sV <left|right>', cost: 2, cooldown: 3, hp: 95, dps: 42, speed: 95, range: 70, count: 3, color: Color(0xFF4FB3D9)),
  'phish': CyberCommandDef(name: 'phish', title: 'Phish Swarm', usage: 'phish <left|right>', cost: 3, cooldown: 4, hp: 70, dps: 48, speed: 105, range: 26, count: 4, color: Color(0xFFE86A9A), attackType: Weakness.phish),
  'edr': CyberCommandDef(name: 'edr', title: 'SOC Sentinel', usage: 'edr <left|right>', cost: 3, cooldown: 5, hp: 380, dps: 92, speed: 72, range: 85, count: 1, color: Color(0xFF3FC1A5)),
  'sqlmap': CyberCommandDef(name: 'sqlmap', title: 'SQLi Breaker', usage: 'sqlmap <left|right>', cost: 4, cooldown: 7, hp: 560, dps: 120, speed: 84, range: 28, count: 1, color: Color(0xFFF2994A), attackType: Weakness.sqli),
  'iptables': CyberCommandDef(name: 'iptables', title: 'Firewall Turret', usage: 'iptables -A INPUT -j DROP <left|right>', cost: 4, cooldown: 10, hp: 640, dps: 110, speed: 0, range: 150, count: 1, color: Color(0xFF7B8696)),
  'cve-2026': CyberCommandDef(name: 'cve-2026', title: 'Zero-Day Strike', usage: 'cve-2026 <left|right|core>', cost: 4, cooldown: 12, hp: 0, dps: 260, speed: 0, range: 90, count: 0, color: Color(0xFFE5533D), isSpell: true),
  'rootkit': CyberCommandDef(name: 'rootkit', title: 'Rootkit Titan', usage: 'rootkit <left|right>', cost: 6, cooldown: 14, hp: 1250, dps: 135, speed: 44, range: 30, count: 1, color: Color(0xFF9B6BD6), attackType: Weakness.rootkit),
};

class CyberTower {
  CyberTower({
    required this.id,
    required this.isBlue,
    required this.lane,
    required this.x,
    required this.y,
    required this.maxHp,
    required this.radius,
    required this.weakness,
    required this.weaknessKnown,
  }) : hp = maxHp;

  final String id;
  final bool isBlue;
  final String lane;
  final double x;
  final double y;
  final double maxHp;
  final double radius;
  double hp;
  Weakness weakness;
  bool weaknessKnown;
  double attackCooldown = 0;
  double patchCooldown = 0;
  bool get destroyed => hp <= 0;
}

class CyberUnit {
  CyberUnit({
    required this.isBlue,
    required this.command,
    required this.x,
    required this.y,
    required this.maxHp,
    required this.dps,
    required this.speed,
    required this.range,
    required this.color,
    this.attackType,
  }) : hp = maxHp;

  final bool isBlue;
  final String command;
  double x;
  double y;
  final double maxHp;
  double hp;
  final double dps;
  final double speed;
  final double range;
  final Color color;
  final Weakness? attackType;
  double attackCooldown = 0.2;
}

class TermEntry {
  const TermEntry(this.text, this.color);
  final String text;
  final Color color;
}

