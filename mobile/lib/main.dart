import 'package:flutter/material.dart';
import 'features/arena/arena_view.dart';
import 'features/arena/arena_view_model.dart';

void main() => runApp(const CyberClashApp());

/// Composition root: builds the view-model and hands it to the arena.
class CyberClashApp extends StatelessWidget {
  const CyberClashApp({super.key});

  @override
  Widget build(BuildContext context) => MaterialApp(
        title: 'Cyber Clash',
        debugShowCheckedModeBanner: false,
        home: ArenaView(viewModel: ArenaViewModel()),
      );
}
