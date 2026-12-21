// "Agregar banco o app" and the added apps' rows in "Captura automática" (spec 2026-12-07, 5.1).
// Invented apps.
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:wambito/capture_auto/capture_apps.dart';
import 'package:wambito/capture_auto/capture_platform.dart';

import '../settings/harness.dart';
import 'fakes.dart';

Future<(FakeCaptureAppsPlatform, FakeAutoCapturePlatform)> _pump(
  WidgetTester t, {
  Set<String> added = const {},
  bool access = true,
}) async {
  final apps = FakeCaptureAppsPlatform(
    installedApps: const [
      (package: 'com.example.bank', label: 'Banco Ejemplo', on: false),
      (package: 'com.example.wallet', label: 'Billetera', on: false),
      (package: 'com.revolut.revolut', label: 'Revolut', on: false),
      (package: 'pt.sibs.android.mbway', label: 'MB WAY', on: false),
    ],
  )..addedPackages.addAll(added);
  final capture = FakeAutoCapturePlatform(access: access);
  await pumpSettingsApp(
    t,
    location: '/settings/capture',
    overrides: [
      autoCapturePlatformProvider.overrideWithValue(capture),
      captureAppsPlatformProvider.overrideWithValue(apps),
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
    // The banks listed from the start are not offered again.
    expect(find.byKey(const Key('autoCapture.add.com.revolut.revolut')), findsNothing);
    expect(find.byKey(const Key('autoCapture.add.pt.sibs.android.mbway')), findsNothing);
    expect(find.text('Otras apps de tu teléfono'), findsOneWidget);
    await t.tap(find.byKey(const Key('autoCapture.add.com.example.bank')));
    await t.pumpAndSettle();
    expect(find.text('Agregar Banco Ejemplo'), findsOneWidget);
    expect(find.textContaining('lo enviará solo si dices que sí'), findsOneWidget);
    expect(apps.addedPackages, isEmpty);
    await t.tap(find.byKey(const Key('autoCapture.add.confirm')));
    await t.pumpAndSettle();
    expect(apps.addedPackages, {'com.example.bank'});
    expect(find.byKey(const Key('autoCapture.app.com.example.bank')), findsOneWidget);
    expect(find.text('Listo: Wambi anotará tus pagos de Banco Ejemplo.'), findsOneWidget);
  });

  testWidgets('without access, adding asks for Android\'s permission with its own sheet', (
    t,
  ) async {
    final (_, capture) = await _pump(t, access: false);
    await _tap(t, const Key('autoCapture.addApp'));
    await t.tap(find.byKey(const Key('autoCapture.add.com.example.bank')));
    await t.pumpAndSettle();
    await t.tap(find.byKey(const Key('autoCapture.add.confirm')));
    await t.pumpAndSettle();
    expect(find.text('Falta un permiso de Android'), findsOneWidget);
    await t.tap(find.byKey(const Key('autoCapture.access.go')));
    await t.pumpAndSettle();
    expect(capture.calls, contains('openAccessSettings'));
  });

  testWidgets('«Más sobre privacidad» says what stays and what leaves', (t) async {
    await _pump(t);
    await _tap(t, const Key('autoCapture.addApp'));
    await t.tap(find.byKey(const Key('autoCapture.add.com.example.bank')));
    await t.pumpAndSettle();
    await t.tap(find.byKey(const Key('autoCapture.add.privacy')));
    await t.pumpAndSettle();
    expect(find.text('Los montos y saldos nunca salen de tu teléfono.'), findsOneWidget);
  });

  testWidgets('MB WAY is listed off from the start; its switch adds it', (t) async {
    final (apps, _) = await _pump(t);
    const row = Key('autoCapture.app.pt.sibs.android.mbway');
    await t.scrollUntilVisible(find.byKey(row), 300, scrollable: find.byType(Scrollable).first);
    expect(find.descendant(of: find.byKey(row), matching: find.text('Apagada')), findsOneWidget);
    await _tap(t, row);
    expect(apps.addedPackages, {'pt.sibs.android.mbway'});
    expect(find.descendant(of: find.byKey(row), matching: find.text('Activa')), findsOneWidget);
    await _tap(t, row);
    expect(apps.paused, {'pt.sibs.android.mbway'});
  });

  testWidgets('an added app pauses with its switch and stays in the list', (t) async {
    final (apps, _) = await _pump(t, added: {'com.example.bank'});
    const row = Key('autoCapture.app.com.example.bank');
    await _tap(t, row);
    expect(apps.paused, {'com.example.bank'});
    expect(find.descendant(of: find.byKey(row), matching: find.text('Apagada')), findsOneWidget);
    expect(apps.addedPackages, {'com.example.bank'});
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

  testWidgets('a known bank has a trash too: removed, it waits in «Wambi ya las conoce»', (
    t,
  ) async {
    final (apps, capture) = await _pump(t);
    capture.sources.add('revolut');
    await _tap(t, const Key('autoCapture.revolut.remove'));
    expect(find.text('¿Quitar Revolut?'), findsOneWidget);
    await t.tap(find.byKey(const Key('autoCapture.remove.confirm')));
    await t.pumpAndSettle();
    expect(capture.sources, isNot(contains('revolut')));
    expect(apps.hiddenPackages, {'com.revolut.revolut'});
    expect(find.byKey(const Key('autoCapture.revolut')), findsNothing);

    await _tap(t, const Key('autoCapture.addApp'));
    expect(find.text('Wambi ya las conoce'), findsOneWidget);
    await t.tap(find.byKey(const Key('autoCapture.add.com.revolut.revolut')));
    await t.pumpAndSettle();
    await t.tap(find.byKey(const Key('autoCapture.add.confirm')));
    await t.pumpAndSettle();
    expect(apps.hiddenPackages, isEmpty);
    expect(capture.sources, contains('revolut'));
    expect(find.byKey(const Key('autoCapture.revolut')), findsOneWidget);
  });

  testWidgets('MB WAY\'s trash removes it from the list and from what Wambi reads', (t) async {
    final (apps, _) = await _pump(t, added: {'pt.sibs.android.mbway'});
    await _tap(t, const Key('autoCapture.app.pt.sibs.android.mbway.remove'));
    await t.tap(find.byKey(const Key('autoCapture.remove.confirm')));
    await t.pumpAndSettle();
    expect(apps.addedPackages, isEmpty);
    expect(apps.hiddenPackages, {'pt.sibs.android.mbway'});
    expect(find.byKey(const Key('autoCapture.app.pt.sibs.android.mbway')), findsNothing);
  });
}
