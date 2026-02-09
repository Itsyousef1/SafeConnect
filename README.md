# 🚨 SafeConnect – Emergency Alert & Safety Platform

SafeConnect is a full-stack emergency alert system designed to help users report emergencies quickly and safely, while allowing authorities to respond efficiently.  
The platform combines **mobile**, **web**, and **backend** systems with **AI-based alert classification** and **real-time safety features**.

---

## 🎯 Project Overview

SafeConnect allows users to:
- Send emergency alerts with live location
- Automatically classify alerts using AI
- Notify the appropriate emergency agency
- View danger zones and safe routes
- Receive community alerts and news

Admins can:
- Manage alerts and agencies
- Track alert history
- Control danger zones
- Manage users and system data

---

## 🧱 System Architecture

The project is divided into three main parts:

### 📱 Mobile Application (Flutter)
- User registration & login
- Send emergency alerts (Fire / Police / Medical)
- Live location sharing
- View danger zones & safe routes
- Community alerts & safety news

### 🌐 Web Dashboard (React.js)
- Admin & agency dashboard
- Alert management & tracking
- User management
- News moderation
- Statistics & monitoring

### ⚙️ Backend API (Laravel)
- RESTful API architecture
- Authentication using Laravel Sanctum
- AI alert classification logic
- Role-based access control
- MySQL database management

---

## 🤖 AI Alert Classification

- Alerts are classified based on the user description
- The system identifies the alert type (Fire, Police, Medical)
- A confidence score is generated
- Alerts with unclear or invalid input are handled safely
- The system is extendable to support more alert types in the future

---

## 🔐 Authentication & Security

- Token-based authentication using **Laravel Sanctum**
- Separate access for:
  - Mobile users
  - Agency admins
  - Super admins
- Role-based middleware protection
- Secure API communication using Axios

---

## 🗺️ Danger Zones & Safety Logic

- Danger zones are automatically created based on alert locations
- Each zone has a fixed radius and danger score
- Zones are stored and updated in the database
- Used to calculate safe routes and warn users

---

## 🗄️ Database

- MySQL relational database
- Designed using ER diagrams and normalized tables
- Includes users, alerts, agencies, history, news, and zones

---

## 🛠️ Tech Stack

- **Flutter** – Cross-platform mobile development
- **React.js** – Modern web interface
- **Laravel** – Backend REST API
- **MySQL** – Relational database
- **Axios** – API communication
- **Laravel Sanctum** – Authentication
- **AI/NLP Logic** – Alert classification

---

## 🚀 Installation (Optional)

```bash
# Backend
composer install
php artisan migrate
php artisan serve

# Web
npm install
npm run dev

# Mobile
flutter pub get
flutter run
