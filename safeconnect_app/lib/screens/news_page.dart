import 'package:flutter/material.dart';
import 'dart:convert';
import 'package:http/http.dart' as http;
import 'news_details_page.dart';

class SafetyNewsPage extends StatefulWidget {
  const SafetyNewsPage({super.key});

  @override
  State<SafetyNewsPage> createState() => _SafetyNewsPageState();
}

class _SafetyNewsPageState extends State<SafetyNewsPage> {
  bool loading = true;
  List news = [];

  @override
  void initState() {
    super.initState();
    fetchNews();
  }

  // -----------------------------
  // FETCH NEWS FROM BACKEND
  // -----------------------------
  Future<void> fetchNews() async {
    setState(() => loading = true);

    final url = Uri.parse("http://10.117.253.35:8000/api/news");

    try {
      final response = await http.get(
        url,
        headers: {
          "Accept": "application/json",
        },
      );

      if (response.statusCode == 200) {
        setState(() {
          news = jsonDecode(response.body);
          loading = false;
        });
      } else {
        throw Exception("Failed to load news");
      }
    } catch (e) {
      setState(() => loading = false);
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text("Error loading news: $e")),
      );
    }
  }

  // -----------------------------
  // SAFE DATE FORMATTER
  // -----------------------------
  String formatDate(dynamic date) {
    if (date == null) return "";
    final str = date.toString();
    return str.length >= 16 ? str.substring(0, 16) : str;
  }

  // -----------------------------
  // ICON & COLOR BY TYPE
  // -----------------------------
  IconData iconByType(String? type) {
    switch (type?.toLowerCase()) {
      case "fire":
        return Icons.local_fire_department;
      case "medical":
        return Icons.medical_services;
      case "police":
        return Icons.local_police;
      default:
        return Icons.warning_amber_rounded;
    }
  }

  Color colorByType(String? type) {
    switch (type?.toLowerCase()) {
      case "fire":
        return Colors.red;
      case "medical":
        return Colors.green;
      case "police":
        return Colors.blue;
      default:
        return Colors.orange;
    }
  }

  // -----------------------------
  // UI
  // -----------------------------
  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text("Safety News"),
        backgroundColor: Colors.white,
        foregroundColor: Colors.black,
        elevation: 0,
      ),
      backgroundColor: Colors.white,

      body: loading
          ? const Center(child: CircularProgressIndicator())
          : news.isEmpty
              ? const Center(child: Text("No safety news available"))
              : RefreshIndicator(
                  onRefresh: fetchNews,
                  child: ListView.builder(
                    padding: const EdgeInsets.all(16),
                    itemCount: news.length,
                    itemBuilder: (context, index) {
                      final item = news[index];

                      final String title =
                          item["title"] ?? "Safety Alert";
                      final String message =
                          item["message"] ?? "";
                      final String type =
                          item["type"] ?? "warning";
                      final String date =
                          formatDate(item["created_at"]);

                      return InkWell(
                        borderRadius: BorderRadius.circular(16),
                        onTap: () {
                          Navigator.push(
                            context,
                            MaterialPageRoute(
                              builder: (_) => NewsDetailsPage(
                                title: title,
                                date: date,
                                description: message,
                              ),
                            ),
                          );
                        },
                        child: Container(
                          padding: const EdgeInsets.all(18),
                          margin: const EdgeInsets.only(bottom: 14),
                          decoration: BoxDecoration(
                            color: Colors.grey.shade100,
                            borderRadius: BorderRadius.circular(16),
                          ),
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Row(
                                children: [
                                  Icon(
                                    iconByType(type),
                                    color: colorByType(type),
                                    size: 26,
                                  ),
                                  const SizedBox(width: 10),
                                  Expanded(
                                    child: Text(
                                      title,
                                      style: const TextStyle(
                                        fontSize: 16,
                                        fontWeight: FontWeight.bold,
                                      ),
                                    ),
                                  ),
                                ],
                              ),

                              const SizedBox(height: 6),

                              Text(
                                date,
                                style: const TextStyle(
                                  fontSize: 13,
                                  color: Colors.grey,
                                ),
                              ),

                              const SizedBox(height: 10),

                              Text(
                                message,
                                maxLines: 3,
                                overflow: TextOverflow.ellipsis,
                                style: const TextStyle(
                                  fontSize: 14,
                                  height: 1.5,
                                ),
                              ),

                              const SizedBox(height: 10),

                              Row(
                                mainAxisAlignment: MainAxisAlignment.end,
                                children: const [
                                  Text(
                                    "Read more",
                                    style: TextStyle(
                                      color: Colors.blueAccent,
                                      fontSize: 13,
                                    ),
                                  ),
                                  SizedBox(width: 4),
                                  Icon(
                                    Icons.arrow_forward_ios,
                                    size: 14,
                                    color: Colors.blueAccent,
                                  ),
                                ],
                              ),
                            ],
                          ),
                        ),
                      );
                    },
                  ),
                ),
    );
  }
}
