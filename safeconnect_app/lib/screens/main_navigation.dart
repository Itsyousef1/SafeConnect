import 'package:flutter/material.dart';
import 'package:safeconnect_app/screens/Community_page.dart';
import 'package:safeconnect_app/screens/news_page.dart';
import 'package:safeconnect_app/screens/Weather_page.dart';
import 'package:safeconnect_app/screens/safe_route_page.dart';
import 'home_screen.dart';
import 'profile_page.dart';

class MainNavigation extends StatefulWidget {
  final String token;

  const MainNavigation({super.key, required this.token});

  @override
  State<MainNavigation> createState() => _MainNavigationState();
}

class _MainNavigationState extends State<MainNavigation> {
  int currentIndex = 0;

  late final List<Widget> pages;

  @override
  void initState() {
    super.initState();

    // ✅ PASS TOKEN EVERYWHERE IT IS NEEDED
    pages = [
      HomePage(token: widget.token),
      const WeatherPage(),
      SafeRoutePage(token: widget.token),
      CommunityAlertsPage(token: widget.token), // ✅ FIXED
      const SafetyNewsPage(),
      ProfilePage(token: widget.token),
    ];
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: pages[currentIndex],

      bottomNavigationBar: BottomNavigationBar(
        currentIndex: currentIndex,
        selectedItemColor: Colors.blue,
        unselectedItemColor: Colors.grey,
        type: BottomNavigationBarType.fixed,

        onTap: (index) {
          setState(() => currentIndex = index);
        },

        items: const [
          BottomNavigationBarItem(icon: Icon(Icons.home), label: "Home"),
          BottomNavigationBarItem(icon: Icon(Icons.cloud), label: "Weather"),
          BottomNavigationBarItem(icon: Icon(Icons.route), label: "Safe Route"),
          BottomNavigationBarItem(icon: Icon(Icons.groups), label: "Community"),
          BottomNavigationBarItem(icon: Icon(Icons.article), label: "News"),
          BottomNavigationBarItem(icon: Icon(Icons.person), label: "Profile"),
        ],
      ),
    );
  }
}
