import 'dart:convert';
import 'package:flutter/material.dart';
import 'package:http/http.dart' as http;

import 'alert_history_page.dart';
import 'emergency_contacts_page.dart'; // ✅ you will add this file

class ProfilePage extends StatefulWidget {
  final String token;

  const ProfilePage({super.key, required this.token});

  @override
  State<ProfilePage> createState() => _ProfilePageState();
}

class _ProfilePageState extends State<ProfilePage> {
  bool isEditing = false;
  bool isLoading = true;

  String? selfieUrl;

  final TextEditingController nameController = TextEditingController();
  final TextEditingController emailController = TextEditingController();
  final TextEditingController phoneController = TextEditingController();

  @override
  void initState() {
    super.initState();
    loadProfile();
  }

  @override
  void dispose() {
    nameController.dispose();
    emailController.dispose();
    phoneController.dispose();
    super.dispose();
  }

  // ----------------------------------
  // LOAD PROFILE FROM BACKEND
  // ----------------------------------
  Future<void> loadProfile() async {
    final url = Uri.parse("http://10.117.253.35:8000/api/profile");

    try {
      final response = await http.get(
        url,
        headers: {
          "Accept": "application/json",
          "Authorization": "Bearer ${widget.token}",
        },
      );

      if (response.statusCode == 200) {
        final data = jsonDecode(response.body);

        nameController.text = data["full_name"] ?? "";
        emailController.text = data["email"] ?? "";
        phoneController.text = data["phone_number"] ?? "";

        selfieUrl = data["selfie_url"];
      } else {
        throw Exception("Failed to load profile: ${response.body}");
      }
    } catch (e) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text("Error loading profile: $e")),
      );
    }

    setState(() => isLoading = false);
  }

  // ----------------------------------
  // SAVE PROFILE (no emergency contact here)
  // ----------------------------------
  Future<void> saveProfile() async {
    final url = Uri.parse("http://10.117.253.35:8000/api/profile/update");

    setState(() => isLoading = true);

    try {
      final response = await http.post(
        url,
        headers: {
          "Content-Type": "application/json",
          "Accept": "application/json",
          "Authorization": "Bearer ${widget.token}",
        },
        body: jsonEncode({
          "full_name": nameController.text.trim(),
          "phone_number": phoneController.text.trim(),
        }),
      );

      if (response.statusCode == 200) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text("✅ Profile updated successfully")),
        );
        setState(() => isEditing = false);
      } else {
        throw Exception(response.body);
      }
    } catch (e) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text("Update failed: $e")),
      );
    }

    setState(() => isLoading = false);
  }

  // ----------------------------------
  // LOGOUT
  // ----------------------------------
  void logout() {
    Navigator.pushNamedAndRemoveUntil(
      context,
      "/",
      (route) => false,
    );
  }

  // ----------------------------------
  // OPEN EMERGENCY CONTACTS (EDIT MODE)
  // ----------------------------------
  Future<void> openEmergencyContacts() async {
    await Navigator.push(
      context,
      MaterialPageRoute(
        builder: (_) => EmergencyContactsPage(
          token: widget.token,
          isOnboarding: false, // ✅ edit mode
        ),
      ),
    );
  }

  // ----------------------------------
  // UI
  // ----------------------------------
  @override
  Widget build(BuildContext context) {
    if (isLoading) {
      return const Scaffold(
        body: Center(child: CircularProgressIndicator()),
      );
    }

    return Scaffold(
      appBar: AppBar(
        title: const Text("Profile"),
        centerTitle: true,
      ),
      body: SingleChildScrollView(
        padding: const EdgeInsets.all(20),
        child: Column(
          children: [
            // -----------------------
            // PROFILE IMAGE (SELFIE)
            // -----------------------
            CircleAvatar(
              radius: 60,
              backgroundColor: Colors.grey.shade300,
              backgroundImage: selfieUrl != null && selfieUrl!.isNotEmpty
                  ? NetworkImage(selfieUrl!)
                  : null,
              child: (selfieUrl == null || selfieUrl!.isEmpty)
                  ? const Icon(Icons.person, size: 70)
                  : null,
            ),

            const SizedBox(height: 20),

            // -----------------------
            // EDIT / SAVE BUTTON
            // -----------------------
            ElevatedButton(
              onPressed: () {
                if (isEditing) {
                  saveProfile();
                } else {
                  setState(() => isEditing = true);
                }
              },
              child: Text(isEditing ? "Save Changes" : "Edit Profile"),
            ),

            const SizedBox(height: 30),

            buildField("Full Name", nameController, isEditing),
            const SizedBox(height: 15),
            buildField("Email", emailController, false),
            const SizedBox(height: 15),
            buildField("Phone Number", phoneController, isEditing),

            const SizedBox(height: 20),

            // -----------------------
            // EMERGENCY CONTACTS BUTTON (REPLACES OLD FIELD)
            // -----------------------
            ListTile(
              tileColor: Colors.orange.shade50,
              shape: RoundedRectangleBorder(
                borderRadius: BorderRadius.circular(12),
              ),
              leading: const Icon(Icons.contact_phone, color: Colors.orange),
              title: const Text("Manage Emergency Contacts"),
              subtitle: const Text("Add up to 3 contacts with priority"),
              trailing: const Icon(Icons.arrow_forward_ios, size: 18),
              onTap: openEmergencyContacts,
            ),

            const SizedBox(height: 20),

            // -----------------------
            // ALERT HISTORY
            // -----------------------
            ListTile(
              tileColor: Colors.blue.shade50,
              shape: RoundedRectangleBorder(
                borderRadius: BorderRadius.circular(12),
              ),
              leading: const Icon(Icons.history, color: Colors.blue),
              title: const Text("Alert History"),
              trailing: const Icon(Icons.arrow_forward_ios, size: 18),
              onTap: () {
                Navigator.push(
                  context,
                  MaterialPageRoute(
                    builder: (_) => AlertHistoryPage(token: widget.token),
                  ),
                );
              },
            ),

            const SizedBox(height: 20),

            // -----------------------
            // LOGOUT
            // -----------------------
            ElevatedButton(
              onPressed: logout,
              style: ElevatedButton.styleFrom(backgroundColor: Colors.red),
              child: const Text("Logout"),
            ),
          ],
        ),
      ),
    );
  }

  // ----------------------------------
  // REUSABLE FIELD
  // ----------------------------------
  Widget buildField(
    String label,
    TextEditingController controller,
    bool enabled,
  ) {
    return TextField(
      controller: controller,
      enabled: enabled,
      decoration: InputDecoration(
        labelText: label,
        border: OutlineInputBorder(
          borderRadius: BorderRadius.circular(12),
        ),
      ),
    );
  }
}