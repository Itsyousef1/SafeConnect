import { Routes, Route, Navigate } from "react-router-dom"

// Pages
import Login from "./pages/Login"
import Dashboard from "./pages/Dashboard"
import Alerts from "./pages/Alerts"
import AlertDetails from "./pages/AlertDetails"
import Statistics from "./pages/Statistics"

import Agencies from "./pages/Agencies"
import AgencyDetails from "./pages/AgencyDetails"
import AgencyEdit from "./pages/AgencyEdit"
import AgencyCreate from "./pages/AgencyCreate"

import Users from "./pages/Users"
import AgencyAdminCreate from "./pages/Users" // (temporary – OK for now)

import MobileUsers from "./pages/MobileUser"
import MobileUserDetails from "./pages/MobileUserDetails"

import CommunityNews from "./pages/CommunityNews"
import AdminNews from "./pages/AdminNews"

import "./App.css"

// Core
import ProtectedRoute from "./components/ProtectedRoute"
import Layout from "./components/Layout"

export default function App() {
  return (
    <Routes>
      {/* PUBLIC */}
      <Route path="/login" element={<Login />} />

      {/* PROTECTED APP (WITH SIDEBAR) */}
      <Route
        path="/"
        element={
          <ProtectedRoute>
            <Layout />
          </ProtectedRoute>
        }
      >
        {/* DEFAULT */}
        <Route index element={<Navigate to="/dashboard" replace />} />

        {/* COMMON */}
        <Route path="dashboard" element={<Dashboard />} />
        <Route path="alerts" element={<Alerts />} />
        <Route path="alerts/:id" element={<AlertDetails />} />
        <Route path="statistics" element={<Statistics />} />

        {/* SUPER ADMIN — AGENCIES */}
        <Route
          path="agencies"
          element={
            <ProtectedRoute roles={["super_admin"]}>
              <Agencies />
            </ProtectedRoute>
          }
        />
        <Route
          path="agencies/create"
          element={
            <ProtectedRoute roles={["super_admin"]}>
              <AgencyCreate />
            </ProtectedRoute>
          }
        />
        <Route
          path="agencies/:agencyId"
          element={
            <ProtectedRoute roles={["super_admin"]}>
              <AgencyDetails />
            </ProtectedRoute>
          }
        />
        <Route
          path="agencies/:agencyId/edit"
          element={
            <ProtectedRoute roles={["super_admin"]}>
              <AgencyEdit />
            </ProtectedRoute>
          }
        />

        {/* SUPER ADMIN — AGENCY ADMINS */}
        <Route
          path="users"
          element={
            <ProtectedRoute roles={["super_admin"]}>
              <Users />
            </ProtectedRoute>
          }
        />
        <Route
          path="users/create"
          element={
            <ProtectedRoute roles={["super_admin"]}>
              <AgencyAdminCreate />
            </ProtectedRoute>
          }
        />

        {/* SUPER ADMIN — MOBILE USERS */}
        <Route
          path="mobile-users"
          element={
            <ProtectedRoute roles={["super_admin"]}>
              <MobileUsers />
            </ProtectedRoute>
          }
        />
        <Route
          path="mobile-users/:id"
          element={
            <ProtectedRoute roles={["super_admin"]}>
              <MobileUserDetails />
            </ProtectedRoute>
          }
        />

        {/* SUPER ADMIN — NEWS (INSIDE LAYOUT ✅) */}
        <Route
          path="admin/news"
          element={
            <ProtectedRoute roles={["super_admin"]}>
              <AdminNews />
            </ProtectedRoute>
          }
        />

        <Route
          path="admin/community-news"
          element={
            <ProtectedRoute roles={["super_admin"]}>
              <CommunityNews />
            </ProtectedRoute>
          }
        />
      </Route>

      {/* FALLBACK */}
      <Route path="*" element={<Navigate to="/login" replace />} />
    </Routes>
  )
}