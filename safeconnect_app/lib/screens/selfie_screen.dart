import 'dart:io';
import 'dart:convert';
import 'package:flutter/material.dart';
import 'package:image_picker/image_picker.dart';

class SelfieScreen extends StatefulWidget {
  const SelfieScreen({Key? key}) : super(key: key);

  @override
  State<SelfieScreen> createState() => _SelfieScreenState();
}

class _SelfieScreenState extends State<SelfieScreen> {
  File? imageFile;

  Future<void> takeSelfie() async {
    final picker = ImagePicker();
    final pickedFile = await picker.pickImage(source: ImageSource.camera);

    if (pickedFile != null) {
      setState(() => imageFile = File(pickedFile.path));
    }
  }

  void confirmSelfie() async {
    if (imageFile == null) return;

    final bytes = await imageFile!.readAsBytes();
    final base64Image = base64Encode(bytes);

    Navigator.pop(context, base64Image);
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text("Take Selfie")),
      body: Center(
        child: Padding(
          padding: const EdgeInsets.all(20),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            mainAxisAlignment: MainAxisAlignment.center,
            crossAxisAlignment: CrossAxisAlignment.center,
            children: [
              Center(
                child: imageFile == null
                    ? const Icon(Icons.person, size: 120, color: Colors.grey)
                    : Image.file(imageFile!, height: 250),
              ),
              const SizedBox(height: 30),

              ElevatedButton.icon(
                onPressed: takeSelfie,
                icon: const Icon(Icons.camera),
                label: const Text("Open Camera"),
                style: ElevatedButton.styleFrom(
                  padding: const EdgeInsets.symmetric(
                      vertical: 15, horizontal: 30),
                ),
              ),

              const SizedBox(height: 20),

              ElevatedButton(
                onPressed: imageFile != null ? confirmSelfie : null,
                child: const Text("Confirm Selfie"),
              ),
            ],
          ),
        ),
      ),
    );
  }
}