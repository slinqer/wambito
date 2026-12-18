// "Agregar banco o app" and the added apps' rows in "Captura automática" (spec 2026-12-07, 5.1).
// Invented apps.
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:wambito/capture_auto/capture_apps.dart';
import 'package:wambito/capture_auto/capture_platform.dart';
import 'package:wambito/settings/settings_screen.dart' show debugToolsProvider;

import '../settings/harness.dart';
import 'fakes.dart';

Future<(FakeCaptureAppsPlatform, FakeAutoCapturePlatform)> _pump(
  WidgetTester t, {
  Set<String> added = const {},
  bool debug = false,
}) async {
  final apps = FakeCaptureAppsPlatform(
    installedApps: const [
      (package: 'com.example.bank', label: 'Banco Ejemplo'),
      (package: 'com.example.wallet', label: 'Billetera'),
      (package: 'com.revolut.revolut', label: 'Revolut'),
    ],
  )..addedPackages.addAll(added);
  final capture = FakeAutoCapturePlatform(access: true);
  await pumpSettingsApp(
    t,
    location: '/settings/capture',
    overrides: [
      autoCapturePlatformProvider.overrideWithValue(capture),
      captureAppsPlatformProvider.overrideWithValue(apps),
      if (debug) debugToolsProvider.overrideWithValue(true),
    ],
  );
  return (apps, capture);
}

Future<void> _tap(WidgetTester t, Key key) async {
  await t.scrollUntilVisible(find.byKey(key), 300, scrollable: find.byType(Scrollable).first);
  await t.pumpAndSettle();
  await t.tap(find.byKey(key));
  await t.pumpAndSettle();
}

void main() {
  testWidgets('an app is added in two taps, after the sheet says what leaves the phone', (t) async {
    final (apps, _) = await _pump(t);
    await _tap(t, const Key('autoCapture.addApp'));
    // Built-in sources keep their own switches: they are not offered again.
    expect(find.byKey(const Key('autoCapture.add.com.revolut.revolut')), findsNothing);
    await t.tap(find.byKey(const Key('autoCapture.add.com.example.bank')));
    await t.pumpAndSettle();
    expect(find.text('Agregar Banco Ejemplo'), findsOneWidget);
    expect(find.textContaining('lo enviará solo si dices que sí'), findsOneWidget);
    expect(apps.addedPackages, isEmpty);
    await t.tap(find.byKey(const Key('autoCapture.add.confirm')));
    await t.pumpAndSettle();
    expect(apps.addedPackages, {'com.example.bank'});
    expect(find.byKey(const Key('autoCapture.app.com.example.bank')), findsOneWidget);
  });

  testWidgets('the search narrows the apps by name', (t) async {
    await _pump(t);
    await _tap(t, const Key('autoCapture.addApp'));
    await t.enterText(find.byType(EditableText), 'bille');
    await t.pumpAndSettle();
    expect(find.byKey(const Key('autoCapture.add.com.example.wallet')), findsOneWidget);
    expect(find.byKey(const Key('autoCapture.add.com.example.bank')), findsNothing);
  });

  testWidgets('the trash asks «¿Quitar …?» and removes only after Quitar', (t) async {
    final (apps, _) = await _pump(t, added: {'com.example.bank'});
    await _tap(t, const Key('autoCapture.app.com.example.bank.remove'));
    expect(find.text('¿Quitar Banco Ejemplo?'), findsOneWidget);
    await t.tap(find.byKey(const Key('autoCapture.remove.cancel')));
    await t.pumpAndSettle();
    expect(apps.addedPackages, {'com.example.bank'});
    await _tap(t, const Key('autoCapture.app.com.example.bank.remove'));
    await t.tap(find.byKey(const Key('autoCapture.remove.confirm')));
    await t.pumpAndSettle();
    expect(apps.addedPackages, isEmpty);
    expect(find.byKey(const Key('autoCapture.app.com.example.bank')), findsNothing);
  });

  testWidgets('«Lo que Wambi aprendió» is in debug builds only, and forgets a template', (t) async {
    await _pump(t);
    expect(find.byKey(const Key('autoCapture.learned')), findsNothing);
    await t.pumpWidget(const SizedBox());
    final (apps, _) = await _pump(t, debug: true);
    const app = (package: 'com.example.bank', label: 'Banco Ejemplo');
    apps.templates.add((app: app, pattern: 'Compraste {amount} en {merchant}', kind: 'expense'));
    await _tap(t, const Key('autoCapture.learned'));
    expect(find.text('Compraste {amount} en {merchant}'), findsOneWidget);
    final forget = find.byKey(
      Key('learned.com.example.bank.${'Compraste {amount} en {merchant}'.hashCode}.forget'),
    );
    await t.tap(forget);
    await t.pumpAndSettle();
    expect(apps.templates, isEmpty);
    expect(find.text('Compraste {amount} en {merchant}'), findsNothing);
  });
}
