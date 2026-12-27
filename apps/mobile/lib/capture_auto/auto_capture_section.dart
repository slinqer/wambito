// "Captura automática" in Settings (spec sections 2.1 and 4): one switch row per source (its logo,
// "Activa" / "Apagada"), the state of Android's notification access and, when it is missing, how to
// grant it (the light `SettingsGroup`, spec 2026-11-22). On the iPhone (spec
// 2026-11-22-ios-wallet-capture-design.md, 3.4) the one row is Apple Pay ("Configurada" / "Sin
// configurar"), with "Configurar en Atajos" and "Probar". Where the `wambito/capture` channel does
// not exist the section is not drawn.
import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../feedback/stored_flag.dart';
import '../l10n/app_localizations.dart';
import '../notices/notice_platform.dart';
import '../settings/settings_parts.dart';
import '../settings/url_opener.dart';
import '../theme/text_styles.dart';
import '../theme/tokens.g.dart';
import '../ui/css_text.dart';
import '../ui/lk_brand_logo.dart';
import '../ui/lk_icons.dart';
import '../ui/lk_theme.dart';
import '../ui/press_button.dart';
import '../ui/sheet.dart';
import '../ui/toast.dart';
import 'capture_apps.dart';
import 'capture_platform.dart';
import 'how_capture_works.dart';
import 'wallet_setup.dart';

/// Whether the steps were already shown before a switch on (the first switch on shows them, once).
class AutoCaptureExplained extends StoredFlag {
  @override
  FlagStore get store => ref.read(flagStoreProvider('setting.capture.explained'));

  @override
  bool get initial => false;
}

final autoCaptureExplainedProvider = NotifierProvider<AutoCaptureExplained, bool>(
  AutoCaptureExplained.new,
);

class AutoCaptureSection extends ConsumerStatefulWidget {
  const AutoCaptureSection({super.key});

  @override
  ConsumerState<AutoCaptureSection> createState() => _AutoCaptureSectionState();
}

class _AutoCaptureSectionState extends ConsumerState<AutoCaptureSection>
    with WidgetsBindingObserver {
  AutoCaptureStatus? _status;

  /// Android: the account learns to read new notices ([CaptureAppsPlatform.templates]). Without it
  /// the section lists the built-in sources only.
  bool _templates = false;

  /// Android: the apps added besides the built-in sources.
  List<CaptureApp> _apps = const [];

  /// Android: the listed banks removed from the list.
  Set<String> _hidden = const {};

  /// The person tried to grant access from here (the "¿No te deja?" link shows after that).
  bool _tried = false;

  /// iPhone: Apple Pay was switched off here (the row to remove the automation shows).
  bool _turnedOff = false;

  AutoCapturePlatform get _platform => ref.read(autoCapturePlatformProvider);

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addObserver(this);
    unawaited(_refresh());
  }

  @override
  void dispose() {
    WidgetsBinding.instance.removeObserver(this);
    super.dispose();
  }

  @override
  void didChangeAppLifecycleState(AppLifecycleState state) {
    if (state == AppLifecycleState.resumed) unawaited(_refresh());
  }

  Future<void> _refresh() async {
    final status = await _platform.status();
    final android = status?.iosMajor == null;
    final templates = android && await _apps$.templates();
    final apps = templates ? await _apps$.added() : const <CaptureApp>[];
    final hidden = templates ? await _apps$.hidden() : const <String>{};
    if (mounted) {
      setState(() {
        _status = status;
        _templates = templates;
        _apps = apps;
        _hidden = hidden;
      });
    }
  }

  CaptureAppsPlatform get _apps$ => ref.read(captureAppsPlatformProvider);

  /// The packages the built-in sources read, by wire: their rows show the app's own icon.
  static const _packages = {
    'revolut': 'com.revolut.revolut',
    'google_wallet': 'com.google.android.apps.walletnfcrel',
    'activobank': 'wit.android.bcpBankingApp.activoBank',
  };

  /// Banks listed from the start, off, beside the built-in ones, though Wambi has no parser for
  /// them: switching one on adds it.
  // shortcut: a fixed list; the shared templates (phase 3) decide which banks Wambi knows.
  static const _suggested = [(package: 'pt.sibs.android.mbway', label: 'MB WAY')];

  bool _isOn(String package) => _apps.any((app) => app.package == package && app.on);

  /// Android's access, asked with its own sheet first when missing.
  Future<void> _ensureAccess() async {
    if (_status?.access != false) return;
    if (await askNotificationAccess(context) && mounted) await _openAccess();
  }

  /// The banks listed from the start: the built-in sources ([wire]) and [_suggested].
  List<({String package, String label, String? wire})> _listed(AutoCaptureStatus status) => [
    for (final source in status.offered)
      if (_packages[source.wire] case final package?)
        (package: package, label: source.label, wire: source.wire),
    for (final bank in _suggested) (package: bank.package, label: bank.label, wire: null),
  ];

  Future<void> _addApp() async {
    final status = _status;
    if (status == null) return;
    final toasts = ToastHost.of(context);
    final l10n = AppLocalizations.of(context);
    final listed = _listed(status);
    final added = await pickAppToAdd(
      context,
      _apps$,
      known: [
        for (final bank in listed)
          if (_hidden.contains(bank.package)) (package: bank.package, label: bank.label, on: false),
      ],
      skip: {for (final bank in listed) bank.package, for (final app in _apps) app.package},
    );
    if (added == null || !mounted) return;
    final known = listed.where((bank) => bank.package == added.package).firstOrNull;
    if (known != null) await _apps$.setHidden(known.package, false);
    if (known?.wire case final wire?) {
      await _platform.setSource(wire, true);
    } else {
      await _apps$.add(added.package);
    }
    await _refresh();
    if (!mounted) return;
    await _ensureAccess();
    toasts.say(l10n.autoCaptureAdded(added.label));
  }

  /// An added app's switch, or a listed bank's: on adds it when it is not added yet.
  Future<void> _toggleApp(String package, bool on) async {
    if (on && !_apps.any((app) => app.package == package)) {
      await _apps$.add(package);
    } else {
      await _apps$.setOn(package, on);
    }
    await _refresh();
    if (on && mounted) await _ensureAccess();
  }

  Future<void> _removeApp(CaptureApp app) async {
    if (!await confirmRemoveApp(context, app)) return;
    await _apps$.remove(app.package);
    await _refresh();
  }

  /// A listed bank's trash: off, and out of the list until it is added back.
  Future<void> _removeListed(({String package, String label, String? wire}) bank) async {
    final app = (package: bank.package, label: bank.label, on: false);
    if (!await confirmRemoveApp(context, app)) return;
    if (bank.wire case final wire?) {
      await _platform.setSource(wire, false);
    } else {
      await _apps$.remove(bank.package);
    }
    await _apps$.setHidden(bank.package, true);
    await _refresh();
  }

  Future<void> _openAccess() async {
    _tried = true;
    await _platform.openAccessSettings();
    if (mounted) setState(() {});
  }

  Future<void> _toggle(CaptureSource source, bool on) async {
    final iosMajor = _status?.iosMajor;
    final shortcutUrl = ref.read(walletShortcutUrlProvider);
    final install = iosMajor != null && walletInstallable(iosMajor, shortcutUrl);
    var explainedNow = false;
    if (on) {
      final explained = ref.read(autoCaptureExplainedProvider.notifier);
      await explained.ready;
      if (!mounted) return;
      if (!ref.read(autoCaptureExplainedProvider)) {
        final go = await showHowCaptureWorks(
          context,
          askAccess: true,
          iphone: iosMajor != null,
          installShortcut: install,
          learns: _templates,
        );
        if (!go || !mounted) return;
        await explained.set(true);
        explainedNow = true;
      }
    }
    await _platform.setSource(source.wire, on);
    _turnedOff = !on && iosMajor != null;
    await _refresh();
    if (iosMajor != null) {
      // The iPhone has no access to grant: the automation is what makes it work.
      if (!explainedNow || !mounted) return;
      if (install) {
        // Straight to Shortcuts; what is left waits here for the return.
        unawaited(ref.read(urlOpenerProvider).open(Uri.parse(shortcutUrl)));
        await showWalletFinish(context);
      } else {
        await showWalletSetup(context, iosMajor: iosMajor, shortcutUrl: shortcutUrl);
      }
      return;
    }
    if (on && _status?.access == false) await _openAccess();
  }

  /// "Probar": the notification a payment brings, with an invented one; nothing is saved.
  Future<void> _test() async {
    final l10n = AppLocalizations.of(context);
    final toasts = ToastHost.of(context);
    // Asked first, so the sample shows the first time too.
    final notices = await ref.read(noticePlatformProvider).permission();
    final allowed =
        notices == NoticePermission.granted ||
        (notices == NoticePermission.askable &&
            await ref.read(noticePlatformProvider).requestPermission());
    final posted = await _platform.testCapture(
      l10n.autoCaptureTestNotice(l10n.autoCaptureTestMerchant, l10n.autoCaptureHowOtherExpenses),
    );
    if (!mounted) return;
    toasts.say(posted && allowed ? l10n.autoCaptureTestSent : l10n.autoCaptureTestNoNotices);
  }

  Future<void> _showSteps() async {
    final l10n = AppLocalizations.of(context);
    final colors = context.lkColors;
    await LkSheet.show<void>(
      context,
      title: l10n.autoCaptureStepsTitle,
      children: [
        Padding(
          padding: const EdgeInsets.only(top: WambitoTokens.space3),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            spacing: WambitoTokens.space4,
            children: [
              CssParagraph(l10n.autoCaptureSteps, style: LkText.body.copyWith(color: colors.ink)),
              PressButton.text(
                l10n.autoCaptureOpenInfo,
                key: const Key('autoCapture.openInfo'),
                onPressed: () => unawaited(_platform.openAppInfo()),
              ),
            ],
          ),
        ),
      ],
    );
  }

  /// The app's own icon when [package] is set (Android), else [fallback].
  Widget _icon(String? package, Widget fallback) =>
      package == null ? fallback : AppIcon(package, size: 24, fallback: fallback);

  @override
  Widget build(BuildContext context) {
    final status = _status;
    if (status == null) return const SizedBox.shrink();
    final l10n = AppLocalizations.of(context);
    final colors = context.lkColors;
    final tint = colors.inkMuted;
    final missing = (status.anyOn || _apps.any((app) => app.on)) && !status.access;
    final listed = {for (final app in _suggested) app.package};
    final iosMajor = status.iosMajor;
    return SettingsGroup(
      key: const Key('settings.card.autoCapture'),
      head: SettingsGroupHead(
        icon: LkIcon(LkIconName.wand, size: 22, color: colors.brand),
        title: l10n.autoCaptureTitle,
        line: iosMajor != null ? l10n.autoCaptureIosLead : l10n.autoCaptureLead,
      ),
      rows: [
        for (final source in status.offered)
          if (!_hidden.contains(_packages[source.wire]))
            SettingsRow(
              key: Key('autoCapture.${source.wire}'),
              icon: _icon(_templates ? _packages[source.wire] : null, switch (source.brand) {
                final brand? => LkBrandLogo(brand, size: 20, color: tint),
                null => LkIcon(LkIconName.coin, size: 20, color: tint),
              }),
              title: source.label,
              line: switch ((status.isOn(source), iosMajor != null)) {
                (false, _) => l10n.autoCaptureOff,
                (true, false) => l10n.autoCaptureActive,
                (true, true) =>
                  status.configured ? l10n.autoCaptureConfigured : l10n.autoCaptureNotConfigured,
              },
              trailing: switch ((_templates, _packages[source.wire])) {
                (true, final package?) => RowTrash(
                  label: l10n.autoCaptureRemoveLabel(source.label),
                  buttonKey: Key('autoCapture.${source.wire}.remove'),
                  onTap: () => unawaited(
                    _removeListed((package: package, label: source.label, wire: source.wire)),
                  ),
                  on: status.isOn(source),
                  onChanged: (on) => unawaited(_toggle(source, on)),
                ),
                _ => RowSwitch(
                  value: status.isOn(source),
                  onChanged: (on) => unawaited(_toggle(source, on)),
                ),
              },
            ),
        if (_templates)
          for (final bank in _suggested)
            if (!_hidden.contains(bank.package))
              SettingsRow(
                key: Key('autoCapture.app.${bank.package}'),
                icon: _icon(bank.package, LkIcon(LkIconName.coin, size: 20, color: tint)),
                title: bank.label,
                line: _isOn(bank.package) ? l10n.autoCaptureActive : l10n.autoCaptureOff,
                trailing: RowTrash(
                  label: l10n.autoCaptureRemoveLabel(bank.label),
                  buttonKey: Key('autoCapture.app.${bank.package}.remove'),
                  onTap: () => unawaited(
                    _removeListed((package: bank.package, label: bank.label, wire: null)),
                  ),
                  on: _isOn(bank.package),
                  onChanged: (on) => unawaited(_toggleApp(bank.package, on)),
                ),
              ),
        for (final app in _apps)
          if (!listed.contains(app.package))
            SettingsRow(
              key: Key('autoCapture.app.${app.package}'),
              icon: _icon(app.package, LkIcon(LkIconName.coin, size: 20, color: tint)),
              title: app.label,
              line: app.on ? l10n.autoCaptureActive : l10n.autoCaptureOff,
              trailing: RowTrash(
                label: l10n.autoCaptureRemoveLabel(app.label),
                buttonKey: Key('autoCapture.app.${app.package}.remove'),
                onTap: () => unawaited(_removeApp(app)),
                on: app.on,
                onChanged: (on) => unawaited(_toggleApp(app.package, on)),
              ),
            ),
        if (_templates) ...[
          SettingsRow(
            key: const Key('autoCapture.addApp'),
            icon: LkIcon(LkIconName.plus, size: 20, color: tint),
            title: l10n.autoCaptureAddApp,
            trailing: const RowChevron(),
            onTap: () => unawaited(_addApp()),
          ),
          SettingsRow(
            key: const Key('autoCapture.log'),
            icon: LkIcon(LkIconName.shield, size: 20, color: tint),
            title: l10n.autoCaptureLogTitle,
            line: l10n.autoCaptureLogLine,
            trailing: const RowChevron(),
            onTap: () => unawaited(showNoticeLog(context, _apps$)),
          ),
        ],
        if (missing) ...[
          SettingsRow(
            key: const Key('autoCapture.missing'),
            icon: LkIcon(LkIconName.info, size: 20, color: colors.over),
            title: l10n.autoCaptureMissing,
            danger: true,
            trailing: const RowNone(),
          ),
          SettingsRow(
            key: const Key('autoCapture.grant'),
            icon: LkIcon(LkIconName.plus, size: 20, color: tint),
            title: l10n.autoCaptureGrant,
            trailing: const RowChevron(),
            onTap: () => unawaited(_openAccess()),
          ),
        ],
        if (missing && _tried)
          SettingsRow(
            key: const Key('autoCapture.stuck'),
            icon: LkIcon(LkIconName.info, size: 20, color: tint),
            title: l10n.autoCaptureStuck,
            trailing: const RowChevron(),
            onTap: () => unawaited(_showSteps()),
          ),
        if (iosMajor != null && status.anyOn) ...[
          SettingsRow(
            key: const Key('autoCapture.setup'),
            icon: LkIcon(LkIconName.wand, size: 20, color: tint),
            title: l10n.autoCaptureSetup,
            line: l10n.autoCaptureSetupLine,
            trailing: const RowChevron(),
            onTap: () => unawaited(
              showWalletSetup(
                context,
                iosMajor: iosMajor,
                shortcutUrl: ref.read(walletShortcutUrlProvider),
              ),
            ),
          ),
          SettingsRow(
            key: const Key('autoCapture.test'),
            icon: LkIcon(LkIconName.bell, size: 20, color: tint),
            title: l10n.autoCaptureTest,
            line: l10n.autoCaptureTestLine,
            trailing: const RowChevron(),
            onTap: () => unawaited(_test()),
          ),
        ],
        if (iosMajor != null && !status.anyOn && _turnedOff)
          SettingsRow(
            key: const Key('autoCapture.remove'),
            icon: LkIcon(LkIconName.info, size: 20, color: tint),
            title: l10n.autoCaptureRemove,
            trailing: const RowChevron(),
            onTap: () => unawaited(_platform.openShortcuts()),
          ),
        // Under the apps it reads: what they do, step by step.
        SettingsRow(
          key: const Key('autoCapture.how'),
          icon: LkIcon(LkIconName.info, size: 20, color: tint),
          title: l10n.autoCaptureHowLink,
          line: l10n.autoCaptureHowLine,
          trailing: const RowChevron(),
          onTap: () => unawaited(
            showHowCaptureWorks(
              context,
              askAccess: false,
              iphone: iosMajor != null,
              learns: _templates,
            ),
          ),
        ),
      ],
    );
  }
}
