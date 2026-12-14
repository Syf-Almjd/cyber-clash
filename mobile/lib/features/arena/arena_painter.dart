import 'dart:math';
import 'package:flutter/material.dart';
import 'arena_models.dart';

void paintArena(Canvas canvas, double width, double height, List<CyberTower> towers, List<CyberUnit> units) {
  const arenaW = 540.0;
  const arenaH = 780.0;
  const riverY = 390.0;
  const leftX = 135.0;
  const rightX = 405.0;

  final scale = min(width / arenaW, height / arenaH);
  final ox = (width - arenaW * scale) / 2;
  final oy = (height - arenaH * scale) / 2;

  canvas.save();
  canvas.translate(ox, oy);
  canvas.scale(scale);

  for (var ty = 0; ty < 22; ty++) {
    for (var tx = 0; tx < 15; tx++) {
      final red = ty * 36 < riverY;
      final alt = (tx + ty).isEven;
      final color = red
          ? (alt ? const Color(0xFF5B3A3C) : const Color(0xFF633F41))
          : (alt ? const Color(0xFF2D4D60) : const Color(0xFF335669));
      canvas.drawRect(Rect.fromLTWH(tx * 36, ty * 36, 36, 36), Paint()..color = color);
    }
  }
  canvas.drawRect(const Rect.fromLTWH(0, riverY - 20, arenaW, 40), Paint()..color = const Color(0xFF1F6E9C));
  for (final bx in [leftX, rightX]) {
    final rect = Rect.fromCenter(center: Offset(bx, riverY), width: 76, height: 48);
    canvas.drawRect(rect, Paint()..color = const Color(0xFFC9A96E));
    canvas.drawRect(rect, Paint()..color = const Color(0xFF12141B)..style = PaintingStyle.stroke..strokeWidth = 4);
  }

  for (final t in towers) {
    if (t.destroyed) continue;
    final rect = Rect.fromCenter(center: Offset(t.x, t.y), width: t.radius * 1.8, height: t.radius * 2.1);
    canvas.drawRRect(RRect.fromRectAndRadius(rect, const Radius.circular(6)), Paint()..color = t.isBlue ? const Color(0xFF4A90D9) : const Color(0xFFE5533D));
    canvas.drawRRect(RRect.fromRectAndRadius(rect, const Radius.circular(6)), Paint()..color = const Color(0xFF12141B)..style = PaintingStyle.stroke..strokeWidth = 3.5);
    final badgeRect = Rect.fromCenter(center: Offset(t.x, t.y), width: 44, height: 18);
    canvas.drawRRect(RRect.fromRectAndRadius(badgeRect, const Radius.circular(4)), Paint()..color = t.weaknessKnown ? t.weakness.color : const Color(0xFF8B93A1));
    final tp = TextPainter(
      text: TextSpan(text: t.weaknessKnown ? t.weakness.label : '???', style: const TextStyle(color: Color(0xFF12141B), fontWeight: FontWeight.w900, fontSize: 10)),
      textDirection: TextDirection.ltr,
    )..layout();
    tp.paint(canvas, Offset(t.x - tp.width / 2, t.y - tp.height / 2));
  }

  final ink = Paint()..color = const Color(0xFF12141B)..style = PaintingStyle.stroke..strokeWidth = 3;
  for (final u in units) {
    canvas.drawCircle(Offset(u.x, u.y), 13, Paint()..color = u.color);
    canvas.drawCircle(Offset(u.x, u.y), 13, ink);
  }
  canvas.restore();
}

