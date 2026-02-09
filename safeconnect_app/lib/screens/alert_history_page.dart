import 'dart:convert';
import 'package:flutter/material.dart';
import 'package:http/http.dart' as http;
import 'alert_details_page.dart';

class AlertHistoryPage extends StatefulWidget {
  final String token;

  const AlertHistoryPage({super.key, required this.token});

  @override
  State<AlertHistoryPage> createState() => _AlertHistoryPageState();
}

class _AlertHistoryPageState extends State<AlertHistoryPage> {
  bool loading = true;
  List alerts = [];

  @override
  void initState() {
    super.initState();
    fetchAlerts();
  }

  // ----------------------------------
  // FETCH ALERTS
  // ----------------------------------
  Future<void> fetchAlerts() async {
  final url = Uri.parse("http://10.117.253.35:8000/api/alerts/history");

  try {
    final response = await http.get(
      url,
      headers: {
        "Accept": "application/json",
        "Content-Type": "application/json",
        "Authorization": "Bearer ${widget.token}",
      },
    );

    // ✅ DEBUG: see the real reason
    debugPrint("HISTORY STATUS: ${response.statusCode}");
    debugPrint("HISTORY BODY: ${response.body}");

    if (response.statusCode == 200) {
      final data = jsonDecode(response.body);

      setState(() {
        // backend might return {data:[...]} OR just [...]
        alerts = data is List ? data : (data['data'] ?? []);
        loading = false;
      });
    } else {
      // ✅ show real backend message
      String msg;
      try {
        final err = jsonDecode(response.body);
        msg = err['message']?.toString() ?? response.body;
      } catch (_) {
        msg = response.body;
      }

      throw Exception("HTTP ${response.statusCode}: $msg");
    }
  } catch (e) {
    setState(() => loading = false);
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(content: Text("Error: $e")),
    );
  }
}

  // ----------------------------------
  // STATUS COLOR (BACKEND SAFE)
  // ----------------------------------
  Color statusColor(String status) {
    switch (status.toLowerCase()) {
      case "active":
        return Colors.orange;
      case "resolved":
        return Colors.green;
      default:
        return Colors.grey;
    }
  }

  // ----------------------------------
  // UI
  // ----------------------------------
  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text("Alert History"),
        centerTitle: true,
      ),
      body: loading
          ? const Center(child: CircularProgressIndicator())
          : alerts.isEmpty
              ? const Center(child: Text("No alerts found"))
              : ListView.builder(
                  padding: const EdgeInsets.all(16),
                  itemCount: alerts.length,
                  itemBuilder: (context, index) {
                    final alert = alerts[index];

                    final String type =
                        alert['type'] ?? "SOS";
                    final String status =
                        alert['status'] ?? "active";
                    final String description =
                        alert['description'] ?? "No description";

                    final String date =
                        alert['created_at'] != null
                            ? alert['created_at']
                                .toString()
                                .replaceFirst("T", " ")
                                .substring(0, 16)
                            : "Unknown date";

                    IconData icon;
                    Color color;

                    switch (type.toLowerCase()) {
                      case "fire":
                        icon = Icons.local_fire_department;
                        color = Colors.red;
                        break;
                      case "medical":
                        icon = Icons.medical_services;
                        color = Colors.green;
                        break;
                      default:
                        icon = Icons.local_police;
                        color = Colors.blue;
                    }

                    return GestureDetector(
                      onTap: () {
                        Navigator.push(
                          context,
                          MaterialPageRoute(
                            builder: (_) =>
                                AlertDetailsPage(alert: alert),
                          ),
                        );
                      },
                      child: Card(
                        elevation: 3,
                        margin: const EdgeInsets.only(bottom: 15),
                        shape: RoundedRectangleBorder(
                          borderRadius: BorderRadius.circular(12),
                        ),
                        child: Padding(
                          padding: const EdgeInsets.all(16),
                          child: Column(
                            crossAxisAlignment:
                                CrossAxisAlignment.start,
                            children: [
                              Row(
                                children: [
                                  Icon(icon, color: color, size: 28),
                                  const SizedBox(width: 10),
                                  Text(
                                    type.toUpperCase(),
                                    style: TextStyle(
                                      fontSize: 20,
                                      fontWeight: FontWeight.bold,
                                      color: color,
                                    ),
                                  ),
                                ],
                              ),

                              const SizedBox(height: 10),

                              Text(
                                description,
                                style:
                                    const TextStyle(fontSize: 16),
                              ),

                              const SizedBox(height: 10),

                              Row(
                                mainAxisAlignment:
                                    MainAxisAlignment.spaceBetween,
                                children: [
                                  Text(
                                    date,
                                    style: TextStyle(
                                      fontSize: 14,
                                      color:
                                          Colors.grey.shade700,
                                    ),
                                  ),
                                  Container(
                                    padding:
                                        const EdgeInsets.symmetric(
                                            horizontal: 10,
                                            vertical: 5),
                                    decoration: BoxDecoration(
                                      color: statusColor(status)
                                          .withOpacity(0.15),
                                      borderRadius:
                                          BorderRadius.circular(8),
                                    ),
                                    child: Text(
                                      status.toUpperCase(),
                                      style: TextStyle(
                                        color:
                                            statusColor(status),
                                        fontWeight:
                                            FontWeight.bold,
                                      ),
                                    ),
                                  ),
                                ],
                              )
                            ],
                          ),
                        ),
                      ),
                    );
                  },
                ),
    );
  }
}
