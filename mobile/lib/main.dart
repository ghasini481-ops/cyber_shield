import 'package:flutter/material.dart';
import 'api.dart';
import 'package:google_maps_flutter/google_maps_flutter.dart';

const navy = Color(0xFF101C33);
const blue = Color(0xFF155EEF);
const canvas = Color(0xFFF4F7FC);

void main() => runApp(const CyberShieldApp());

class CyberShieldApp extends StatelessWidget {
  const CyberShieldApp({super.key});

  @override
  Widget build(BuildContext context) => MaterialApp(
        title: 'CyberShield',
        debugShowCheckedModeBanner: false,
        theme: ThemeData(
          colorScheme: ColorScheme.fromSeed(seedColor: blue),
          scaffoldBackgroundColor: canvas,
          useMaterial3: true,
          appBarTheme: const AppBarTheme(
            backgroundColor: Colors.white,
            foregroundColor: navy,
            elevation: 0,
          ),
          inputDecorationTheme: InputDecorationTheme(
            filled: true,
            fillColor: Colors.white,
            border: OutlineInputBorder(
              borderRadius: BorderRadius.circular(12),
              borderSide: BorderSide.none,
            ),
            enabledBorder: OutlineInputBorder(
              borderRadius: BorderRadius.circular(12),
              borderSide: const BorderSide(color: Color(0xFFE1E7F0)),
            ),
            contentPadding:
                const EdgeInsets.symmetric(horizontal: 14, vertical: 14),
          ),
        ),
        home: const Gate(),
      );
}

class Gate extends StatefulWidget {
  const Gate({super.key});

  @override
  State<Gate> createState() => _GateState();
}

class _GateState extends State<Gate> {
  bool loading = true;
  Map<String, dynamic>? user;

  @override
  void initState() {
    super.initState();
    Api.session().then((u) {
      if (mounted) {
        setState(() {
          user = u;
          loading = false;
        });
      }
    });
  }

  @override
  Widget build(BuildContext context) => loading
      ? const Scaffold(body: Center(child: CircularProgressIndicator()))
      : user == null
          ? Auth(onLogin: (u) => setState(() => user = u))
          : Workspace(
              user: user!,
              onLogout: () async {
                await Api.logout();
                if (mounted) setState(() => user = null);
              },
            );
}

class Auth extends StatefulWidget {
  final ValueChanged<Map<String, dynamic>> onLogin;

  const Auth({super.key, required this.onLogin});

  @override
  State<Auth> createState() => _AuthState();
}

class _AuthState extends State<Auth> {
  bool register = false, busy = false, hide = true;
  String error = '';

  final name = TextEditingController();
  final email = TextEditingController();
  final password = TextEditingController();

  Future<void> submit() async {
    setState(() {
      busy = true;
      error = '';
    });

    try {
      final d = await Api.request(
        '/auth/${register ? 'register' : 'login'}',
        method: 'POST',
        body: {
          'name': name.text.trim(),
          'email': email.text.trim(),
          'password': password.text,
        },
      );

      await Api.saveSession(d);
      widget.onLogin(Map<String, dynamic>.from(d['user']));
    } catch (e) {
      if (mounted) {
        setState(() => error = e.toString().replaceFirst('Exception: ', ''));
      }
    } finally {
      if (mounted) setState(() => busy = false);
    }
  }

  @override
  Widget build(BuildContext context) => Scaffold(
        body: SafeArea(
          child: Center(
            child: SingleChildScrollView(
              padding: const EdgeInsets.all(22),
              child: ConstrainedBox(
                constraints: const BoxConstraints(maxWidth: 440),
                child: Card(
                  elevation: 2,
                  shape: RoundedRectangleBorder(
                    borderRadius: BorderRadius.circular(22),
                  ),
                  child: Padding(
                    padding: const EdgeInsets.all(24),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.stretch,
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        const Icon(Icons.shield_rounded, color: blue, size: 54),
                        const SizedBox(height: 8),
                        const Text(
                          'CyberShield',
                          textAlign: TextAlign.center,
                          style: TextStyle(
                            fontSize: 28,
                            fontWeight: FontWeight.bold,
                            color: navy,
                          ),
                        ),
                        const Text(
                          'Cyber fraud reporting & investigation',
                          textAlign: TextAlign.center,
                          style: TextStyle(color: Colors.grey),
                        ),
                        const SizedBox(height: 26),
                        Text(
                          register ? 'Create citizen account' : 'Welcome back',
                          style: const TextStyle(
                            fontSize: 21,
                            fontWeight: FontWeight.bold,
                          ),
                        ),
                        if (register) ...[
                          const SizedBox(height: 14),
                          TextField(
                            controller: name,
                            decoration: const InputDecoration(
                              labelText: 'Full name',
                              prefixIcon: Icon(Icons.person_outline),
                            ),
                          ),
                        ],
                        const SizedBox(height: 14),
                        TextField(
                          controller: email,
                          keyboardType: TextInputType.emailAddress,
                          decoration: const InputDecoration(
                            labelText: 'Email address',
                            prefixIcon: Icon(Icons.email_outlined),
                          ),
                        ),
                        const SizedBox(height: 14),
                        TextField(
                          controller: password,
                          obscureText: hide,
                          decoration: InputDecoration(
                            labelText: 'Password',
                            prefixIcon: const Icon(Icons.lock_outline),
                            suffixIcon: IconButton(
                              onPressed: () => setState(() => hide = !hide),
                              icon: Icon(
                                hide ? Icons.visibility : Icons.visibility_off,
                              ),
                            ),
                          ),
                        ),
                        if (error.isNotEmpty)
                          Padding(
                            padding: const EdgeInsets.only(top: 12),
                            child: Text(
                              error,
                              style: const TextStyle(color: Colors.red),
                            ),
                          ),
                        const SizedBox(height: 18),
                        FilledButton(
                          onPressed: busy ? null : submit,
                          style: FilledButton.styleFrom(
                            padding: const EdgeInsets.all(15),
                          ),
                          child: Text(
                            busy
                                ? 'Please wait...'
                                : register
                                    ? 'Create account'
                                    : 'Sign in',
                          ),
                        ),
                        TextButton(
                          onPressed: () => setState(() {
                            register = !register;
                            error = '';
                          }),
                          child: Text(
                            register
                                ? 'Already have an account? Sign in'
                                : 'Create a citizen account',
                          ),
                        ),
                      ],
                    ),
                  ),
                ),
              ),
            ),
          ),
        ),
      );
}

class Workspace extends StatefulWidget {
  final Map<String, dynamic> user;
  final VoidCallback onLogout;

  const Workspace({
    super.key,
    required this.user,
    required this.onLogout,
  });

  @override
  State<Workspace> createState() => _WorkspaceState();
}

class _WorkspaceState extends State<Workspace> {
  String page = 'Dashboard';
  late List<String> menu;

  @override
  void initState() {
    super.initState();

    final role = widget.user['role'];

    menu = [
      'Dashboard',
      'Reports',
      'Phishing Checker',
      'Crypto Tracker',
      'Cybercrime Map',
      'Notifications',
      'Profile',
    ];

    if (role == 'admin') menu.insert(5, 'Manage Users');
  }

  IconData iconFor(String s) => switch (s) {
        'Dashboard' => Icons.dashboard_outlined,
        'Reports' => Icons.description_outlined,
        'Phishing Checker' => Icons.link,
        'Crypto Tracker' => Icons.currency_bitcoin,
        'Cybercrime Map' => Icons.map_outlined,
        'Manage Users' => Icons.people_alt_outlined,
        'Notifications' => Icons.notifications_none,
        'Profile' => Icons.account_circle_outlined,
        _ => Icons.apps,
      };

  Widget current() {
    switch (page) {
      case 'Dashboard':
        return DashboardPage(
          user: widget.user,
          onNavigate: (p) => setState(() => page = p),
        );
      case 'Reports':
        return ReportsPage(user: widget.user);
      case 'Phishing Checker':
        return const PhishingPage();
      case 'Crypto Tracker':
        return const CryptoPage();
      case 'Cybercrime Map':
        return const MapPage();
      case 'Manage Users':
        return widget.user['role'] == 'admin'
            ? const UsersPage()
            : const DashboardPage(user: {});
      case 'Notifications':
        return const NotificationsPage();
      case 'Profile':
        return ProfilePage(
          user: widget.user,
          onLogout: widget.onLogout,
        );
      default:
        return DashboardPage(
          user: widget.user,
          onNavigate: (p) => setState(() => page = p),
        );
    }
  }

  @override
  Widget build(BuildContext context) => Scaffold(
        appBar: AppBar(
          title: Row(
            children: [
              const Icon(Icons.shield_rounded, color: blue),
              const SizedBox(width: 9),
              const Text(
                'CyberShield',
                style: TextStyle(fontWeight: FontWeight.bold),
              ),
            ],
          ),
          actions: [
            IconButton(
              tooltip: 'Notifications',
              onPressed: () => setState(() => page = 'Notifications'),
              icon: const Icon(Icons.notifications_none),
            ),
            PopupMenuButton<String>(
              onSelected: (v) {
                if (v == 'profile') setState(() => page = 'Profile');
                if (v == 'logout') widget.onLogout();
              },
              itemBuilder: (_) => const [
                PopupMenuItem(value: 'profile', child: Text('Profile')),
                PopupMenuItem(value: 'logout', child: Text('Sign out')),
              ],
            ),
          ],
        ),
        drawer: Drawer(
          child: SafeArea(
            child: Column(
              children: [
                Container(
                  width: double.infinity,
                  padding: const EdgeInsets.all(22),
                  color: navy,
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      const Icon(Icons.shield_rounded,
                          color: Colors.white, size: 34),
                      const SizedBox(height: 10),
                      const Text(
                        'CyberShield Workspace',
                        style: TextStyle(
                          color: Colors.white,
                          fontWeight: FontWeight.bold,
                          fontSize: 18,
                        ),
                      ),
                      Text(
                        '${widget.user['name'] ?? 'User'} • ${widget.user['role'] ?? ''}'
                            .toUpperCase(),
                        style: const TextStyle(
                          color: Colors.white70,
                          fontSize: 11,
                        ),
                      ),
                    ],
                  ),
                ),
                Expanded(
                  child: ListView(
                    padding: const EdgeInsets.symmetric(vertical: 8),
                    children: menu
                        .map(
                          (m) => ListTile(
                            selected: page == m,
                            leading: Icon(iconFor(m)),
                            title: Text(m),
                            onTap: () {
                              setState(() => page = m);
                              Navigator.pop(context);
                            },
                          ),
                        )
                        .toList(),
                  ),
                ),
                const Divider(),
                ListTile(
                  leading: const Icon(Icons.logout, color: Colors.red),
                  title: const Text('Sign out'),
                  onTap: widget.onLogout,
                ),
              ],
            ),
          ),
        ),
        body: current(),
      );
}

class PageHeading extends StatelessWidget {
  final String title, subtitle;

  const PageHeading(this.title, this.subtitle, {super.key});

  @override
  Widget build(BuildContext c) => Padding(
        padding: const EdgeInsets.only(bottom: 16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(
              title,
              style: const TextStyle(
                fontSize: 23,
                fontWeight: FontWeight.bold,
                color: navy,
              ),
            ),
            const SizedBox(height: 4),
            Text(subtitle, style: const TextStyle(color: Colors.black54)),
          ],
        ),
      );
}

class StatCard extends StatelessWidget {
  final String label, value;
  final IconData icon;
  final Color color;

  const StatCard(this.label, this.value, this.icon,
      {super.key, this.color = blue});

  @override
  Widget build(BuildContext c) => Card(
        child: Padding(
          padding: const EdgeInsets.all(14),
          child: Row(
            children: [
              CircleAvatar(
                backgroundColor: color.withValues(alpha: .12),
                child: Icon(icon, color: color),
              ),
              const SizedBox(width: 12),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(label,
                        style: const TextStyle(
                            color: Colors.black54, fontSize: 12)),
                    const SizedBox(height: 4),
                    Text(
                      value,
                      style: const TextStyle(
                        fontSize: 21,
                        fontWeight: FontWeight.bold,
                        color: navy,
                      ),
                    ),
                  ],
                ),
              ),
            ],
          ),
        ),
      );
}

class SectionCard extends StatelessWidget {
  final String title;
  final Widget child;

  const SectionCard({super.key, required this.title, required this.child});

  @override
  Widget build(BuildContext c) => Card(
        child: Padding(
          padding: const EdgeInsets.all(16),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(title,
                  style: const TextStyle(
                      fontWeight: FontWeight.bold, fontSize: 16)),
              const SizedBox(height: 12),
              child,
            ],
          ),
        ),
      );
}

List<Map<String, dynamic>> asMaps(dynamic v) => v is List
    ? v.whereType<Map>().map((e) => Map<String, dynamic>.from(e)).toList()
    : <Map<String, dynamic>>[];

String str(dynamic v, [String fallback = '—']) =>
    v == null || v.toString().isEmpty ? fallback : v.toString();

// Ethereum Wei to ETH conversion.
// Decimal values are assumed to already be in ETH.
String formatEth(String value) {
  final trimmed = value.trim();

  if (trimmed.contains('.')) {
    return '$trimmed ETH';
  }

  final wei = BigInt.tryParse(trimmed);
  if (wei == null) return value;

  final base = BigInt.from(1000000000000000000);
  final whole = wei ~/ base;
  final remainder = wei % base;

  final decimal = remainder.toString().padLeft(18, '0').substring(0, 8);

  return '$whole.$decimal ETH';
}

class DashboardPage extends StatefulWidget {
  final Map<String, dynamic> user;
  final ValueChanged<String>? onNavigate;

  const DashboardPage({super.key, required this.user, this.onNavigate});

  @override
  State<DashboardPage> createState() => _DashboardPageState();
}

class _DashboardPageState extends State<DashboardPage> {
  Map<String, dynamic> analytics = {};
  List<Map<String, dynamic>> users = [];
  List<Map<String, dynamic>> reports = [];
  String error = '';
  bool busy = true;

  Future<void> load() async {
    if (!mounted) return;
    setState(() => busy = true);

    try {
      final a = await Api.request('/intelligence/analytics');
      final r = await Api.request('/reports');

      List<Map<String, dynamic>> u = [];

      if (widget.user['role'] == 'admin') {
        u = asMaps((await Api.request('/admin/users'))['users']);
      }

      if (mounted) {
        setState(() {
          analytics = a;
          reports = asMaps(r['reports']);
          users = u;
          error = '';
        });
      }
    } catch (e) {
      if (mounted) setState(() => error = e.toString());
    } finally {
      if (mounted) setState(() => busy = false);
    }
  }

  @override
  void initState() {
    super.initState();
    load();
  }

  @override
  Widget build(BuildContext context) {
    final role = widget.user['role'] ?? 'citizen';
    final total = analytics['total'] ?? reports.length;
    final active = users.where((u) => u['active'] == true).length;
    final inactive = users.where((u) => u['active'] == false).length;

    return RefreshIndicator(
      onRefresh: load,
      child: ListView(
        padding: const EdgeInsets.all(16),
        children: [
          PageHeading(
            'Dashboard',
            'Welcome ${str(widget.user['name'], 'User')}. Your ${role.toString()} workspace.',
          ),
          if (error.isNotEmpty) ErrorBox(error),
          if (busy) const LinearProgressIndicator(),
          if (role == 'admin') ...[
            GridView.count(
              shrinkWrap: true,
              physics: const NeverScrollableScrollPhysics(),
              crossAxisCount: 2,
              childAspectRatio: 1.65,
              children: [
                StatCard('Total Users', '${users.length}', Icons.people_alt),
                StatCard('Active Users', '$active', Icons.verified_user,
                    color: Colors.green),
                StatCard('Inactive Users', '$inactive', Icons.person_off,
                    color: Colors.orange),
                StatCard('Registered Accounts', '${users.length}',
                    Icons.app_registration,
                    color: Colors.purple),
                StatCard('Total Reports', '$total', Icons.description),
                StatCard(
                  'Categories',
                  '${asMaps(analytics['byCategory']).length}',
                  Icons.category,
                  color: Colors.teal,
                ),
              ],
            ),
            SectionCard(
              title: 'Admin quick actions',
              child: Wrap(
                spacing: 8,
                runSpacing: 8,
                children: [
                  ActionChip(
                    avatar: const Icon(Icons.people),
                    label: const Text('Manage Users'),
                    onPressed: () => widget.onNavigate?.call('Manage Users'),
                  ),
                  ActionChip(
                    avatar: const Icon(Icons.assignment),
                    label: const Text('All Reports'),
                    onPressed: () => widget.onNavigate?.call('Reports'),
                  ),
                  ActionChip(
                    avatar: const Icon(Icons.map),
                    label: const Text('Cybercrime Map'),
                    onPressed: () => widget.onNavigate?.call('Cybercrime Map'),
                  ),
                ],
              ),
            ),
          ] else if (role == 'investigator') ...[
            GridView.count(
              shrinkWrap: true,
              physics: const NeverScrollableScrollPhysics(),
              crossAxisCount: 2,
              childAspectRatio: 1.65,
              children: [
                StatCard('Available Reports', '$total', Icons.assignment),
                StatCard(
                  'Under Review',
                  '${reports.where((r) => r['status'] == 'Under Review').length}',
                  Icons.rate_review,
                  color: Colors.orange,
                ),
                StatCard(
                  'Investigation',
                  '${reports.where((r) => r['status'] == 'Investigation').length}',
                  Icons.manage_search,
                  color: Colors.purple,
                ),
                StatCard(
                  'Resolved',
                  '${reports.where((r) => r['status'] == 'Resolved').length}',
                  Icons.check_circle,
                  color: Colors.green,
                ),
              ],
            ),
            SectionCard(
              title: 'Investigator workspace',
              child: Wrap(
                spacing: 8,
                runSpacing: 8,
                children: [
                  ActionChip(
                    avatar: const Icon(Icons.assignment),
                    label: const Text('Review Reports'),
                    onPressed: () => widget.onNavigate?.call('Reports'),
                  ),
                  ActionChip(
                    avatar: const Icon(Icons.map),
                    label: const Text('Cybercrime Map'),
                    onPressed: () => widget.onNavigate?.call('Cybercrime Map'),
                  ),
                ],
              ),
            ),
          ] else ...[
            GridView.count(
              shrinkWrap: true,
              physics: const NeverScrollableScrollPhysics(),
              crossAxisCount: 2,
              childAspectRatio: 1.65,
              children: [
                StatCard('My Reports', '$total', Icons.description),
                StatCard(
                  'Under Review',
                  '${reports.where((r) => r['status'] == 'Under Review').length}',
                  Icons.hourglass_top,
                  color: Colors.orange,
                ),
                StatCard(
                  'Resolved',
                  '${reports.where((r) => r['status'] == 'Resolved').length}',
                  Icons.check_circle,
                  color: Colors.green,
                ),
                StatCard(
                  'Categories',
                  '${asMaps(analytics['byCategory']).length}',
                  Icons.category,
                  color: Colors.purple,
                ),
              ],
            ),
            SectionCard(
              title: 'Quick actions',
              child: Wrap(
                spacing: 8,
                runSpacing: 8,
                children: [
                  ActionChip(
                    avatar: const Icon(Icons.add_alert),
                    label: const Text('Report Cybercrime'),
                    onPressed: () => widget.onNavigate?.call('Reports'),
                  ),
                  ActionChip(
                    avatar: const Icon(Icons.link),
                    label: const Text('Phishing Checker'),
                    onPressed: () =>
                        widget.onNavigate?.call('Phishing Checker'),
                  ),
                  ActionChip(
                    avatar: const Icon(Icons.currency_bitcoin),
                    label: const Text('Crypto Tracker'),
                    onPressed: () => widget.onNavigate?.call('Crypto Tracker'),
                  ),
                ],
              ),
            ),
          ],
          SectionCard(
            title: 'Recent reports',
            child: reports.isEmpty
                ? const Text('No reports found yet.')
                : Column(
                    children: reports.take(5).map((r) {
                      return ListTile(
                        contentPadding: EdgeInsets.zero,
                        title: Text(
                          str(r['title'], 'Untitled report'),
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                        ),
                        subtitle: Text(
                          '${str(r['referenceId'])} • ${str(r['category'])}',
                        ),
                        trailing: StatusPill(str(r['status'], 'Submitted')),
                      );
                    }).toList(),
                  ),
          ),
          const Padding(
            padding: EdgeInsets.symmetric(vertical: 12),
            child: Text(
              'Security note: phishing and blockchain results are indicators only. Verify evidence before taking action.',
              style: TextStyle(color: Colors.black54, fontSize: 12),
            ),
          ),
        ],
      ),
    );
  }
}

class StatusPill extends StatelessWidget {
  final String status;

  const StatusPill(this.status, {super.key});

  @override
  Widget build(BuildContext c) {
    final color = status == 'Resolved'
        ? Colors.green
        : status == 'Closed'
            ? Colors.grey
            : status == 'Investigation'
                ? Colors.purple
                : Colors.orange;

    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 9, vertical: 5),
      decoration: BoxDecoration(
        color: color.withValues(alpha: .12),
        borderRadius: BorderRadius.circular(20),
      ),
      child: Text(
        status,
        style: TextStyle(
          color: color,
          fontSize: 10,
          fontWeight: FontWeight.bold,
        ),
      ),
    );
  }
}

class ErrorBox extends StatelessWidget {
  final String message;

  const ErrorBox(this.message, {super.key});

  @override
  Widget build(BuildContext c) => Container(
        margin: const EdgeInsets.only(bottom: 12),
        padding: const EdgeInsets.all(12),
        decoration: BoxDecoration(
          color: Colors.red.shade50,
          borderRadius: BorderRadius.circular(10),
        ),
        child: Text(
          message,
          style: TextStyle(color: Colors.red.shade800),
        ),
      );
}

class ReportsPage extends StatefulWidget {
  final Map<String, dynamic> user;

  const ReportsPage({super.key, required this.user});

  @override
  State<ReportsPage> createState() => _ReportsPageState();
}

class _ReportsPageState extends State<ReportsPage> {
  List<Map<String, dynamic>> reports = [];
  bool busy = true;
  String error = '', status = '', query = '';

  final statuses = [
    'Submitted',
    'Under Review',
    'Investigation',
    'Resolved',
    'Closed',
  ];

  Future<void> load() async {
    if (!mounted) return;
    setState(() => busy = true);

    try {
      final d = await Api.request(
        '/reports',
        query: status.isEmpty ? null : {'status': status},
      );

      if (mounted) {
        setState(() {
          reports = asMaps(d['reports']);
          error = '';
        });
      }
    } catch (e) {
      if (mounted) setState(() => error = e.toString());
    } finally {
      if (mounted) setState(() => busy = false);
    }
  }

  @override
  void initState() {
    super.initState();
    load();
  }

  List<Map<String, dynamic>> get filtered => reports
      .where((r) => [
            r['referenceId'],
            r['title'],
            r['description'],
            r['category'],
            (r['reporter'] is Map ? r['reporter']['name'] : ''),
          ].join(' ').toLowerCase().contains(query.toLowerCase()))
      .toList();

  @override
  Widget build(BuildContext c) => RefreshIndicator(
        onRefresh: load,
        child: ListView(
          padding: const EdgeInsets.all(16),
          children: [
            PageHeading(
              widget.user['role'] == 'citizen'
                  ? 'My Reports'
                  : 'Cybercrime Reports',
              widget.user['role'] == 'citizen'
                  ? 'Submit incidents and follow their progress.'
                  : 'Review reports and update investigation progress.',
            ),
            if (widget.user['role'] == 'citizen')
              CitizenReportForm(onDone: load),
            TextField(
              decoration: const InputDecoration(
                prefixIcon: Icon(Icons.search),
                labelText: 'Search reports',
              ),
              onChanged: (v) => setState(() => query = v),
            ),
            const SizedBox(height: 10),
            DropdownButtonFormField<String>(
              initialValue: status.isEmpty ? '' : status,
              decoration: const InputDecoration(labelText: 'Filter by status'),
              items: [
                const DropdownMenuItem(value: '', child: Text('All statuses')),
                ...statuses
                    .map((s) => DropdownMenuItem(value: s, child: Text(s))),
              ],
              onChanged: (v) {
                setState(() => status = v ?? '');
                load();
              },
            ),
            if (error.isNotEmpty) ErrorBox(error),
            if (busy) const LinearProgressIndicator(),
            if (!busy && filtered.isEmpty)
              const Padding(
                padding: EdgeInsets.all(24),
                child: Text('No matching reports.'),
              ),
            ...filtered.map(
              (r) => Card(
                child: ListTile(
                  title: Text(
                    str(r['title'], 'Untitled report'),
                    maxLines: 2,
                    overflow: TextOverflow.ellipsis,
                  ),
                  subtitle: Text(
                    '${str(r['referenceId'])} • ${str(r['category'])}\n${widget.user['role'] == 'citizen' ? '' : 'Reporter: ${r['reporter'] is Map ? str(r['reporter']['name']) : '—'}'}',
                  ),
                  isThreeLine: true,
                  trailing: StatusPill(str(r['status'], 'Submitted')),
                  onTap: () => showReportDetails(c, r, widget.user, load),
                ),
              ),
            ),
          ],
        ),
      );
}

class CitizenReportForm extends StatefulWidget {
  final VoidCallback onDone;

  const CitizenReportForm({super.key, required this.onDone});

  @override
  State<CitizenReportForm> createState() => _CitizenReportFormState();
}

class _CitizenReportFormState extends State<CitizenReportForm> {
  final title = TextEditingController();
  final description = TextEditingController();
  final url = TextEditingController();
  final wallet = TextEditingController();

  String category = 'Phishing', message = '', error = '';
  bool busy = false;

  Future<void> submit() async {
    setState(() {
      busy = true;
      error = '';
      message = '';
    });

    try {
      final d = await Api.request('/reports', method: 'POST', body: {
        'category': category,
        'title': title.text.trim(),
        'description': description.text.trim(),
        'suspiciousUrl': url.text.trim(),
        'walletAddress': wallet.text.trim(),
      });

      message =
          'Report submitted successfully. Reference: ${d['report']?['referenceId'] ?? 'created'}';

      title.clear();
      description.clear();
      url.clear();
      wallet.clear();

      widget.onDone();
    } catch (e) {
      error = e.toString();
    } finally {
      if (mounted) setState(() => busy = false);
    }
  }

  @override
  Widget build(BuildContext c) => Card(
        child: ExpansionTile(
          title: const Text(
            'Report Cybercrime',
            style: TextStyle(fontWeight: FontWeight.bold),
          ),
          leading: const Icon(Icons.add_alert, color: blue),
          childrenPadding: const EdgeInsets.all(14),
          children: [
            DropdownButtonFormField<String>(
              initialValue: category,
              decoration: const InputDecoration(labelText: 'Category'),
              items: [
                'Phishing',
                'Crypto Fraud',
                'Investment Scam',
                'UPI/Payment Fraud',
                'Identity Impersonation',
                'Other',
              ].map((x) => DropdownMenuItem(value: x, child: Text(x))).toList(),
              onChanged: (v) => setState(() => category = v ?? category),
            ),
            const SizedBox(height: 10),
            TextField(
              controller: title,
              decoration: const InputDecoration(labelText: 'Report title'),
            ),
            const SizedBox(height: 10),
            TextField(
              controller: description,
              maxLines: 4,
              decoration:
                  const InputDecoration(labelText: 'Describe what happened'),
            ),
            const SizedBox(height: 10),
            TextField(
              controller: url,
              decoration:
                  const InputDecoration(labelText: 'Suspicious URL (optional)'),
            ),
            const SizedBox(height: 10),
            TextField(
              controller: wallet,
              decoration:
                  const InputDecoration(labelText: 'Wallet address (optional)'),
            ),
            if (error.isNotEmpty) ErrorBox(error),
            if (message.isNotEmpty)
              Text(message, style: const TextStyle(color: Colors.green)),
            const SizedBox(height: 10),
            FilledButton(
              onPressed: busy ? null : submit,
              child: Text(busy ? 'Submitting...' : 'Submit report'),
            ),
          ],
        ),
      );
}

String reportLocation(Map<String, dynamic> report) {
  final l = report['location'];
  if (l is! Map) return 'Not supplied';

  final parts = [l['city'], l['district'], l['state']]
      .where((x) => x != null && x.toString().isNotEmpty)
      .map((x) => x.toString())
      .toList();

  return parts.isEmpty ? 'Not supplied' : parts.join(', ');
}

Future<void> showReportDetails(
  BuildContext context,
  Map<String, dynamic> report,
  Map<String, dynamic> user,
  VoidCallback reload,
) async {
  final role = user['role'];
  String status = str(report['status'], 'Submitted');

  final note = TextEditingController();
  final update = TextEditingController();

  List<Map<String, dynamic>> investigators = [];

  if (role == 'admin') {
    try {
      investigators = asMaps(
        (await Api.request('/admin/users'))['users'],
      )
          .where((u) => u['role'] == 'investigator' && u['active'] == true)
          .toList();
    } catch (_) {}
  }

  String? selectedInvestigator = report['assignedTo'] is Map
      ? report['assignedTo']['_id']?.toString()
      : null;

  if (!investigators.any((u) => u['_id']?.toString() == selectedInvestigator)) {
    selectedInvestigator = null;
  }

  await showModalBottomSheet(
    context: context,
    isScrollControlled: true,
    builder: (ctx) => StatefulBuilder(
      builder: (ctx, setSheet) => Padding(
        padding: EdgeInsets.only(
          left: 18,
          right: 18,
          top: 20,
          bottom: MediaQuery.of(ctx).viewInsets.bottom + 20,
        ),
        child: SingleChildScrollView(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            mainAxisSize: MainAxisSize.min,
            children: [
              Row(
                children: [
                  Expanded(
                    child: Text(
                      str(report['referenceId']),
                      style: const TextStyle(
                        fontWeight: FontWeight.bold,
                        fontSize: 18,
                      ),
                    ),
                  ),
                  IconButton(
                    onPressed: () => Navigator.pop(ctx),
                    icon: const Icon(Icons.close),
                  ),
                ],
              ),
              Text(
                str(report['title'], 'Report'),
                style:
                    const TextStyle(fontSize: 20, fontWeight: FontWeight.bold),
              ),
              const SizedBox(height: 8),
              Text(str(report['description'])),
              const SizedBox(height: 10),
              Text('Category: ${str(report['category'])}'),
              Text('Status: $status'),
              Text(
                  'Reporter: ${report['reporter'] is Map ? str(report['reporter']['name']) : 'You'}'),
              Text('URL: ${str(report['suspiciousUrl'], 'Not provided')}'),
              Text('Wallet: ${str(report['walletAddress'], 'Not provided')}'),
              Text('Location: ${reportLocation(report)}'),
              if (role != 'citizen') ...[
                const SizedBox(height: 14),
                if (role == 'admin') ...[
                  const Text(
                    'Assign investigator',
                    style: TextStyle(fontWeight: FontWeight.bold),
                  ),
                  if (investigators.isEmpty)
                    const Text('No active investigator accounts found.'),
                  if (investigators.isNotEmpty)
                    DropdownButtonFormField<String>(
                      initialValue: selectedInvestigator,
                      decoration: const InputDecoration(
                          labelText: 'Select investigator'),
                      items: investigators
                          .map(
                            (u) => DropdownMenuItem<String>(
                              value: u['_id'].toString(),
                              child: Text(
                                  '${str(u['name'])} (${str(u['email'])})'),
                            ),
                          )
                          .toList(),
                      onChanged: (v) =>
                          setSheet(() => selectedInvestigator = v),
                    ),
                  if (investigators.isNotEmpty)
                    OutlinedButton(
                      onPressed: selectedInvestigator == null
                          ? null
                          : () async {
                              try {
                                await Api.request(
                                  '/admin/reports/${report['_id']}/assign',
                                  method: 'PATCH',
                                  body: {
                                    'investigatorId': selectedInvestigator,
                                  },
                                );

                                ScaffoldMessenger.of(context).showSnackBar(
                                  const SnackBar(
                                    content:
                                        Text('Report assigned successfully'),
                                  ),
                                );

                                reload();
                              } catch (e) {
                                ScaffoldMessenger.of(context).showSnackBar(
                                  SnackBar(content: Text(e.toString())),
                                );
                              }
                            },
                      child: const Text('Assign Report'),
                    ),
                  const SizedBox(height: 10),
                ],
                DropdownButtonFormField<String>(
                  initialValue: status,
                  decoration:
                      const InputDecoration(labelText: 'Update report status'),
                  items: [
                    'Submitted',
                    'Under Review',
                    'Investigation',
                    'Resolved',
                    'Closed',
                  ]
                      .map((s) => DropdownMenuItem(value: s, child: Text(s)))
                      .toList(),
                  onChanged: (v) async {
                    if (v == null) return;

                    try {
                      await Api.request(
                        '/reports/${report['_id']}/status',
                        method: 'PATCH',
                        body: {'status': v},
                      );

                      setSheet(() => status = v);
                      reload();
                    } catch (e) {
                      ScaffoldMessenger.of(context).showSnackBar(
                        SnackBar(content: Text(e.toString())),
                      );
                    }
                  },
                ),
                const SizedBox(height: 10),
                TextField(
                  controller: note,
                  maxLines: 2,
                  decoration: const InputDecoration(
                      labelText: 'Private investigator note'),
                ),
                const SizedBox(height: 6),
                FilledButton(
                  onPressed: () async {
                    if (note.text.trim().isEmpty) return;

                    try {
                      await Api.request(
                        '/reports/${report['_id']}/notes',
                        method: 'POST',
                        body: {'text': note.text.trim()},
                      );

                      note.clear();

                      ScaffoldMessenger.of(context).showSnackBar(
                        const SnackBar(content: Text('Private note saved')),
                      );
                    } catch (e) {
                      ScaffoldMessenger.of(context).showSnackBar(
                        SnackBar(content: Text(e.toString())),
                      );
                    }
                  },
                  child: const Text('Save private note'),
                ),
                const SizedBox(height: 10),
                TextField(
                  controller: update,
                  maxLines: 2,
                  decoration: const InputDecoration(
                      labelText: 'Public progress update'),
                ),
                const SizedBox(height: 6),
                OutlinedButton(
                  onPressed: () async {
                    if (update.text.trim().isEmpty) return;

                    try {
                      await Api.request(
                        '/reports/${report['_id']}/updates',
                        method: 'POST',
                        body: {'text': update.text.trim()},
                      );

                      update.clear();

                      ScaffoldMessenger.of(context).showSnackBar(
                        const SnackBar(content: Text('Public update posted')),
                      );
                    } catch (e) {
                      ScaffoldMessenger.of(context).showSnackBar(
                        SnackBar(content: Text(e.toString())),
                      );
                    }
                  },
                  child: const Text('Post public update'),
                ),
              ],
              if (role == 'citizen' && report['publicUpdates'] is List) ...[
                const SizedBox(height: 12),
                const Text(
                  'Public updates',
                  style: TextStyle(fontWeight: FontWeight.bold),
                ),
                ...(report['publicUpdates'] as List).map(
                  (u) => ListTile(
                    contentPadding: EdgeInsets.zero,
                    leading: const Icon(Icons.campaign_outlined),
                    title: Text(str(u is Map ? u['text'] : u)),
                    subtitle: Text(str(u is Map ? u['createdAt'] : '')),
                  ),
                ),
              ],
              const SizedBox(height: 12),
            ],
          ),
        ),
      ),
    ),
  );
}

class UsersPage extends StatefulWidget {
  const UsersPage({super.key});

  @override
  State<UsersPage> createState() => _UsersPageState();
}

class _UsersPageState extends State<UsersPage> {
  List<Map<String, dynamic>> users = [];
  bool busy = true;
  String error = '', message = '';

  final name = TextEditingController();
  final email = TextEditingController();
  final password = TextEditingController();

  Future<void> load() async {
    if (!mounted) return;
    setState(() => busy = true);

    try {
      final d = await Api.request('/admin/users');

      if (mounted) {
        setState(() {
          users = asMaps(d['users']);
          error = '';
        });
      }
    } catch (e) {
      if (mounted) setState(() => error = e.toString());
    } finally {
      if (mounted) setState(() => busy = false);
    }
  }

  @override
  void initState() {
    super.initState();
    load();
  }

  Future<void> create() async {
    try {
      await Api.request('/admin/investigators', method: 'POST', body: {
        'name': name.text.trim(),
        'email': email.text.trim(),
        'password': password.text,
      });

      if (!mounted) return;

      setState(() => message = 'Investigator account created successfully.');

      name.clear();
      email.clear();
      password.clear();

      load();
    } catch (e) {
      if (mounted) setState(() => message = e.toString());
    }
  }

  Future<void> toggle(Map<String, dynamic> u) async {
    try {
      await Api.request(
        '/admin/users/${u['_id']}',
        method: 'PATCH',
        body: {'active': u['active'] != true},
      );

      load();
    } catch (e) {
      if (mounted) setState(() => error = e.toString());
    }
  }

  @override
  Widget build(BuildContext c) => RefreshIndicator(
        onRefresh: load,
        child: ListView(
          padding: const EdgeInsets.all(16),
          children: [
            const PageHeading(
              'Manage Users',
              'Create investigator accounts and manage registered accounts.',
            ),
            GridView.count(
              shrinkWrap: true,
              physics: const NeverScrollableScrollPhysics(),
              crossAxisCount: 2,
              childAspectRatio: 1.7,
              children: [
                StatCard('Total Users', '${users.length}', Icons.people),
                StatCard(
                  'Active',
                  '${users.where((u) => u['active'] == true).length}',
                  Icons.verified_user,
                  color: Colors.green,
                ),
                StatCard(
                  'Inactive',
                  '${users.where((u) => u['active'] == false).length}',
                  Icons.person_off,
                  color: Colors.orange,
                ),
                StatCard(
                  'Investigators',
                  '${users.where((u) => u['role'] == 'investigator').length}',
                  Icons.manage_accounts,
                  color: Colors.purple,
                ),
              ],
            ),
            Card(
              child: ExpansionTile(
                title: const Text(
                  'Create Investigator',
                  style: TextStyle(fontWeight: FontWeight.bold),
                ),
                leading: const Icon(Icons.person_add_alt_1, color: blue),
                childrenPadding: const EdgeInsets.all(14),
                children: [
                  TextField(
                    controller: name,
                    decoration: const InputDecoration(labelText: 'Full name'),
                  ),
                  const SizedBox(height: 10),
                  TextField(
                    controller: email,
                    decoration: const InputDecoration(labelText: 'Email'),
                    keyboardType: TextInputType.emailAddress,
                  ),
                  const SizedBox(height: 10),
                  TextField(
                    controller: password,
                    decoration: const InputDecoration(
                        labelText: 'Temporary password (8+ characters)'),
                  ),
                  const SizedBox(height: 10),
                  FilledButton(
                    onPressed: create,
                    child: const Text('Create Investigator'),
                  ),
                  if (message.isNotEmpty) Text(message),
                ],
              ),
            ),
            const SizedBox(height: 12),
            const Text(
              'Registered Accounts',
              style: TextStyle(fontSize: 18, fontWeight: FontWeight.bold),
            ),
            if (error.isNotEmpty) ErrorBox(error),
            if (busy) const LinearProgressIndicator(),
            ...users.map(
              (u) => Card(
                child: ListTile(
                  leading: CircleAvatar(
                    child: Text(str(u['name'], 'U')[0].toUpperCase()),
                  ),
                  title: Text(str(u['name'])),
                  subtitle: Text(
                    '${str(u['email'])}\n${str(u['role'])} • ${u['active'] == true ? 'Active' : 'Inactive'}',
                  ),
                  isThreeLine: true,
                  trailing: Switch(
                    value: u['active'] == true,
                    onChanged: (_) => toggle(u),
                  ),
                ),
              ),
            ),
          ],
        ),
      );
}

class PhishingPage extends StatefulWidget {
  const PhishingPage({super.key});

  @override
  State<PhishingPage> createState() => _PhishingPageState();
}

class _PhishingPageState extends State<PhishingPage> {
  final url = TextEditingController();

  Map<String, dynamic>? result;
  String error = '';
  bool busy = false;

  Future<void> check() async {
    setState(() {
      busy = true;
      error = '';
      result = null;
    });

    try {
      final data = await Api.request(
        '/intelligence/url-check',
        method: 'POST',
        body: {'url': url.text.trim()},
      );

      if (mounted) setState(() => result = data);
    } catch (e) {
      if (mounted) setState(() => error = e.toString());
    } finally {
      if (mounted) setState(() => busy = false);
    }
  }

  @override
  Widget build(BuildContext c) =>
      ListView(padding: const EdgeInsets.all(16), children: [
        const PageHeading(
          'Phishing Checker',
          'Check suspicious URLs against available threat intelligence.',
        ),
        TextField(
          controller: url,
          decoration: const InputDecoration(
            labelText: 'Website URL',
            hintText: 'https://example.com',
          ),
        ),
        const SizedBox(height: 12),
        FilledButton(
          onPressed: busy ? null : check,
          child: Text(busy ? 'Analyzing...' : 'Analyze URL'),
        ),
        if (error.isNotEmpty) ErrorBox(error),
        if (result != null)
          Card(
            child: Padding(
              padding: const EdgeInsets.all(16),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    '${str(result!['risk'], 'UNKNOWN').toUpperCase()} RISK',
                    style: const TextStyle(
                        fontSize: 20, fontWeight: FontWeight.bold),
                  ),
                  Text(result!['malicious'] == true
                      ? 'Threat indicator found'
                      : 'No confirmed threat match'),
                  Text(
                    'Source: ${str(result!['source'])} ${result!['demo'] == true ? '(DEMO)' : ''}',
                  ),
                  const Divider(),
                  ...(result!['reasons'] is List
                      ? (result!['reasons'] as List).map((x) => Text('• $x'))
                      : <Widget>[]),
                  Text(str(result!['checkedUrl'])),
                ],
              ),
            ),
          ),
        const SizedBox(height: 14),
        const Text(
          'A clean result does not guarantee a website is safe. Never enter passwords or payment details on an untrusted site.',
          style: TextStyle(color: Colors.black54),
        ),
      ]);
}

class CryptoPage extends StatefulWidget {
  const CryptoPage({super.key});

  @override
  State<CryptoPage> createState() => _CryptoPageState();
}

class _CryptoPageState extends State<CryptoPage> {
  final address = TextEditingController();

  String chain = 'ethereum';
  String error = '';
  Map<String, dynamic>? result;
  bool busy = false;

  Future<void> check() async {
    if (address.text.trim().isEmpty) {
      setState(() => error = 'Please enter a wallet address.');
      return;
    }

    setState(() {
      busy = true;
      error = '';
      result = null;
    });

    try {
      final data = await Api.request(
        '/intelligence/wallet-check',
        method: 'POST',
        body: {
          'address': address.text.trim(),
          'chain': chain,
        },
      );

      if (mounted) setState(() => result = data);
    } catch (e) {
      if (mounted) setState(() => error = e.toString());
    } finally {
      if (mounted) setState(() => busy = false);
    }
  }

  Widget transactionCard(dynamic transaction, int index) {
    final tx = transaction is Map
        ? Map<String, dynamic>.from(transaction)
        : <String, dynamic>{'hash': transaction};

    final hash = str(tx['hash']);
    final rawAmount = str(tx['amount'], '0');

    // Convert Ethereum Wei values only.
    // Bitcoin values remain unchanged.
    final amount =
        chain == 'ethereum' ? formatEth(rawAmount) : str(tx['amount']);

    return Card(
      margin: const EdgeInsets.only(bottom: 12),
      elevation: 1,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(14),
        side: const BorderSide(color: Color(0xFFE1E7F0)),
      ),
      child: Padding(
        padding: const EdgeInsets.all(14),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              children: [
                CircleAvatar(
                  radius: 17,
                  backgroundColor: blue.withValues(alpha: 0.10),
                  child: Text(
                    '${index + 1}',
                    style: const TextStyle(
                      color: blue,
                      fontWeight: FontWeight.bold,
                    ),
                  ),
                ),
                const SizedBox(width: 10),
                Expanded(
                  child: Text(
                    'Transaction ${index + 1}',
                    style: const TextStyle(
                      fontWeight: FontWeight.bold,
                      fontSize: 15,
                      color: navy,
                    ),
                  ),
                ),
                const Icon(
                  Icons.receipt_long_outlined,
                  color: Colors.grey,
                  size: 20,
                ),
              ],
            ),
            const SizedBox(height: 14),
            const Text(
              'TRANSACTION HASH',
              style: TextStyle(
                fontSize: 10,
                fontWeight: FontWeight.bold,
                color: Colors.black54,
                letterSpacing: 0.7,
              ),
            ),
            const SizedBox(height: 6),
            Container(
              width: double.infinity,
              padding: const EdgeInsets.all(10),
              decoration: BoxDecoration(
                color: canvas,
                borderRadius: BorderRadius.circular(9),
              ),
              child: SelectableText(
                hash,
                style: const TextStyle(
                  fontSize: 11,
                  height: 1.5,
                  fontFamily: 'monospace',
                  color: navy,
                ),
              ),
            ),
            const SizedBox(height: 12),
            Row(
              children: [
                const Icon(
                  Icons.account_balance_wallet_outlined,
                  size: 18,
                  color: blue,
                ),
                const SizedBox(width: 7),
                const Expanded(
                  child: Text(
                    'Amount',
                    style: TextStyle(color: Colors.black54),
                  ),
                ),
                Flexible(
                  child: Text(
                    amount,
                    textAlign: TextAlign.end,
                    style: const TextStyle(
                      fontWeight: FontWeight.bold,
                      fontSize: 15,
                      color: navy,
                    ),
                  ),
                ),
              ],
            ),
          ],
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final transactions = result?['transactions'] is List
        ? result!['transactions'] as List
        : <dynamic>[];

    final balance = result?['balance'];

    final balanceText = balance == null
        ? 'Not supplied'
        : result!['balanceUnit'] == 'wei'
            ? formatEth(balance.toString())
            : str(balance, 'Not supplied');

    return ListView(
      padding: const EdgeInsets.all(16),
      children: [
        const PageHeading(
          'Crypto Tracker',
          'Inspect publicly available blockchain wallet activity.',
        ),
        SectionCard(
          title: 'Wallet Search',
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              DropdownButtonFormField<String>(
                initialValue: chain,
                decoration: const InputDecoration(
                  labelText: 'Blockchain',
                  prefixIcon: Icon(Icons.currency_bitcoin),
                ),
                items: const [
                  DropdownMenuItem(
                    value: 'ethereum',
                    child: Text('Ethereum'),
                  ),
                  DropdownMenuItem(
                    value: 'bitcoin',
                    child: Text('Bitcoin'),
                  ),
                ],
                onChanged: (v) => setState(() => chain = v ?? chain),
              ),
              const SizedBox(height: 12),
              TextField(
                controller: address,
                decoration: const InputDecoration(
                  labelText: 'Wallet address',
                  hintText: 'Enter wallet address',
                  prefixIcon: Icon(Icons.account_balance_wallet_outlined),
                ),
              ),
              const SizedBox(height: 14),
              FilledButton.icon(
                onPressed: busy ? null : check,
                icon: const Icon(Icons.search),
                label: Text(busy ? 'Looking up...' : 'Track Wallet'),
                style: FilledButton.styleFrom(
                  padding: const EdgeInsets.all(15),
                ),
              ),
            ],
          ),
        ),
        if (error.isNotEmpty) ...[
          const SizedBox(height: 12),
          ErrorBox(error),
        ],
        if (busy) ...[
          const SizedBox(height: 16),
          const Center(child: CircularProgressIndicator()),
        ],
        if (result != null) ...[
          const SizedBox(height: 16),
          SectionCard(
            title: 'Wallet Information',
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  children: [
                    const Icon(Icons.verified_outlined, color: Colors.green),
                    const SizedBox(width: 8),
                    Text(
                      result!['demo'] == true ? 'DEMO DATA' : 'PUBLIC DATA',
                      style: const TextStyle(
                        fontWeight: FontWeight.bold,
                        color: navy,
                      ),
                    ),
                  ],
                ),
                const Divider(height: 24),
                const Text('Blockchain',
                    style: TextStyle(color: Colors.black54)),
                Text(
                  str(result!['chain']).toUpperCase(),
                  style: const TextStyle(fontWeight: FontWeight.bold),
                ),
                const SizedBox(height: 12),
                const Text('Wallet Address',
                    style: TextStyle(color: Colors.black54)),
                SelectableText(
                  str(result!['address']),
                  style: const TextStyle(fontSize: 12, color: navy),
                ),
                const SizedBox(height: 12),
                const Text('Wallet Balance',
                    style: TextStyle(color: Colors.black54)),
                Text(
                  balanceText,
                  style: const TextStyle(
                    fontSize: 20,
                    fontWeight: FontWeight.bold,
                    color: navy,
                  ),
                ),
              ],
            ),
          ),
          const SizedBox(height: 18),
          PageHeading(
            'Wallet Activity',
            '${transactions.length} transactions found',
          ),
          if (transactions.isEmpty)
            const Center(child: Text('No transactions found.')),
          ...transactions.asMap().entries.map(
                (entry) => transactionCard(entry.value, entry.key),
              ),
          if (result!['note'] != null) ...[
            const SizedBox(height: 10),
            Text(
              str(result!['note']),
              style: const TextStyle(
                fontSize: 12,
                color: Colors.black54,
              ),
            ),
          ],
        ],
      ],
    );
  }
}

class MapPage extends StatefulWidget {
  const MapPage({super.key});

  @override
  State<MapPage> createState() => _MapPageState();
}

class _MapPageState extends State<MapPage> {
  List<Map<String, dynamic>> reports = [];
  Map<String, dynamic> analytics = {};
  String error = '';
  bool busy = true;

  Future<void> load() async {
    if (!mounted) return;
    setState(() => busy = true);

    try {
      final a = await Api.request('/intelligence/analytics');
      final r = await Api.request('/reports');

      if (mounted) {
        setState(() {
          analytics = a;
          reports = asMaps(r['reports']);
          error = '';
        });
      }
    } catch (e) {
      if (mounted) setState(() => error = e.toString());
    } finally {
      if (mounted) setState(() => busy = false);
    }
  }

  @override
  void initState() {
    super.initState();
    load();
  }

  double? getLat(Map<String, dynamic> r) {
    final l = r['location'];
    if (l is! Map) return null;
    return double.tryParse(l['lat']?.toString() ?? '');
  }

  double? getLng(Map<String, dynamic> r) {
    final l = r['location'];
    if (l is! Map) return null;
    return double.tryParse(l['lng']?.toString() ?? '');
  }

  List<Map<String, dynamic>> get mappedReports {
    return reports.where((r) {
      final lat = getLat(r);
      final lng = getLng(r);

      return lat != null &&
          lng != null &&
          lat >= -90 &&
          lat <= 90 &&
          lng >= -180 &&
          lng <= 180;
    }).toList();
  }

  Set<Marker> get markers {
    return mappedReports.asMap().entries.map((entry) {
      final index = entry.key;
      final r = entry.value;

      return Marker(
        markerId: MarkerId(
          r['_id']?.toString() ?? 'report_$index',
        ),
        position: LatLng(getLat(r)!, getLng(r)!),
        infoWindow: InfoWindow(
          title: str(r['title'], 'Cybercrime Report'),
          snippet: '${str(r['category'])} • ${str(r['status'])}',
        ),
        icon: BitmapDescriptor.defaultMarkerWithHue(
          r['status'] == 'Resolved'
              ? BitmapDescriptor.hueGreen
              : BitmapDescriptor.hueRed,
        ),
      );
    }).toSet();
  }

  @override
  Widget build(BuildContext c) {
    final cats = asMaps(analytics['byCategory']);

    final firstLocation = mappedReports.isNotEmpty
        ? LatLng(
            getLat(mappedReports.first)!,
            getLng(mappedReports.first)!,
          )
        : const LatLng(16.3067, 80.4365);

    return RefreshIndicator(
      onRefresh: load,
      child: ListView(
        padding: const EdgeInsets.all(16),
        children: [
          const PageHeading(
            'Cybercrime Map',
            'Geographic incident overview and complaint patterns.',
          ),
          if (error.isNotEmpty) ErrorBox(error),
          if (busy) const LinearProgressIndicator(),
          SectionCard(
            title: 'Live Cybercrime Map',
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  children: [
                    const Icon(Icons.location_on, color: Colors.red),
                    const SizedBox(width: 6),
                    Expanded(
                      child: Text(
                        '${mappedReports.length} reports with GPS coordinates',
                        style: const TextStyle(
                          fontWeight: FontWeight.w600,
                        ),
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 12),
                SizedBox(
                  height: 360,
                  child: ClipRRect(
                    borderRadius: BorderRadius.circular(14),
                    child: GoogleMap(
                      initialCameraPosition: CameraPosition(
                        target: firstLocation,
                        zoom: mappedReports.isEmpty ? 11 : 12,
                      ),
                      markers: markers,
                      mapType: MapType.normal,
                      zoomControlsEnabled: true,
                      myLocationButtonEnabled: false,
                      mapToolbarEnabled: true,
                    ),
                  ),
                ),
                const SizedBox(height: 10),
                const Text(
                  'Red marker: Active reports. Green marker: Resolved reports.',
                  style: TextStyle(
                    fontSize: 12,
                    color: Colors.black54,
                  ),
                ),
                if (mappedReports.isEmpty)
                  const Padding(
                    padding: EdgeInsets.only(top: 10),
                    child: Text(
                      'No reports with GPS coordinates yet. Reports containing only city or district names cannot be shown as exact map markers.',
                      style: TextStyle(color: Colors.orange),
                    ),
                  ),
              ],
            ),
          ),
          SectionCard(
            title: 'Reports with location data',
            child: reports.isEmpty
                ? const Text('No reports found.')
                : Column(
                    children: reports.map((r) {
                      final l = r['location'];
                      final locationText = l is Map
                          ? [
                              l['city'],
                              l['district'],
                              l['state'],
                            ]
                              .where(
                                  (x) => x != null && x.toString().isNotEmpty)
                              .join(', ')
                          : 'Location unavailable';

                      return ListTile(
                        contentPadding: EdgeInsets.zero,
                        leading: const Icon(
                          Icons.location_on,
                          color: Colors.red,
                        ),
                        title: Text(
                          str(r['title'], 'Cybercrime report'),
                        ),
                        subtitle: Text(locationText),
                        trailing: StatusPill(
                          str(r['status'], 'Submitted'),
                        ),
                      );
                    }).toList(),
                  ),
          ),
          SectionCard(
            title: 'Reports by category',
            child: cats.isEmpty
                ? const Text('No category data yet.')
                : Column(
                    children: cats.map((x) {
                      return Padding(
                        padding: const EdgeInsets.symmetric(vertical: 5),
                        child: Row(
                          children: [
                            Expanded(child: Text(str(x['_id']))),
                            Text(
                              '${x['count'] ?? 0}',
                              style: const TextStyle(
                                fontWeight: FontWeight.bold,
                              ),
                            ),
                          ],
                        ),
                      );
                    }).toList(),
                  ),
          ),
        ],
      ),
    );
  }
}

class NotificationsPage extends StatefulWidget {
  const NotificationsPage({super.key});

  @override
  State<NotificationsPage> createState() => _NotificationsPageState();
}

class _NotificationsPageState extends State<NotificationsPage> {
  List<Map<String, dynamic>> items = [];
  String error = '';
  bool busy = true;

  Future<void> load() async {
    if (!mounted) return;
    setState(() => busy = true);

    try {
      final d = await Api.request('/reports/notifications');

      if (mounted) {
        setState(() {
          items = asMaps(d['notifications']);
          error = '';
        });
      }
    } catch (e) {
      if (mounted) setState(() => error = e.toString());
    } finally {
      if (mounted) setState(() => busy = false);
    }
  }

  @override
  void initState() {
    super.initState();
    load();
  }

  Future<void> mark(Map<String, dynamic> n) async {
    try {
      await Api.request(
        '/reports/${n['reportId'] ?? n['report']}/notifications/${n['_id'] ?? n['id']}/read',
        method: 'PATCH',
      );

      load();
    } catch (e) {
      if (mounted) setState(() => error = e.toString());
    }
  }

  @override
  Widget build(BuildContext c) => RefreshIndicator(
        onRefresh: load,
        child: ListView(
          padding: const EdgeInsets.all(16),
          children: [
            const PageHeading(
              'Notifications',
              'Updates about reports and account activity.',
            ),
            if (error.isNotEmpty) ErrorBox(error),
            if (busy) const LinearProgressIndicator(),
            if (!busy && items.isEmpty)
              const Text('No notifications available.'),
            ...items.map(
              (n) => Card(
                child: ListTile(
                  leading: Icon(
                    n['read'] == true
                        ? Icons.notifications_none
                        : Icons.notifications_active,
                    color: n['read'] == true ? Colors.grey : blue,
                  ),
                  title:
                      Text(str(n['title'], str(n['message'], 'Notification'))),
                  subtitle: Text(str(n['message'], str(n['createdAt']))),
                  trailing: n['read'] == true
                      ? const Icon(Icons.done, color: Colors.green)
                      : TextButton(
                          onPressed: () => mark(n),
                          child: const Text('Mark read'),
                        ),
                ),
              ),
            ),
          ],
        ),
      );
}

class ProfilePage extends StatelessWidget {
  final Map<String, dynamic> user;
  final VoidCallback onLogout;

  const ProfilePage({
    super.key,
    required this.user,
    required this.onLogout,
  });

  @override
  Widget build(BuildContext c) =>
      ListView(padding: const EdgeInsets.all(16), children: [
        const PageHeading(
          'My Profile',
          'Your CyberShield account information.',
        ),
        Card(
          child: Padding(
            padding: const EdgeInsets.all(20),
            child: Column(
              children: [
                CircleAvatar(
                  radius: 38,
                  backgroundColor: blue.withValues(alpha: .12),
                  child: Text(
                    str(user['name'], 'U')[0].toUpperCase(),
                    style: const TextStyle(
                      fontSize: 30,
                      color: blue,
                      fontWeight: FontWeight.bold,
                    ),
                  ),
                ),
                const SizedBox(height: 12),
                Text(
                  str(user['name']),
                  style: const TextStyle(
                    fontWeight: FontWeight.bold,
                    fontSize: 20,
                  ),
                ),
                Text(
                  str(user['email']),
                  style: const TextStyle(color: Colors.black54),
                ),
                const Divider(height: 28),
                ListTile(
                  leading: const Icon(Icons.badge_outlined),
                  title: const Text('Account role'),
                  subtitle: Text(str(user['role']).toUpperCase()),
                ),
                ListTile(
                  leading: const Icon(Icons.verified_user_outlined),
                  title: const Text('Account status'),
                  subtitle: const Text('Active'),
                ),
              ],
            ),
          ),
        ),
        const SizedBox(height: 12),
        OutlinedButton.icon(
          onPressed: onLogout,
          icon: const Icon(Icons.logout),
          label: const Text('Sign out'),
        ),
      ]);
}
