import 'dart:convert';
import 'package:http/http.dart' as http;
import 'package:shared_preferences/shared_preferences.dart';
import 'config.dart';

class Api {
  static Future<String?> token() async => (await SharedPreferences.getInstance()).getString('token');
  static Future<Map<String, dynamic>> request(
    String path, {String method = 'GET', Map<String, dynamic>? body, Map<String, String>? query}
  ) async {
    final t = await token();
    final headers = <String, String>{'Content-Type': 'application/json', if (t != null) 'Authorization': 'Bearer $t'};
    final uri = Uri.parse('${AppConfig.apiBaseUrl}$path').replace(queryParameters: query);
    late http.Response response;
    if (method == 'POST') {
      response = await http.post(uri, headers: headers, body: jsonEncode(body ?? {})).timeout(const Duration(seconds: 25));
    } else if (method == 'PATCH') {
      response = await http.patch(uri, headers: headers, body: jsonEncode(body ?? {})).timeout(const Duration(seconds: 25));
    } else {
      response = await http.get(uri, headers: headers).timeout(const Duration(seconds: 25));
    }
    dynamic decoded;
    try { decoded = jsonDecode(response.body); } catch (_) { decoded = <String, dynamic>{'message': response.body}; }
    if (response.statusCode >= 400) throw Exception(decoded is Map ? (decoded['message'] ?? 'Request failed') : 'Request failed');
    return decoded is Map<String, dynamic> ? decoded : <String, dynamic>{};
  }
  static Future<void> saveSession(Map data) async {
    final p = await SharedPreferences.getInstance();
    await p.setString('token', data['token']?.toString() ?? '');
    await p.setString('user', jsonEncode(data['user'] ?? {}));
  }
  static Future<Map<String, dynamic>?> session() async {
    final p = await SharedPreferences.getInstance();
    final s = p.getString('user');
    if (s == null || s.isEmpty) return null;
    return Map<String, dynamic>.from(jsonDecode(s));
  }
  static Future<void> logout() async {
    final p = await SharedPreferences.getInstance();
    await p.remove('token'); await p.remove('user');
  }
}
