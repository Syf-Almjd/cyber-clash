import 'package:flame/game.dart';
import 'package:flutter/material.dart';
import 'arena_models.dart';
import 'arena_view_model.dart';

class ArenaView extends StatefulWidget {
  const ArenaView({super.key, required this.viewModel});
  final ArenaViewModel viewModel;

  @override
  State<ArenaView> createState() => _ArenaViewState();
}

class _ArenaViewState extends State<ArenaView> {
  final _ctrl = TextEditingController();

  @override
  void dispose() {
    _ctrl.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final vm = widget.viewModel;
    return ListenableBuilder(
      listenable: vm,
      builder: (_, __) {
        final g = vm.game;
        return Scaffold(
          backgroundColor: const Color(0xFF14161E),
          body: SafeArea(
            child: Stack(
              children: [
                Column(
                  children: [
                    _TopHud(vm: vm),
                    Expanded(flex: 6, child: GameWidget(game: g)),
                    Expanded(flex: 4, child: _TerminalDeck(vm: vm, ctrl: _ctrl)),
                  ],
                ),
                if (g.status == MatchStatus.lobby) _LobbyOverlay(vm: vm),
                if (vm.showOnboarding) _OnboardingOverlay(vm: vm),
              ],
            ),
          ),
        );
      },
    );
  }
}

class _TopHud extends StatelessWidget {
  const _TopHud({required this.vm});
  final ArenaViewModel vm;

  @override
  Widget build(BuildContext context) {
    final g = vm.game;
    final rem = (180 - g.elapsedSec).clamp(0, 180).ceil();
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
      color: const Color(0xFF252833),
      child: Row(
        mainAxisAlignment: MainAxisAlignment.spaceBetween,
        children: [
          Text('BLUE ${g.blueCrowns}★  VS  ${g.redCrowns}★ RED', style: const TextStyle(color: Color(0xFFF3EFE6), fontWeight: FontWeight.w900, fontSize: 13)),
          Text('${rem ~/ 60}:${(rem % 60).toString().padLeft(2, '0')}', style: const TextStyle(color: Color(0xFFF2C230), fontWeight: FontWeight.w900, fontSize: 16)),
          Text('BW ${g.blueBw.floor()}/10', style: const TextStyle(color: Color(0xFF6FBF73), fontWeight: FontWeight.w900, fontSize: 13)),
          IconButton(
            icon: Icon(g.status == MatchStatus.paused ? Icons.play_arrow : Icons.pause, color: const Color(0xFFF3EFE6), size: 20),
            onPressed: vm.togglePause,
          ),
        ],
      ),
    );
  }
}

class _TerminalDeck extends StatelessWidget {
  const _TerminalDeck({required this.vm, required this.ctrl});
  final ArenaViewModel vm;
  final TextEditingController ctrl;

  @override
  Widget build(BuildContext context) {
    final g = vm.game;
    return Container(
      color: const Color(0xFF0D0F15),
      padding: const EdgeInsets.all(8),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          if (g.condition == ArenaCondition.coach)
            Container(
              padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
              margin: const EdgeInsets.only(bottom: 6),
              decoration: BoxDecoration(color: const Color(0xFF252833), border: Border.all(color: const Color(0xFF12141B), width: 2), borderRadius: BorderRadius.circular(8)),
              child: Text('PIP: ${g.helperTip}  (\$ ${g.helperCmd})', style: const TextStyle(color: Color(0xFFF2C230), fontSize: 11, fontWeight: FontWeight.w700)),
            ),
          Expanded(
            child: ListView(
              children: g.logs.reversed.take(12).toList().reversed.map((e) => Text(e.text, style: TextStyle(color: e.color, fontFamily: 'monospace', fontSize: 12))).toList(),
            ),
          ),
          Row(
            children: [
              const Text('\$ ', style: TextStyle(color: Color(0xFF6FBF73), fontWeight: FontWeight.w900, fontFamily: 'monospace')),
              Expanded(
                child: TextField(
                  controller: ctrl,
                  style: const TextStyle(color: Color(0xFFF3EFE6), fontFamily: 'monospace', fontSize: 13),
                  decoration: const InputDecoration(hintText: 'nmap -sV left', hintStyle: TextStyle(color: Color(0xFF9AA0AD)), isDense: true, border: InputBorder.none),
                  onSubmitted: (v) {
                    vm.submitCommand(v);
                    ctrl.clear();
                  },
                ),
              ),
              FilledButton(
                style: FilledButton.styleFrom(backgroundColor: const Color(0xFF6FBF73), foregroundColor: const Color(0xFF12141B)),
                onPressed: () {
                  vm.submitCommand(ctrl.text);
                  ctrl.clear();
                },
                child: const Text('RUN', style: TextStyle(fontWeight: FontWeight.w900)),
              ),
            ],
          ),
        ],
      ),
    );
  }
}

class _LobbyOverlay extends StatelessWidget {
  const _LobbyOverlay({required this.vm});
  final ArenaViewModel vm;

  @override
  Widget build(BuildContext context) {
    return Container(
      color: const Color(0xCC0E1016),
      alignment: Alignment.center,
      padding: const EdgeInsets.all(20),
      child: Container(
        constraints: const BoxConstraints(maxWidth: 420),
        padding: const EdgeInsets.all(20),
        decoration: BoxDecoration(color: const Color(0xFF252833), border: Border.all(color: const Color(0xFF12141B), width: 4), borderRadius: BorderRadius.circular(18)),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            const Text('CYBER CLASH', style: TextStyle(color: Color(0xFFF2C230), fontSize: 34, fontWeight: FontWeight.w900)),
            const SizedBox(height: 6),
            const Text('Flutter + Flame Engine Cyber Arena', style: TextStyle(color: Color(0xFF9AA0AD), fontSize: 13)),
            const SizedBox(height: 14),
            Wrap(
              spacing: 8,
              children: ArenaCondition.values.map((c) {
                final active = vm.selectedCondition == c;
                return ChoiceChip(
                  label: Text(c.name.toUpperCase()),
                  selected: active,
                  selectedColor: const Color(0xFFF2C230),
                  onSelected: (_) => vm.selectCondition(c),
                );
              }).toList(),
            ),
            const SizedBox(height: 16),
            SizedBox(
              width: double.infinity,
              child: FilledButton(
                style: FilledButton.styleFrom(backgroundColor: const Color(0xFF6FBF73), foregroundColor: const Color(0xFF12141B), padding: const EdgeInsets.symmetric(vertical: 14)),
                onPressed: vm.startMatch,
                child: const Text('▶ BATTLE NOW', style: TextStyle(fontWeight: FontWeight.w900, fontSize: 18)),
              ),
            ),
            const SizedBox(height: 10),
            OutlinedButton(
              onPressed: vm.openOnboarding,
              style: OutlinedButton.styleFrom(foregroundColor: const Color(0xFFF2C230)),
              child: const Text('HOW TO PLAY (ONBOARDING)'),
            ),
          ],
        ),
      ),
    );
  }
}

class _OnboardingOverlay extends StatelessWidget {
  const _OnboardingOverlay({required this.vm});
  final ArenaViewModel vm;

  @override
  Widget build(BuildContext context) {
    final (step, cmd, body) = ArenaViewModel.onboardingSteps[vm.onboardingStep];
    return Container(
      color: const Color(0xDD0E1016),
      alignment: Alignment.center,
      padding: const EdgeInsets.all(20),
      child: Container(
        constraints: const BoxConstraints(maxWidth: 420),
        padding: const EdgeInsets.all(20),
        decoration: BoxDecoration(color: const Color(0xFF252833), border: Border.all(color: const Color(0xFF12141B), width: 4), borderRadius: BorderRadius.circular(18)),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(step, style: const TextStyle(color: Color(0xFFF2C230), fontWeight: FontWeight.w900)),
            const SizedBox(height: 8),
            Text('\$ $cmd', style: const TextStyle(color: Color(0xFF6FBF73), fontFamily: 'monospace', fontSize: 15, fontWeight: FontWeight.w900)),
            const SizedBox(height: 8),
            Text(body, style: const TextStyle(color: Color(0xFFF3EFE6), fontSize: 14)),
            const SizedBox(height: 16),
            Row(
              mainAxisAlignment: MainAxisAlignment.end,
              children: [
                TextButton(onPressed: vm.closeOnboarding, child: const Text('SKIP')),
                const SizedBox(width: 8),
                FilledButton(
                  style: FilledButton.styleFrom(backgroundColor: const Color(0xFF6FBF73), foregroundColor: const Color(0xFF12141B)),
                  onPressed: vm.nextOnboarding,
                  child: Text(vm.onboardingStep == 3 ? 'PLAY' : 'NEXT'),
                ),
              ],
            ),
          ],
        ),
      ),
    );
  }
}
