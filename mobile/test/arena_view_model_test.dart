import 'package:cyber_clash/features/arena/arena_models.dart';
import 'package:cyber_clash/features/arena/arena_view_model.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  test('nmap -sV deploys drones and scans Red tower weakness', () {
    final vm = ArenaViewModel();
    vm.startMatch();
    vm.submitCommand('nmap -sV left');
    expect(vm.game.blueBw, 3);
    expect(vm.game.units.where((u) => u.isBlue && u.command == 'nmap').length, 3);

    for (var i = 0; i < 60; i++) {
      vm.game.update(0.1);
    }
    expect(vm.game.towers.firstWhere((t) => t.id == 'red-left').weaknessKnown, true);
    expect(vm.game.scans, 1);
  });

  test('patch command sets accepted weakness and detects wrong patch in coach mode', () {
    final vm = ArenaViewModel();
    vm.selectCondition(ArenaCondition.coach);
    vm.startMatch();
    vm.game.units.add(CyberUnit(
      isBlue: false,
      command: 'phish',
      x: 135,
      y: 350,
      maxHp: 70,
      dps: 48,
      speed: 100,
      range: 25,
      color: Weakness.phish.color,
      attackType: Weakness.phish,
    ));

    vm.submitCommand('patch left --accept phish');
    expect(vm.game.patches, 1);
    expect(vm.game.mistakes, 1);
    expect(vm.game.bossAlert, isNotNull);
  });
}

