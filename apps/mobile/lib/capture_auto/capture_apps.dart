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

/// What Wambi learned on this phone (debug builds only): its templates per app, the notices still
/// waiting for an answer (masked) and how many shapes were answered «No enviar».
typedef Learned = ({
  List<({CaptureApp app, String pattern, String kind})> templates,
  List<({CaptureApp app, String masked})> waiting,
  int refused,
});

abstract interface class CaptureAppsPlatform {
  /// The apps added, by name.
  Future<List<CaptureApp>> added();

  /// The phone's launchable apps, by name.
  Future<List<CaptureApp>> installed();

  Future<void> add(String package);

  Future<void> remove(String package);

  Future<Learned> learned();

  /// «Olvidar»: drops one template; the next notice of its shape asks again.
  Future<void> forget(String package, String pattern);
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
  Future<Learned> learned() async {
    CaptureApp app(Map<Object?, Object?> m) =>
        (package: m['package'] as String? ?? '', label: m['label'] as String? ?? '');
    try {
      final raw = await _channel.invokeMethod<Map<Object?, Object?>>('learned') ?? const {};
      List<Map<Object?, Object?>> list(String key) => [
        ...(raw[key] as List<Object?>? ?? const []).whereType<Map<Object?, Object?>>(),
      ];
      return (
        templates: [
          for (final m in list('templates'))
            (app: app(m), pattern: m['pattern'] as String? ?? '', kind: m['kind'] as String? ?? ''),
        ],
        waiting: [
          for (final m in list('waiting')) (app: app(m), masked: m['masked'] as String? ?? ''),
        ],
        refused: raw['refused'] as int? ?? 0,
      );
    } on MissingPluginException {
      return (
        templates: const <({CaptureApp app, String pattern, String kind})>[],
        waiting: const <({CaptureApp app, String masked})>[],
        refused: 0,
      );
    } on PlatformException {
      return (
        templates: const <({CaptureApp app, String pattern, String kind})>[],
        waiting: const <({CaptureApp app, String masked})>[],
        refused: 0,
      );
    }
  }

  @override
  Future<void> forget(String package, String pattern) async {
    try {
      await _channel.invokeMethod<void>('forget', {'package': package, 'pattern': pattern});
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

/// «Lo que Wambi aprendió» (plan 0.12): debug builds only, in Spanish, never leaves the phone.
Future<void> showLearned(BuildContext context, CaptureAppsPlatform platform) async {
  final learned = await platform.learned();
  if (!context.mounted) return;
  final colors = context.lkColors;
  final small = LkText.body.copyWith(color: colors.inkMuted);
  await LkSheet.show<void>(
    context,
    title: 'Lo que Wambi aprendió',
    children: [
      Padding(
        padding: const EdgeInsets.only(top: WambitoTokens.space3),
        child: StatefulBuilder(
          builder: (context, setState) => Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            spacing: WambitoTokens.space2,
            children: [
              Text('Plantillas', style: LkText.body.copyWith(fontWeight: FontWeight.w700)),
              if (learned.templates.isEmpty) Text('Ninguna todavía', style: small),
              for (final t in learned.templates)
                SettingsRow(
                  key: Key('learned.${t.app.package}.${t.pattern.hashCode}'),
                  icon: LkIcon(LkIconName.coin, size: 20, color: colors.inkMuted),
                  title: '${t.app.label} · ${t.kind}',
                  line: t.pattern,
                  trailing: RowTrash(
                    label: 'Olvidar',
                    buttonKey: Key('learned.${t.app.package}.${t.pattern.hashCode}.forget'),
                    onTap: () async {
                      await platform.forget(t.app.package, t.pattern);
                      setState(() => learned.templates.remove(t));
                    },
                  ),
                ),
              Text('Esperando respuesta', style: LkText.body.copyWith(fontWeight: FontWeight.w700)),
              if (learned.waiting.isEmpty) Text('Ninguno', style: small),
              for (final w in learned.waiting) Text('${w.app.label}: ${w.masked}', style: small),
              Text('Avisos con «No enviar»: ${learned.refused}', style: small),
            ],
          ),
        ),
      ),
    ],
  );
}
