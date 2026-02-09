import 'package:flutter/material.dart';

// AUTH
import 'package:safeconnect_app/screens/login_screen.dart';

// ALERTS
import 'package:safeconnect_app/screens/alert_success_page.dart';
import 'package:safeconnect_app/screens/alert_failed_page.dart';

// ROOT APP
void main() {
  runApp(const SafeConnectApp());
}

class SafeConnectApp extends StatelessWidget {
  const SafeConnectApp({super.key});

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      debugShowCheckedModeBanner: false,
      title: 'SafeConnect',

      theme: ThemeData(
        primarySwatch: Colors.blue,
        scaffoldBackgroundColor: Colors.white,
      ),

      // ✅ ALWAYS START WITH LOGIN
      home: const LoginScreen(),

      // ✅ ONLY STATIC ROUTES (NO TOKEN)
      routes: {
        "/alertSuccess": (context) => const AlertSuccessPage(),
        "/alertFailed": (context) => const AlertFailedPage(),
      },
    );
  }
}
