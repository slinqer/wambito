// The vault gate's wiring (no TS twin: VaultGate.tsx's deps as Riverpod providers).
import 'dart:async';
import 'dart:convert';
import 'dart:io';
import 'dart:typed_data';

import 'package:dio/dio.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_riverpod/misc.dart' show Override;
import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:sqflite_common_ffi/sqflite_ffi.dart';
import 'package:wambito/api/client.dart';
import 'package:wambito/api/session.dart';
import 'package:wambito/capture_auto/capture_apps.dart';
import 'package:wambito/crypto/crypto.dart';
import 'package:wambito/local/keys.dart';
import 'package:wambito/local/prf.dart' show PasskeyPrf;
import 'package:wambito/local/sqlite_store.dart';
import 'package:wambito/local/vault_session.dart';
import 'package:wambito/vault/encryption_mode.dart';
import 'package:wambito/vault/sign_in_prf.dart';
import 'package:wambito/vault/unlock_hint.dart';
import 'package:wambito/vault/vault_gate.dart';
import 'package:wambito/vault/vault_providers.dart';

import '../capture_auto/fakes.dart' show FakeCaptureAppsPlatform;
import '../settings/fakes.dart';
import 'vault_fakes.dart' as vf;

/// The signed-in session, fixed: nothing is read from storage or asked of the server.
class _Session extends SessionController {
  _Session(this._state);

  final SessionState _state;

  @override
  SessionState build() {
    ready = Future.value();
    refreshed = Future.value();
    return _state;
  }
}

ResponseBody _json(Object? body, [int status = 200]) => ResponseBody.fromString(
  jsonEncode(body),
  status,
  headers: {
    Headers.contentTypeHeader: [Headers.jsonContentType],
  },
);

/// The server: `GET /v1/me` of one account in [mode]; `GET /v2/keys` lists [wraps].
class FakeServer implements HttpClientAdapter {
  FakeServer({this.mode = 'preview'});

  String mode;
  bool offline = false;

  /// `captureTemplates` of the profile; null leaves it out.
  Map<String, Object?>? captureTemplates;

  /// `GET /v1/me` answers this status (a problem) when set.
  int? status;
  List<Object?> wraps = [];
  final calls = <String>[];

  @override
  Future<ResponseBody> fetch(
    RequestOptions options,
    Stream<Uint8List>? requestStream,
    Future<void>? cancelFuture,
  ) async {
    final call = '${options.method.toUpperCase()} ${options.uri.path}';
    calls.add(call);
    if (offline) throw DioException.connectionError(requestOptions: options, reason: 'offline');
    if (status != null && call == 'GET /api/v1/me') return _json({'code': 'nope'}, status!);
    return switch (call) {
      'GET /api/v1/me' => _json({
        'id': 'vault_user',
        'email': 'ana@wambito.test',
        'timezone': 'America/Bogota',
        'locale': 'es',
        'onboardingCompletedAt': null,
        'currency': 'EUR',
        'isAnonymous': false,
        'encryption': mode,
        'captureTemplates': ?captureTemplates,
      }),
      'GET /api/v2/keys' => _json({'wraps': wraps, 'links': <Object?>[]}),
      _ => _json({'code': 'not_found'}, 404),
    };
  }

  @override
  void close({bool force = false}) {}
}

const _signedIn = SessionState.signedIn(StoredSession(token: 'tok', guest: false));

/// The account each sweep of stale vaults kept.
final swept = <String?>[];

ProviderContainer containerWith(
  FakeServer server, {
  SessionState session = _signedIn,
  List<Override> more = const [],
}) {
  final container = ProviderContainer(
    overrides: [
      ...more,
      staleVaultsProvider.overrideWithValue((keep) async => swept.add(keep)),
      sessionProvider.overrideWith(() => _Session(session)),
      networkClientProvider.overrideWith(
        (ref) =>
            ApiClient.forServer(Uri.parse('http://x'), token: 'tok')
              ..dio.httpClientAdapter = server,
      ),
    ],
  );
  addTearDown(container.dispose);
  return container;
}

/// Waits (a bounded number of turns) until [condition] holds.
Future<void> until(bool Function() condition) async {
  final stop = DateTime.now().add(const Duration(seconds: 5));
  while (!condition()) {
    if (DateTime.now().isAfter(stop)) throw TimeoutException('condition not met');
    await Future<void>.delayed(const Duration(milliseconds: 10));
  }
}

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();
  setUp(() {
    FlutterSecureStorage.setMockInitialValues({});
    swept.clear();
  });

  test(
    "each answer of GET /v1/me sweeps every other account's vault; no answer sweeps nothing",
    () async {
      final offline = containerWith(FakeServer()..offline = true);
      await expectLater(offline.read(encryptionModeProvider.future), throwsA(isA<DioException>()));
      expect(swept, isEmpty);
      await containerWith(FakeServer()).read(encryptionModeProvider.future);
      await pumpEventQueue();
      expect(swept, ['vault_user']);
    },
  );

  test(
    'GET /v1/me tells the phone whether the account learns notices; no answer tells nothing',
    () async {
      final apps = FakeCaptureAppsPlatform();
      final server = FakeServer()
        ..captureTemplates = {
          'pulled': [
            {'package': 'com.example.bank', 'pattern': 'Pagaste {amount}', 'kind': 'expense'},
          ],
        };
      ProviderContainer signedIn() =>
          containerWith(server, more: [captureAppsPlatformProvider.overrideWithValue(apps)]);
      await signedIn().read(freshVaultAccountProvider.future);
      expect(apps.learns, isTrue);
      expect(apps.pulled, [(package: 'com.example.bank', pattern: 'Pagaste {amount}', kind: 'expense')]);

      server.offline = true;
      await signedIn().read(freshVaultAccountProvider.future).then((_) {}, onError: (Object _) {});
      expect(apps.learns, isTrue);

      server
        ..offline = false
        ..captureTemplates = null;
      await signedIn().read(freshVaultAccountProvider.future);
      expect(apps.learns, isFalse);
    },
  );

  group('encryptionModeProvider', () {
    test('is null when signed out, and asks nothing', () async {
      final server = FakeServer();
      final container = containerWith(server, session: SessionState.signedOut);
      expect(await container.read(encryptionModeProvider.future), isNull);
      expect(server.calls, isEmpty);
    });

    test("reads the account's mode from GET /v1/me and keeps it under "
        'wambito.encryption.<userId>', () async {
      final container = containerWith(FakeServer());
      expect(await container.read(encryptionModeProvider.future), EncryptionMode.preview);
      final stored = await const FlutterSecureStorage().readAll();
      expect(stored['wambito.encryption.vault_user'], 'preview');
    });

    test('an offline start of the same session knows the mode and the profile', () async {
      await containerWith(FakeServer(mode: 'plain')).read(encryptionModeProvider.future);
      final offline = containerWith(FakeServer()..offline = true);
      expect(await offline.read(encryptionModeProvider.future), EncryptionMode.plain);
      expect((await offline.read(vaultAccountProvider.future))?.profile.email, 'ana@wambito.test');
    });

    test('another session never reads what this one kept; offline it does not know', () async {
      await containerWith(FakeServer()).read(encryptionModeProvider.future);
      final other = containerWith(
        FakeServer()..offline = true,
        session: const SessionState.signedIn(StoredSession(token: 'other', guest: false)),
      );
      await expectLater(other.read(encryptionModeProvider.future), throwsA(isA<DioException>()));
    });
  });

  test(
    'what was kept answers at once; then a 401 or another 4xx is the answer, and a 5xx is not',
    () async {
      await containerWith(FakeServer()).read(encryptionModeProvider.future);
      for (final status in [401, 400]) {
        final refused = containerWith(FakeServer()..status = status);
        final sub = refused.listen(vaultAccountProvider, (_, _) {});
        // Stale-while-revalidate: the kept mode first, without waiting for the server.
        expect(await refused.read(encryptionModeProvider.future), EncryptionMode.preview);
        await until(() => refused.read(vaultAccountProvider).hasError);
        expect(refused.read(vaultAccountProvider).error, isA<DioException>());
        sub.close();
      }
      final down = containerWith(FakeServer()..status = 503);
      final sub = down.listen(vaultAccountProvider, (_, _) {});
      expect(await down.read(encryptionModeProvider.future), EncryptionMode.preview);
      await down.read(freshVaultAccountProvider.future).then((_) {}, onError: (Object _) {});
      await Future<void>.delayed(Duration.zero);
      expect(down.read(vaultAccountProvider).hasError, isFalse);
      expect(down.read(vaultAccountProvider).value?.mode, EncryptionMode.preview);
      sub.close();
    },
  );

  group('vaultGateProvider', () {
    test('is null for a plain account, and the API client has no vault interceptor', () async {
      final container = containerWith(FakeServer(mode: 'plain'));
      await container.read(vaultAccountProvider.future);
      expect(container.read(vaultGateProvider), isNull);
      expect(container.read(vaultSessionProvider), isNull);
      final client = container.read(apiClientProvider);
      expect(
        client.dio.interceptors.whereType<Interceptor>().map((i) => i.runtimeType),
        isNot(contains(predicate((Type t) => t.toString() == 'LocalBackendInterceptor'))),
      );
    });

    test(
      "a plain account drops the passkey sign-in's PRF (zeroed) once its mode is known",
      () async {
        final container = containerWith(FakeServer(mode: 'plain'));
        final prf = Uint8List(32)..fillRange(0, 32, 7);
        container
            .read(signInPrfProvider)
            .keep('vault_user', PasskeyPrf(credentialId: 'cred-1', prf: prf));
        await container.read(vaultAccountProvider.future);
        expect(container.read(vaultGateProvider), isNull);
        expect(prf.every((b) => b == 0), isTrue);
        expect(container.read(signInPrfProvider).take('vault_user'), isNull);
      },
    );

    test('a preview account with keys elsewhere gets a started gate that asks to unlock', () async {
      final server = FakeServer()
        ..wraps = [
          {'id': 'w1', 'kind': 'recovery', 'keyV': 1, 'wrapped': 'AAAA'},
        ];
      final container = containerWith(server);
      final seen = <String?>[];
      container.listen(
        vaultGateStateProvider,
        (_, next) => seen.add(next?.status),
        fireImmediately: true,
      );
      await container.read(vaultAccountProvider.future);
      final gate = container.read(vaultGateProvider);
      expect(gate, isNotNull);
      await pumpEventQueue();
      // Its only wrap is a recovery wrap: no passkey wrap to open.
      expect(gate!.state, const Unlock(passkeyWrap: false));
      expect(container.read(vaultGateStateProvider), const Unlock(passkeyWrap: false));
      expect(container.read(vaultSessionProvider), isNull);
      expect(seen.last, 'unlock');
      // The keys asked the network directly, naming the account.
      expect(server.calls, contains('GET /api/v2/keys'));
    });
  });

  group("the sign-in's passkey PRF", () {
    const vf.FakeAccount account = (id: 'user_s', mode: 'preview');
    late KeyStorage storage;
    late FakeSettingsStore prefs;
    setUpAll(vf.setUpVaultFiles);
    tearDownAll(() => vf.vaultDir.deleteSync(recursive: true));
    setUp(() {
      storage = KeyStorage(const FlutterSecureStorage());
      prefs = FakeSettingsStore({'wambito.unlock.no_prf.user_s': '1'});
    });
    tearDown(() => forgetVault('user_s', storage, deleteStore: vf.deleteTestStore));

    Uint8List prfOf(int fill) => Uint8List(32)..fillRange(0, 32, fill);
    bool zeroed(Uint8List bytes) => bytes.every((b) => b == 0);

    /// The server with the account's passkey wrap of a data key, under the PRF [fill] gives.
    Future<vf.FakeServer> serverWithPasskeyWrap(int fill) async {
      final wrapped = await wrapDataKey(
        prfOf(fill),
        const WrapContext(kind: WrapKind.passkey, userId: 'user_s', keyV: 1),
        generateDataKey(),
      );
      return vf.FakeServer({'tok': account})
        ..wraps['user_s'] = [
          {
            'id': '01930000-0000-7000-8000-0000000000b2',
            'kind': 'passkey',
            'ref': 'cred-1',
            'keyV': 1,
            'wrapped': toBase64Url(wrapped),
          },
        ];
    }

    ProviderContainer containerFor(vf.FakeServer server) {
      final container = vf.appContainer(
        server,
        vf.signedIn('tok'),
        storage: storage,
        overrides: [unlockHintProvider.overrideWithValue(UnlockHint(prefs))],
      );
      addTearDown(container.dispose);
      return container;
    }

    test('the gate opens with the sign-in\'s PRF and shows no unlock screen', () async {
      final server = await serverWithPasskeyWrap(5);
      final container = containerFor(server);
      final prf = prfOf(5);
      container
          .read(signInPrfProvider)
          .keep('user_s', PasskeyPrf(credentialId: 'cred-1', prf: prf));
      final seen = <String?>[];
      container.listen(
        vaultGateStateProvider,
        (_, next) => seen.add(next?.status),
        fireImmediately: true,
      );
      await vf.until(() => container.read(vaultSessionProvider) != null);

      expect(seen, isNot(contains('unlock')));
      expect(zeroed(prf), isTrue);
      expect(container.read(signInPrfProvider).take('user_s'), isNull);
      // A passkey's PRF opened the data here: the "no PRF" hint is cleared.
      expect(prefs.values, isEmpty);
    });

    test("another account's PRF is zeroed", () async {
      final server = await serverWithPasskeyWrap(5);
      final container = containerFor(server);
      final prf = prfOf(5);
      container
          .read(signInPrfProvider)
          .keep('someone_else', PasskeyPrf(credentialId: 'cred-1', prf: prf));
      container.listen(vaultGateStateProvider, (_, _) {}, fireImmediately: true);
      await vf.until(() => container.read(vaultGateStateProvider) is Unlock);

      expect(zeroed(prf), isTrue);
      expect(container.read(vaultSessionProvider), isNull);
      // The hint of this account is read, and the account has a passkey wrap.
      expect(
        container.read(vaultGateStateProvider),
        const Unlock<VaultSession>(noPrfHere: true, passkeyWrap: true),
      );
    });
  });

  group('apiClientProvider', () {
    late Directory dir;
    setUpAll(() {
      sqfliteFfiInit();
      dir = Directory.systemTemp.createTempSync('wambito-vault-providers');
    });
    tearDownAll(() => dir.deleteSync(recursive: true));

    test("puts the open vault's interceptor in front; the network client never gets it", () async {
      final server = FakeServer();
      final storage = KeyStorage(const FlutterSecureStorage());
      final dk = generateDataKey();
      final session = await openVaultSession(
        OpenVaultOptions(
          profile: const VaultProfile(
            id: 'vault_user',
            email: 'ana@wambito.test',
            isAnonymous: false,
            locale: 'es',
            timezone: 'America/Bogota',
          ),
          keys: LocalKeys(keyring: Keyring(current: 1, byVersion: {1: await deriveRecordKeys(dk)})),
          fresh: false,
          network: Dio(BaseOptions(baseUrl: 'http://x/api'))..httpClientAdapter = server,
          storage: storage,
          openStore: (id) => SqliteStore.open(id, directory: dir.path, factory: databaseFactoryFfi),
          deleteStore: (id) => deleteVault(id, directory: dir.path, factory: databaseFactoryFfi),
        ),
      );
      addTearDown(
        () => forgetVault(
          'vault_user',
          storage,
          deleteStore: (id) => deleteVault(id, directory: dir.path, factory: databaseFactoryFfi),
        ),
      );
      final container = ProviderContainer(
        overrides: [
          sessionProvider.overrideWith(() => _Session(_signedIn)),
          vaultSessionProvider.overrideWithValue(session),
        ],
      );
      addTearDown(container.dispose);
      expect(container.read(apiClientProvider).dio.interceptors, contains(session.interceptor));
      expect(
        container.read(networkClientProvider).dio.interceptors,
        isNot(contains(session.interceptor)),
      );
      expect(
        identical(container.read(apiClientProvider).dio, container.read(networkClientProvider).dio),
        isFalse,
      );
    });
  });
}
