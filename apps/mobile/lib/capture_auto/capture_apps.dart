// The apps Wambi reads besides the built-in ones (spec 2026-12-07, 5.1 screens 1 to 3): the added
// ones in "Captura automática", "Agregar banco o app" and its confirm sheet, "¿Quitar …?". Android
// only (`wambito/capture_apps`, CaptureAppsChannel.kt): where the channel is missing the lists are
// empty and nothing is drawn.
import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../l10n/app_localizations.dart';
import '../settings/settings_parts.dart';
import '../theme/text_styles.dart';
import '../theme/tokens.g.dart';
import '../ui/lk_icons.dart';
import '../ui/lk_theme.dart';
import '../ui/press_button.dart';
import '../ui/sheet.dart';
import '../ui/web_text_field.dart';

/// An app on the phone, by its package and the name the phone gives it.
typedef CaptureApp = ({String package, String label});

abstract interface class CaptureAppsPlatform {
  /// The apps added, by name.
  Future<List<CaptureApp>> added();

  /// The phone's launchable apps, by name.
  Future<List<CaptureApp>> installed();

  Future<void> add(String package);

  Future<void> remove(String package);
}

class ChannelCaptureAppsPlatform implements CaptureAppsPlatform {
  const ChannelCaptureAppsPlatform();

  static const _channel = MethodChannel('wambito/capture_apps');

  Future<List<CaptureApp>> _list(String method) async {
    try {
      final raw = await _channel.invokeMethod<List<Object?>>(method) ?? const [];
      return [
        for (final item in raw.whereType<Map<Object?, Object?>>())
          if (item['package'] case final String package)
            (package: package, label: item['label'] as String? ?? package),
      ];
    } on MissingPluginException {
      return const [];
    } on PlatformException {
      return const [];
    }
  }

  Future<void> _call(String method, String package) async {
    try {
      await _channel.invokeMethod<void>(method, {'package': package});
    } on MissingPluginException {
      return;
    } on PlatformException {
      return;
    }
  }

  @override
  Future<List<CaptureApp>> added() => _list('added');

  @override
  Future<List<CaptureApp>> installed() => _list('installed');

  @override
  Future<void> add(String package) => _call('add', package);

  @override
  Future<void> remove(String package) => _call('remove', package);
}

final captureAppsPlatformProvider = Provider<CaptureAppsPlatform>(
  (ref) => const ChannelCaptureAppsPlatform(),
);

/// "¿Quitar Nequi?": whether the person said "Quitar".
Future<bool> confirmRemoveApp(BuildContext context, CaptureApp app) async {
  final l10n = AppLocalizations.of(context);
  final colors = context.lkColors;
  final remove = await LkSheet.show<bool>(
    context,
    title: l10n.autoCaptureRemoveTitle(app.label),
    children: [
      Padding(
        padding: const EdgeInsets.only(top: WambitoTokens.space3),
        child: Text(l10n.autoCaptureRemoveBody, style: LkText.body.copyWith(color: colors.ink)),
      ),
    ],
    footer: [
      Builder(
        builder: (context) => PressButton.text(
          l10n.autoCaptureRemoveButton,
          key: const Key('autoCapture.remove.confirm'),
          tone: PressTone.danger,
          expanded: true,
          onPressed: () => Navigator.of(context).pop(true),
        ),
      ),
      Builder(
        builder: (context) => PressButton.text(
          l10n.cancel,
          key: const Key('autoCapture.remove.cancel'),
          tone: PressTone.secondary,
          expanded: true,
          onPressed: () => Navigator.of(context).pop(false),
        ),
      ),
    ],
  );
  return remove ?? false;
}

/// "Agregar banco": the phone's apps not added yet ([skip]: added, or read by a built-in parser),
/// a search, and one tap to the confirm sheet. The app the person added, or null.
Future<CaptureApp?> pickAppToAdd(
  BuildContext context,
  CaptureAppsPlatform platform, {
  required Set<String> skip,
}) async {
  final apps = [
    for (final app in await platform.installed())
      if (!skip.contains(app.package)) app,
  ];
  if (!context.mounted) return null;
  final picked = await LkSheet.show<CaptureApp>(
    context,
    title: AppLocalizations.of(context).autoCaptureAddTitle,
    children: [_AppPicker(apps: apps)],
  );
  if (picked == null || !context.mounted) return null;
  // shortcut: every app is new to Wambi until the shared templates exist (phase 3).
  final yes = await _confirmAdd(context, picked);
  if (!yes) return null;
  await platform.add(picked.package);
  return picked;
}

Future<bool> _confirmAdd(BuildContext context, CaptureApp app) async {
  final l10n = AppLocalizations.of(context);
  final colors = context.lkColors;
  final style = LkText.body.copyWith(color: colors.ink);
  final add = await LkSheet.show<bool>(
    context,
    title: l10n.autoCaptureAddConfirm(app.label),
    children: [
      Padding(
        padding: const EdgeInsets.only(top: WambitoTokens.space3),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          spacing: WambitoTokens.space3,
          children: [
            Text(l10n.autoCaptureAddEncrypted, style: style),
            Text(l10n.autoCaptureAddAmounts, style: style),
            Text(l10n.autoCaptureAddFirst, style: style),
          ],
        ),
      ),
    ],
    footer: [
      Builder(
        builder: (context) => PressButton.text(
          l10n.autoCaptureAddButton,
          key: const Key('autoCapture.add.confirm'),
          expanded: true,
          onPressed: () => Navigator.of(context).pop(true),
        ),
      ),
    ],
  );
  return add ?? false;
}

class _AppPicker extends StatefulWidget {
  const _AppPicker({required this.apps});

  final List<CaptureApp> apps;

  @override
  State<_AppPicker> createState() => _AppPickerState();
}

class _AppPickerState extends State<_AppPicker> {
  final _query = TextEditingController();
  final _focus = FocusNode();

  @override
  void dispose() {
    _query.dispose();
    _focus.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    final colors = context.lkColors;
    final query = _query.text.trim().toLowerCase();
    final shown = [
      for (final app in widget.apps)
        if (query.isEmpty || app.label.toLowerCase().contains(query)) app,
    ];
    return Padding(
      padding: const EdgeInsets.only(top: WambitoTokens.space3),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        spacing: WambitoTokens.space3,
        children: [
          WebTextField(
            controller: _query,
            focusNode: _focus,
            fieldKey: const Key('autoCapture.add.search'),
            label: l10n.autoCaptureAddSearch,
            placeholder: l10n.autoCaptureAddSearch,
            leading: LkIcon(LkIconName.search, size: 18, color: colors.inkMuted),
            onChanged: (_) => setState(() {}),
          ),
          if (shown.isEmpty)
            Text(l10n.autoCaptureAddNone, style: LkText.body.copyWith(color: colors.inkMuted)),
          for (final app in shown)
            SettingsRow(
              key: Key('autoCapture.add.${app.package}'),
              icon: LkIcon(LkIconName.coin, size: 20, color: colors.inkMuted),
              title: app.label,
              trailing: const RowChevron(),
              onTap: () => Navigator.of(context).pop(app),
            ),
        ],
      ),
    );
  }
}
