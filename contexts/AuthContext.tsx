import { apiDelete, apiGet } from "@/utils/api";
import React, { createContext, useContext, useState } from "react";

/* ================= TYPES ================= */

export type User = {
  user_id: number;
  username: string;
  fname: string;
  lname?: string;
  nic?: string;
  role: "Patient" | "Doctor";
};

export type PatientProfile = {
  nic: string;
  age: number;
  height: number;
  weight: number;
  contact: string;
};

export type DoctorProfile = {
  license_no: string;
  specialization: string;
  hospital: string;
  experience: number;
  contact: string;
};

type AuthContextType = {
  user: User | null;

  patientProfile: PatientProfile | null;
  doctorProfile: DoctorProfile | null;

  login: (u: User) => Promise<void>;
  logout: () => void;

  setPatientProfile: (p: PatientProfile | null) => void;

  fetchPatientProfile: (userId: number) => Promise<void>;
  fetchDoctorProfile: (userId: number) => Promise<void>;

  deletePatientProfile: (userId: number) => Promise<void>;
  deleteDoctorProfile: (userId: number) => Promise<void>;
};

/* ================= CONTEXT ================= */

const AuthContext = createContext<AuthContextType | undefined>(undefined);

/* ================= PROVIDER ================= */

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [patientProfile, setPatientProfile] = useState<PatientProfile | null>(null);
  const [doctorProfile, setDoctorProfile] = useState<DoctorProfile | null>(null);

  const login = async (u: User) => {
    setUser(u);

    if (u.role === "Patient") {
      await fetchPatientProfile(u.user_id);
    }

    if (u.role === "Doctor") {
      await fetchDoctorProfile(u.user_id);
    }
  };

  const logout = () => {
    setUser(null);
    setPatientProfile(null);
    setDoctorProfile(null);
  };

  /* ================= PATIENT ================= */

  const fetchPatientProfile = async (userId: number) => {
    try {
      const data = await apiGet(`/patients/profile/${userId}`);
      setPatientProfile(data);
    } catch (err) {
      console.log("Patient profile error:", err);
      setPatientProfile(null);
    }
  };

  const deletePatientProfile = async (userId: number) => {
    await apiDelete(`/patients/profile/${userId}`);
    logout();
  };

  /* ================= DOCTOR ================= */

  const fetchDoctorProfile = async (userId: number) => {
    try {
      const data = await apiGet(`/doctors/profile/${userId}`);
      setDoctorProfile(data);
    } catch (err) {
      console.log("Doctor profile error:", err);
      setDoctorProfile(null);
    }
  };

  const deleteDoctorProfile = async (userId: number) => {
    await apiDelete(`/doctors/profile/${userId}`);
    logout();
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        patientProfile,
        doctorProfile,
        setPatientProfile,
        login,
        logout,
        fetchPatientProfile,
        fetchDoctorProfile,
        deletePatientProfile,
        deleteDoctorProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

/* ================= HOOK ================= */

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}