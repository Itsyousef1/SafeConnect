import 'dart:convert';
import 'package:flutter/material.dart';
import 'package:http/http.dart' as http;

import 'main_navigation.dart';

class EmergencyContactsPage extends StatefulWidget {
  final String token;

  /// true = after first login (no back button + skip button)
  /// false = opened from profile (back enabled, no skip)
  final bool isOnboarding;

  const EmergencyContactsPage({
    super.key,
    required this.token,
    required this.isOnboarding,
  });

  @override
  State<EmergencyContactsPage> createState() => _EmergencyContactsPageState();
}

class _EmergencyContactsPageState extends State<EmergencyContactsPage> {
  bool loading = true;
  bool saving = false;

  final _name1 = TextEditingController();
  final _phone1 = TextEditingController();
  final _rel1 = TextEditingController();

  final _name2 = TextEditingController();
  final _phone2 = TextEditingController();
  final _rel2 = TextEditingController();

  final _name3 = TextEditingController();
  final _phone3 = TextEditingController();
  final _rel3 = TextEditingController();

  @override
  void initState() {
    super.initState();
    loadContacts();
  }

  @override
  void dispose() {
    _name1.dispose();
    _phone1.dispose();
    _rel1.dispose();

    _name2.dispose();
    _phone2.dispose();
    _rel2.dispose();

    _name3.dispose();
    _phone3.dispose();
    _rel3.dispose();
    super.dispose();
  }

  // -----------------------------
  // API: GET contacts
  // -----------------------------
  Future<void> loadContacts() async {
    setState(() => loading = true);

    final url = Uri.parse("http://10.117.253.35:8000/api/emergency-contacts");

    try {
      final res = await http.get(
        url,
        headers: {
          "Accept": "application/json",
          "Authorization": "Bearer ${widget.token}",
        },
      );

      if (res.statusCode == 200) {
        final body = jsonDecode(res.body);

        final List contacts = body is List
            ? body
            : (body is Map && body["contacts"] is List ? body["contacts"] : []);

        // sort by priority
        contacts.sort((a, b) {
          final pa = (a["priority"] ?? 99);
          final pb = (b["priority"] ?? 99);
          return (pa as int).compareTo(pb as int);
        });

        _fillFrom(contacts, 1);
        _fillFrom(contacts, 2);
        _fillFrom(contacts, 3);
      }
    } catch (_) {
      // ignore
    } finally {
      setState(() => loading = false);
    }
  }

  void _fillFrom(List contacts, int priority) {
    Map? found;
    for (final c in contacts) {
      if (c is Map && c["priority"] == priority) {
        found = c;
        break;
      }
    }
    if (found == null) return;

    if (priority == 1) {
      _name1.text = found["name"]?.toString() ?? "";
      _phone1.text = found["phone"]?.toString() ?? "";
      _rel1.text = found["relationship"]?.toString() ?? "";
    } else if (priority == 2) {
      _name2.text = found["name"]?.toString() ?? "";
      _phone2.text = found["phone"]?.toString() ?? "";
      _rel2.text = found["relationship"]?.toString() ?? "";
    } else {
      _name3.text = found["name"]?.toString() ?? "";
      _phone3.text = found["phone"]?.toString() ?? "";
      _rel3.text = found["relationship"]?.toString() ?? "";
    }
  }

  // -----------------------------
  // Validation helpers
  // -----------------------------
  bool _hasAnyPhone() {
    return _phone1.text.trim().isNotEmpty ||
        _phone2.text.trim().isNotEmpty ||
        _phone3.text.trim().isNotEmpty;
  }

  bool _isValidPhone(String v) {
    final s = v.trim();
    if (s.isEmpty) return true; // empty allowed
    final cleaned = s.replaceAll(RegExp(r"\s+"), "");
    return RegExp(r"^\+?[0-9]{7,15}$").hasMatch(cleaned);
  }

  bool _validate({required bool allowEmptyAll}) {
    // If onboarding and user wants to skip, allow empty.
    if (!allowEmptyAll && !_hasAnyPhone()) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text("Add at least 1 emergency contact phone")),
      );
      return false;
    }

    // validate format if entered
    if (!_isValidPhone(_phone1.text) ||
        !_isValidPhone(_phone2.text) ||
        !_isValidPhone(_phone3.text)) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text("Please enter valid phone numbers")),
      );
      return false;
    }

    // avoid duplicates (only non-empty)
    final phones = [
      _phone1.text.trim(),
      _phone2.text.trim(),
      _phone3.text.trim(),
    ].where((p) => p.isNotEmpty).toList();

    final set = <String>{};
    for (final p in phones) {
      final cleaned = p.replaceAll(RegExp(r"\s+"), "");
      if (set.contains(cleaned)) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text("Duplicate phone numbers are not allowed")),
        );
        return false;
      }
      set.add(cleaned);
    }

    return true;
  }

  // -----------------------------
  // API: SAVE (PUT /emergency-contacts)
  // -----------------------------
  Future<void> saveContacts({required bool allowEmptyAll}) async {
    if (!_validate(allowEmptyAll: allowEmptyAll)) return;

    setState(() => saving = true);

    final url = Uri.parse("http://192.168.0.106:8000/api/emergency-contacts");

    final contacts = [
      {
        "priority": 1,
        "name": _name1.text.trim(),
        "phone": _phone1.text.trim(),
        "relationship": _rel1.text.trim(),
      },
      {
        "priority": 2,
        "name": _name2.text.trim(),
        "phone": _phone2.text.trim(),
        "relationship": _rel2.text.trim(),
      },
      {
        "priority": 3,
        "name": _name3.text.trim(),
        "phone": _phone3.text.trim(),
        "relationship": _rel3.text.trim(),
      },
    ].where((c) => (c["phone"] as String).trim().isNotEmpty).toList();

    final payload = {"contacts": contacts};

    try {
      // ✅ PUT (not POST)
      final res = await http.put(
        url,
        headers: {
          "Content-Type": "application/json",
          "Accept": "application/json",
          "Authorization": "Bearer ${widget.token}",
        },
        body: jsonEncode(payload),
      );

      if (res.statusCode == 200 || res.statusCode == 201) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text("✅ Emergency contacts saved")),
        );

        if (widget.isOnboarding) {
          Navigator.pushReplacement(
            context,
            MaterialPageRoute(builder: (_) => MainNavigation(token: widget.token)),
          );
        } else {
          Navigator.pop(context);
        }
      } else {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text("❌ Save failed: ${res.body}")),
        );
      }
    } catch (e) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text("❌ Network error: $e")),
      );
    } finally {
      setState(() => saving = false);
    }
  }

  // -----------------------------
  // Onboarding Skip (no save)
  // -----------------------------
  void skip() {
    Navigator.pushReplacement(
      context,
      MaterialPageRoute(builder: (_) => MainNavigation(token: widget.token)),
    );
  }

  // -----------------------------
  // UI
  // -----------------------------
  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: Text(widget.isOnboarding ? "Emergency Setup" : "Emergency Contacts"),
        centerTitle: true,
        automaticallyImplyLeading: !widget.isOnboarding,
      ),
      body: loading
          ? const Center(child: CircularProgressIndicator())
          : Stack(
              children: [
                SingleChildScrollView(
                  padding: const EdgeInsets.all(16),
                  child: Column(
                    children: [
                      Container(
                        width: double.infinity,
                        padding: const EdgeInsets.all(14),
                        decoration: BoxDecoration(
                          color: Colors.orange.shade50,
                          borderRadius: BorderRadius.circular(12),
                          border: Border.all(color: Colors.orange.shade100),
                        ),
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(
                              "Add up to 3 emergency contacts",
                              style: TextStyle(
                                fontSize: 16,
                                fontWeight: FontWeight.bold,
                                color: Colors.orange.shade900,
                              ),
                            ),
                            const SizedBox(height: 6),
                            const Text(
                              "These contacts can receive an SMS if you send an SOS.\n"
                              "Priority 1 will be notified first.",
                            ),
                          ],
                        ),
                      ),
                      const SizedBox(height: 16),

                      contactCard(
                        priority: 1,
                        title: "Priority 1 (Highest)",
                        nameCtrl: _name1,
                        phoneCtrl: _phone1,
                        relCtrl: _rel1,
                        color: Colors.red,
                      ),
                      const SizedBox(height: 14),

                      contactCard(
                        priority: 2,
                        title: "Priority 2",
                        nameCtrl: _name2,
                        phoneCtrl: _phone2,
                        relCtrl: _rel2,
                        color: Colors.orange,
                      ),
                      const SizedBox(height: 14),

                      contactCard(
                        priority: 3,
                        title: "Priority 3",
                        nameCtrl: _name3,
                        phoneCtrl: _phone3,
                        relCtrl: _rel3,
                        color: Colors.blue,
                      ),

                      const SizedBox(height: 22),

                      SizedBox(
                        width: double.infinity,
                        child: ElevatedButton(
                          onPressed: saving
                              ? null
                              : () => saveContacts(
                                    // onboarding can still save even if empty (if they want)
                                    allowEmptyAll: widget.isOnboarding,
                                  ),
                          style: ElevatedButton.styleFrom(
                            backgroundColor: Colors.black,
                            padding: const EdgeInsets.symmetric(vertical: 14),
                            shape: RoundedRectangleBorder(
                              borderRadius: BorderRadius.circular(12),
                            ),
                          ),
                          child: saving
                              ? const SizedBox(
                                  height: 20,
                                  width: 20,
                                  child: CircularProgressIndicator(
                                    color: Colors.white,
                                    strokeWidth: 2,
                                  ),
                                )
                              : Text(widget.isOnboarding ? "Save & Continue" : "Save Changes"),
                        ),
                      ),

                      const SizedBox(height: 50),
                    ],
                  ),
                ),

                // Skip arrow bottom-right (onboarding only)
                if (widget.isOnboarding)
                  Positioned(
                    right: 16,
                    bottom: 16,
                    child: FloatingActionButton(
                      onPressed: skip,
                      backgroundColor: Colors.white,
                      elevation: 3,
                      child: const Icon(Icons.arrow_forward, color: Colors.black),
                    ),
                  ),
              ],
            ),
    );
  }

  Widget contactCard({
    required int priority,
    required String title,
    required TextEditingController nameCtrl,
    required TextEditingController phoneCtrl,
    required TextEditingController relCtrl,
    required Color color,
  }) {
    return Container(
      width: double.infinity,
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(14),
        border: Border.all(color: Colors.grey.shade200),
        boxShadow: [
          BoxShadow(
            color: Colors.black.withOpacity(0.04),
            blurRadius: 10,
            offset: const Offset(0, 6),
          ),
        ],
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 5),
                decoration: BoxDecoration(
                  color: color.withOpacity(0.12),
                  borderRadius: BorderRadius.circular(999),
                  border: Border.all(color: color.withOpacity(0.35)),
                ),
                child: Text(
                  title,
                  style: TextStyle(fontWeight: FontWeight.bold, color: color),
                ),
              ),
            ],
          ),
          const SizedBox(height: 12),

          TextField(
            controller: nameCtrl,
            decoration: const InputDecoration(
              labelText: "Name",
              border: OutlineInputBorder(),
              prefixIcon: Icon(Icons.person),
            ),
          ),
          const SizedBox(height: 10),

          TextField(
            controller: phoneCtrl,
            keyboardType: TextInputType.phone,
            decoration: InputDecoration(
              labelText: "Phone Number",
              border: const OutlineInputBorder(),
              prefixIcon: const Icon(Icons.phone),
              helperText: priority == 1 ? "Recommended" : "Optional",
            ),
          ),
          const SizedBox(height: 10),

          TextField(
            controller: relCtrl,
            decoration: const InputDecoration(
              labelText: "Relationship (optional)",
              border: OutlineInputBorder(),
              prefixIcon: Icon(Icons.group),
            ),
          ),
        ],
      ),
    );
  }
}