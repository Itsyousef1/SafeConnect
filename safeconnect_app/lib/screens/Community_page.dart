import 'dart:convert';
import 'package:flutter/material.dart';
import 'package:http/http.dart' as http;

import 'community_alert_details_page.dart';
import 'add_community_alert_page.dart';

class CommunityAlertsPage extends StatefulWidget {
  final String token;

  const CommunityAlertsPage({super.key, required this.token});

  @override
  State<CommunityAlertsPage> createState() => _CommunityAlertsPageState();
}

class _CommunityAlertsPageState extends State<CommunityAlertsPage> {
  bool loading = true;
  List alerts = [];

  @override
  void initState() {
    super.initState();
    fetchCommunityAlerts();
  }

  // ----------------------------------
  // FETCH COMMUNITY ALERTS (BACKEND)
  // ----------------------------------
  Future<void> fetchCommunityAlerts() async {
    final url =
        Uri.parse("http://10.117.253.35:8000/api/community/alerts");

    try {
      final response = await http.get(
        url,
        headers: {
          "Accept": "application/json",
          "Authorization": "Bearer ${widget.token}",
        },
      );

      if (response.statusCode == 200) {
        setState(() {
          alerts = jsonDecode(response.body);
          loading = false;
        });
      } else {
        throw Exception("Failed to load community alerts");
      }
    } catch (e) {
      setState(() => loading = false);
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text("Error: $e")),
      );
    }
  }

  // ----------------------------------
  // ICON & COLOR BASED ON CATEGORY
  // ----------------------------------
  IconData getIcon(String category) {
    switch (category.toLowerCase()) {
      case "fire / smoke":
        return Icons.local_fire_department;
      case "traffic / accident":
        return Icons.car_crash;
      case "power / utility issue":
        return Icons.power;
      default:
        return Icons.person_pin_circle;
    }
  }

  Color getColor(String category) {
    switch (category.toLowerCase()) {
      case "fire / smoke":
        return Colors.red;
      case "traffic / accident":
        return Colors.orange;
      case "power / utility issue":
        return Colors.green;
      default:
        return Colors.blue;
    }
  }

  // ----------------------------------
  // UI
  // ----------------------------------
  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text("Community Alerts"),
        elevation: 0,
        backgroundColor: Colors.white,
        foregroundColor: Colors.black,
      ),
      backgroundColor: Colors.white,

      body: loading
          ? const Center(child: CircularProgressIndicator())
          : alerts.isEmpty
              ? const Center(child: Text("No community alerts yet"))
              : ListView.builder(
                  padding: const EdgeInsets.all(16),
                  itemCount: alerts.length,
                  itemBuilder: (context, index) {
                    final alert = alerts[index];

                    final String category =
                        alert["category"] ?? "Suspicious Activity";
                    final String title = alert["title"];
                    final String location = alert["location"];
                    final String description = alert["description"];
                    final String time =
                        alert["created_at"]?.toString().substring(11, 16) ??
                            "";

                    final icon = getIcon(category);
                    final color = getColor(category);

                    return InkWell(
                      borderRadius: BorderRadius.circular(16),
                      onTap: () {
                        Navigator.push(
                          context,
                          MaterialPageRoute(
                            builder: (_) => CommunityAlertDetailsPage(
                              title: title,
                              location: location,
                              time: time,
                              description: description,
                              icon: icon,
                              color: color,
                            ),
                          ),
                        );
                      },
                      child: Container(
                        margin: const EdgeInsets.only(bottom: 12),
                        padding: const EdgeInsets.all(18),
                        decoration: BoxDecoration(
                          color: Colors.grey.shade100,
                          borderRadius: BorderRadius.circular(16),
                        ),
                        child: Row(
                          children: [
                            CircleAvatar(
                              radius: 22,
                              backgroundColor: color.withOpacity(0.15),
                              child: Icon(icon, color: color),
                            ),
                            const SizedBox(width: 12),

                            Expanded(
                              child: Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  Text(
                                    title,
                                    style: const TextStyle(
                                      fontWeight: FontWeight.bold,
                                      fontSize: 15,
                                    ),
                                  ),
                                  const SizedBox(height: 4),
                                  Text(
                                    location,
                                    style: const TextStyle(color: Colors.grey),
                                  ),
                                ],
                              ),
                            ),

                            Text(
                              time,
                              style: const TextStyle(color: Colors.grey),
                            ),
                          ],
                        ),
                      ),
                    );
                  },
                ),

      floatingActionButton: FloatingActionButton(
        backgroundColor: Colors.black,
        onPressed: () {
          Navigator.push(
            context,
            MaterialPageRoute(
              builder: (_) =>
                  AddCommunityAlertPage(token: widget.token),
            ),
          ).then((_) => fetchCommunityAlerts());
        },
        child: const Icon(Icons.add, color: Colors.white),
      ),
    );
  }
}
