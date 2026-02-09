import 'dart:async';
import 'package:flutter/material.dart';
import 'home_screen.dart';

class AlertSuccessPage extends StatefulWidget {
  const AlertSuccessPage({super.key});

  @override
  State<AlertSuccessPage> createState() => _AlertSuccessPageState();
}

class _AlertSuccessPageState extends State<AlertSuccessPage> {
  int seconds = 5;
  Timer? timer;

  @override
  void initState() {
    super.initState();
    startCountdown();
  }

  void startCountdown() {
    timer = Timer.periodic(const Duration(seconds: 1), (t) {
      if (seconds == 0) {
        t.cancel();
        navigateHome();
      } else {
        setState(() => seconds--);
      }
    });
  }

  void navigateHome() {
    Navigator.pushReplacement(
      context,
      MaterialPageRoute(builder: (context) => const HomePage(token: '',)),
    );
  }

  @override
  void dispose() {
    timer?.cancel();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: Colors.green.shade50,
      body: Center(
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            Icon(Icons.check_circle, color: Colors.green, size: 110),
            const SizedBox(height: 20),
            const Text(
              "Alert Sent Successfully!",
              style: TextStyle(fontSize: 26, fontWeight: FontWeight.bold),
            ),
            const SizedBox(height: 10),
            Text(
              "Returning in $seconds seconds...",
              style: const TextStyle(fontSize: 18, color: Colors.black54),
            ),

            const SizedBox(height: 30),

            // Go Home Button
            ElevatedButton(
              onPressed: navigateHome,
              style: ElevatedButton.styleFrom(
                backgroundColor: Colors.blueAccent,
                padding: const EdgeInsets.symmetric(horizontal: 40, vertical: 12),
              ),
              child: const Text(
                "Go Home Now",
                style: TextStyle(fontSize: 18),
              ),
            )
          ],
        ),
      ),
    );
  }
}
